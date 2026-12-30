import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Worker from '../src/models/Worker.js';

let mongod;
let uploadedImagePath;
let uploadedImageUrl;
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
  if (uploadedImagePath) {
    try {
      await fs.unlink(uploadedImagePath);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
});

test('DarziPlan Full-Stack API Integration Suite', async (t) => {
  const adminAgent = request.agent(app);
  const workerAgent = request.agent(app);
  const secondWorkerAgent = request.agent(app);
  const customerAgent = request.agent(app);

  let customerId;
  let workerId;
  let measurementId;
  let orderId1;
  let orderId2;
  let onlineBookingId;

  await t.test('1. Health check endpoint returns healthy', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'healthy');
  });

  await t.test('2. Customer registration and portal login preserve bcrypt + HTTP-only cookies', async () => {
    const elevatedRegistration = await request(app).post('/api/auth/register').send({
      name: 'Shop Owner',
      email: 'owner@darziplan.test',
      phone: '9876543210',
      password: 'password123',
      role: 'admin',
    });
    assert.equal(elevatedRegistration.status, 400);

    const admin = await User.create({
      name: 'Shop Owner',
      email: 'owner@darziplan.test',
      phone: '9876543210',
      password: 'password123',
      role: 'admin',
    });
    const workerUser = await User.create({
      name: 'Murugan Tailor',
      email: 'murugan@darziplan.test',
      phone: '9876500001',
      password: 'password123',
      role: 'worker',
    });
    const workerProfile = await Worker.create({
      user: workerUser._id,
      name: workerUser.name,
      email: workerUser.email,
      phone: workerUser.phone,
      specialty: 'Shirt',
    });
    workerId = workerProfile._id;

    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: admin.email,
      password: 'password123',
      portalRole: 'admin',
    });
    assert.equal(adminLogin.status, 200);
    assert.ok(adminLogin.headers['set-cookie']?.[0]?.includes('darziplan_token='));

    const dbAdmin = await User.findOne({ email: admin.email }).select('+password');
    assert.notEqual(dbAdmin.password, 'password123');
    assert.ok(dbAdmin.password.startsWith('$2'));

    const custRes = await customerAgent.post('/api/auth/register').send({
      name: 'Arun Customer',
      email: 'arun@darziplan.test',
      phone: '9840011223',
      password: 'password123',
    });
    assert.equal(custRes.status, 201);
    assert.equal(custRes.body.user.role, 'customer');
    customerId = custRes.body.user.customerProfile._id;

    const workerLogin = await workerAgent.post('/api/auth/login').send({
      email: workerUser.email,
      password: 'password123',
      portalRole: 'worker',
    });
    assert.equal(workerLogin.status, 200);

    const workerCreate = await adminAgent.post('/api/workers').send({
      name: 'Second Tailor',
      email: 'secondworker@darziplan.test',
      phone: '9876500002',
      password: 'strongpass123',
      specialty: 'Pant',
    });
    assert.equal(workerCreate.status, 201);
    assert.ok(workerCreate.body.worker.user);
    const createdWorkerUser = await User.findOne({ email: 'secondworker@darziplan.test' }).select('+password');
    assert.equal(createdWorkerUser.role, 'worker');
    assert.ok(createdWorkerUser.password.startsWith('$2'));

    const createdWorkerLogin = await secondWorkerAgent.post('/api/auth/login').send({
      email: 'secondworker@darziplan.test',
      password: 'strongpass123',
      portalRole: 'worker',
    });
    assert.equal(createdWorkerLogin.status, 200);

    const wrongPortalLogin = await request(app).post('/api/auth/login').send({
      email: workerUser.email,
      password: 'password123',
      portalRole: 'admin',
    });
    assert.equal(wrongPortalLogin.status, 403);

    // Verify /api/auth/me works with cookie
    const meRes = await adminAgent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'owner@darziplan.test');

    // Verify wrong password fails
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'owner@darziplan.test',
      password: 'wrongpassword',
    });
    assert.equal(badLogin.status, 401);
  });

  await t.test('3. Role-based Access Control blocks unauthorized roles', async () => {
    const unauth = await request(app).get('/api/customers');
    assert.equal(unauth.status, 401);

    const custForbidden = await customerAgent.get('/api/customers');
    assert.equal(custForbidden.status, 403);

    const workerForbidden = await workerAgent.post('/api/customers').send({
      name: 'Unauthorized',
      phone: '1112223334',
    });
    assert.equal(workerForbidden.status, 403);
    const workerCannotViewAdminDashboard = await secondWorkerAgent.get('/api/dashboard/admin');
    assert.equal(workerCannotViewAdminDashboard.status, 403);

    const workerPaymentForbidden = await workerAgent.post('/api/payments').send({
      order: '000000000000000000000000',
      amount: 10,
    });
    assert.equal(workerPaymentForbidden.status, 403);
  });

  await t.test('4. Admin manages customers and measurements', async () => {
    const newCustRes = await adminAgent.post('/api/customers').send({
      name: 'Priya S',
      phone: '9840099887',
      email: 'priya@darziplan.test',
      address: 'Chennai',
    });
    assert.equal(newCustRes.status, 201);

    const listRes = await adminAgent.get('/api/customers?search=Arun');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.count, 1);

    const measRes = await adminAgent.post('/api/measurements').send({
      customer: customerId,
      dressType: 'Shirt',
      label: 'Office Slim Fit',
      unit: 'inches',
      values: { length: 28, chest: 40, waist: 34, shoulder: 17.5, sleeveLength: 24 },
    });
    assert.equal(measRes.status, 201);
    measurementId = measRes.body.measurement._id;

    // Customer can view their own measurement
    const custMeasRes = await customerAgent.get('/api/measurements');
    assert.equal(custMeasRes.status, 200);
    assert.equal(custMeasRes.body.count, 1);
  });

  await t.test('5. Smart Scheduling Engine predicts & queues realistic completion dates', async () => {
    // Order 1: 1 Blouse (8 hours) assigned to workerId
    const o1 = await adminAgent.post('/api/orders').send({
      customer: customerId,
      worker: workerId,
      measurement: measurementId,
      dressType: 'Blouse',
      quantity: 1,
      pricePerItem: 1000,
      advancePayment: 400,
      paymentMethod: 'UPI',
    });
    assert.equal(o1.status, 201);
    assert.equal(o1.body.order.estimatedHours, 8);
    assert.equal(o1.body.order.paidAmount, 400);
    assert.equal(o1.body.order.remainingBalance, 600);
    assert.equal(o1.body.order.paymentStatus, 'Partial');
    assert.equal(o1.body.order.pickupOnly, true);
    assert.ok(o1.body.order.schedulingExplanation.includes('8 hrs'));
    orderId1 = o1.body.order._id;

    // Preview Order 2: 2 Shirts (4 hours) queued behind Order 1 (8 + 4 = 12 hrs -> 2 working days at 8h/day)
    const previewRes = await adminAgent.post('/api/scheduling/preview').send({
      dressType: 'Shirt',
      quantity: 2,
      workerId,
    });
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.body.prediction.estimatedHours, 4);
    assert.equal(previewRes.body.prediction.schedulingMeta.queuedHoursAhead, 8);
    assert.equal(previewRes.body.prediction.schedulingMeta.workingDaysRequired, 2);

    const o2 = await adminAgent.post('/api/orders').send({
      customer: customerId,
      worker: workerId,
      measurement: measurementId,
      dressType: 'Shirt',
      quantity: 2,
      pricePerItem: 500,
      advancePayment: 0,
    });
    assert.equal(o2.status, 201);
    orderId2 = o2.body.order._id;
    assert.equal(o2.body.order.schedulingMeta.workingDaysRequired, 2);

    // Updating ShopSettings Shirt duration from 2 -> 3 hrs recalculates Order 2 to 6 hrs
    const settingsRes = await adminAgent.put('/api/settings').send({
      dressDurations: { Shirt: 3, Pant: 2.5, Blouse: 8, Kurta: 3, Salwar: 4, Other: 3 },
    });
    assert.equal(settingsRes.status, 200);

    const updatedO2 = await adminAgent.get(`/api/orders/${orderId2}`);
    assert.equal(updatedO2.body.order.estimatedHours, 6);
  });

  await t.test('6. Worker advances assigned task to Ready; Ready triggers WhatsApp pickup alert', async () => {
    // Worker cannot skip directly to Collected
    const workerCollectedSkipped = await workerAgent
      .patch(`/api/orders/${orderId1}/status`)
      .send({ status: 'Collected' });
    assert.equal(workerCollectedSkipped.status, 400);

    // Worker marks order Cutting -> Stitching
    const skippedStatus = await workerAgent
      .patch(`/api/orders/${orderId1}/status`)
      .send({ status: 'Stitching', note: 'Sleeves done' });
    assert.equal(skippedStatus.status, 400);

    await workerAgent.patch(`/api/orders/${orderId1}/status`).send({ status: 'Cutting' });
    const workerUpdate = await workerAgent
      .patch(`/api/orders/${orderId1}/status`)
      .send({ status: 'Stitching', note: 'Sleeves done' });
    assert.equal(workerUpdate.status, 200);
    assert.equal(workerUpdate.body.order.status, 'Stitching');

    // Admin marks order Ready -> generates WhatsApp Click-to-Chat link (pickup only)
    const readyRes = await adminAgent
      .patch(`/api/orders/${orderId1}/status`)
      .send({ status: 'Ready' });
    assert.equal(readyRes.status, 200);
    assert.equal(readyRes.body.order.status, 'Ready');
    assert.ok(readyRes.body.whatsappNotification?.whatsappUrl?.startsWith('https://wa.me/'));
    assert.ok(readyRes.body.whatsappNotification?.message?.includes('no home delivery'));

    const collected = await workerAgent
      .patch(`/api/orders/${orderId1}/status`)
      .send({ status: 'Collected' });
    assert.equal(collected.status, 400);
    const adminCollected = await adminAgent
      .patch(`/api/orders/${orderId1}/status`)
      .send({ status: 'Collected' });
    assert.equal(adminCollected.status, 200);
    assert.equal(adminCollected.body.order.status, 'Collected');
  });

  await t.test('7. Customer saves measurements and submits an online booking for admin review', async () => {
    const savedMeasurement = await customerAgent.post('/api/measurements/mine').send({
      dressType: 'Shirt',
      label: 'Online Shirt Fit',
      unit: 'inches',
      values: { chest: 39, shoulder: 17 },
    });
    assert.equal(savedMeasurement.status, 201);

    const booking = await customerAgent.post('/api/orders/online-bookings')
      .field('dressItems', JSON.stringify([{
        dressType: 'Shirt',
        quantity: 1,
        measurementId: savedMeasurement.body.measurement._id,
        measurements: {},
        designDescription: 'Classic collar',
      }, {
        dressType: 'Pant',
        quantity: 2,
        measurements: { waist: 32, length: 40 },
        designDescription: 'Straight fit',
      }]))
      .field('measurements', JSON.stringify({ chest: 39, shoulder: 17 }))
      .field('designDescription', 'Blue cotton shirt')
      .field('specialInstructions', 'Long sleeves')
      .field('quantity', '3')
      .attach('referenceImages', Buffer.from('sample image data'), {
        filename: 'reference.png',
        contentType: 'image/png',
      });

    assert.equal(booking.status, 201);
    assert.equal(booking.body.order.bookingSource, 'Online');
    assert.equal(booking.body.order.bookingStatus, 'Pending Admin Approval');
    assert.equal(booking.body.order.worker, null);
    assert.equal(booking.body.order.dressItems[0].measurements.chest, 39);
    const imageUrl = booking.body.order.referenceImages[0].url;
    uploadedImageUrl = imageUrl;
    uploadedImagePath = path.join(uploadDirectory, imageUrl.split('/').pop());
    const unauthorizedImage = await request(app).get(imageUrl);
    assert.equal(unauthorizedImage.status, 401);
    const adminImage = await adminAgent.get(imageUrl);
    assert.equal(adminImage.status, 200);
    onlineBookingId = booking.body.order._id;

    const accepted = await adminAgent.patch(`/api/orders/${onlineBookingId}/accept`).send({
      worker: workerId,
      totalAmount: 600,
      advancePayment: 100,
      paymentMethod: 'UPI',
      expectedCompletionDate: new Date(Date.now() + 10 * 86400000).toISOString(),
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.order.bookingStatus, 'Accepted');
    assert.equal(accepted.body.order.worker._id, workerId.toString());
    assert.equal(accepted.body.order.dressItems.length, 2);
    assert.ok(accepted.body.order.estimatedHours > 0.5);
    assert.match(accepted.body.order.schedulingExplanation, /Worker/);

    const workerTasks = await workerAgent.get('/api/orders');
    assert.ok(workerTasks.body.orders.some((order) => order._id === onlineBookingId));
    const workerImage = await workerAgent.get(imageUrl);
    assert.equal(workerImage.status, 200);
    const customerOrders = await customerAgent.get('/api/orders');
    const customerBooking = customerOrders.body.orders.find((order) => order._id === onlineBookingId);
    assert.equal(customerBooking.dressItems.length, 2);
    assert.equal(customerBooking.advanceAmount, 100);
    assert.equal(customerBooking.additionalPayments, 0);
    assert.equal(customerBooking.paymentHistory.length, 1);

    const otherWorkerOrders = await secondWorkerAgent.get('/api/orders');
    assert.equal(otherWorkerOrders.status, 200);
    assert.equal(otherWorkerOrders.body.orders.length, 0);
    const otherWorkerOrder = await secondWorkerAgent.get(`/api/orders/${orderId1}`);
    assert.equal(otherWorkerOrder.status, 403);
  });

  await t.test('8. Admin creates a walk-in order and customer login account together', async () => {
    const walkIn = await adminAgent.post('/api/orders').send({
      customerDetails: {
        name: 'Walk-in Customer',
        phone: '9888777666',
        password: 'temporary123',
        address: 'Chennai',
      },
      worker: workerId,
      dressType: 'Kurti',
      quantity: 3,
      pricePerItem: 33.33,
      totalAmount: 100,
      advancePayment: 50,
      measurementValues: { bust: 36, shoulder: 14, neckDesign: 'Round' },
      designDescription: 'Simple kurti',
      specialInstructions: 'Three-quarter sleeves',
    });
    assert.equal(walkIn.status, 201);
    assert.equal(walkIn.body.customerLogin.loginIdentifier, '9888777666');
    assert.equal(walkIn.body.customerLogin.loginMethod, 'phone');
    assert.equal(walkIn.body.order.bookingSource, 'Offline / Walk-in');
    assert.equal(walkIn.body.order.worker._id, workerId.toString());
    assert.equal(walkIn.body.order.measurement.values.neckDesign, 'Round');
    assert.equal(walkIn.body.order.totalAmount, 100);
    const reassignedWalkIn = await adminAgent.put(`/api/orders/${walkIn.body.order._id}`).send({
      worker: workerId,
    });
    assert.equal(reassignedWalkIn.status, 200);
    assert.equal(reassignedWalkIn.body.order.totalAmount, 100);

    const walkInCustomerAgent = request.agent(app);
    const walkInCustomer = await walkInCustomerAgent.post('/api/auth/login').send({
      email: '9888777666',
      password: 'temporary123',
      portalRole: 'customer',
    });
    assert.equal(walkInCustomer.status, 200);
    const customerOrders = await walkInCustomerAgent.get('/api/orders');
    assert.equal(customerOrders.body.orders.length, 1);
    assert.equal(customerOrders.body.orders[0].bookingSource, 'Offline / Walk-in');
    const otherCustomerOrder = await customerAgent.get(`/api/orders/${walkIn.body.order._id}`);
    assert.equal(otherCustomerOrder.status, 403);
    const otherCustomerImage = await walkInCustomerAgent.get(uploadedImageUrl);
    assert.equal(otherCustomerImage.status, 403);
  });

  await t.test('9. Multiple payments & balance calculation', async () => {
    // Overpayment rejected
    const overPay = await adminAgent.post('/api/payments').send({
      order: orderId1,
      amount: 9999,
      paymentMethod: 'Cash',
    });
    assert.equal(overPay.status, 400);

    // Final balance payment of 600
    const finalPay = await adminAgent.post('/api/payments').send({
      order: orderId1,
      amount: 600,
      paymentMethod: 'Cash',
    });
    assert.equal(finalPay.status, 201);
    assert.equal(finalPay.body.order.paidAmount, 1000);
    assert.equal(finalPay.body.order.remainingBalance, 0);
    assert.equal(finalPay.body.order.paymentStatus, 'Paid');
  });

  await t.test('10. Dashboards return real MongoDB aggregates for all 3 roles', async () => {
    const [adminDash, workerDash, custDash] = await Promise.all([
      adminAgent.get('/api/dashboard/admin'),
      workerAgent.get('/api/dashboard/worker'),
      customerAgent.get('/api/dashboard/customer'),
    ]);

    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.body.stats.totalOrders, 4);
    assert.equal(adminDash.body.stats.totalRevenue, 2700);
    assert.equal(adminDash.body.stats.collectedAmount, 1150);

    assert.equal(workerDash.status, 200);
    assert.equal(workerDash.body.stats.totalAssigned, 4);

    assert.equal(custDash.status, 200);
    assert.equal(custDash.body.stats.totalOrders, 3);
    assert.equal(custDash.body.stats.readyForPickup, 0);

    const workerRecords = await adminAgent.get('/api/workers/records');
    assert.equal(workerRecords.status, 200);
    assert.equal(workerRecords.body.records[0].totalAssignedOrders, 4);
    assert.equal(workerRecords.body.records[0].completedOrders, 1);
    const blouseRecord = workerRecords.body.records[0].orders.find((order) => order._id === orderId1);
    assert.equal(blouseRecord.advanceAmount, 400);
    assert.equal(blouseRecord.additionalPayments, 600);
    assert.equal(blouseRecord.totalPaid, 1000);
    const filteredRecords = await adminAgent.get('/api/workers/records?status=Collected&customer=Arun');
    assert.equal(filteredRecords.status, 200);
    assert.equal(filteredRecords.body.records[0].orders.length, 1);
    assert.equal(filteredRecords.body.records[0].orders[0].orderNumber, blouseRecord.orderNumber);
  });

  await t.test('11. Logout clears HTTP-only cookie', async () => {
    const res = await adminAgent.post('/api/auth/logout');
    assert.equal(res.status, 200);

    const meAfterLogout = await adminAgent.get('/api/auth/me');
    assert.equal(meAfterLogout.status, 401);
  });
});

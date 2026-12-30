import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import {
  customerService,
  measurementService,
  orderService,
  workerService,
} from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';

const DRESS_FIELDS = {
  Shirt: ['chest', 'shoulder', 'sleeveLength', 'shirtLength', 'waist', 'neck'],
  Pant: ['waist', 'hip', 'length', 'thigh', 'bottom'],
  Blouse: ['bust', 'waist', 'shoulder', 'sleeveLength', 'blouseLength', 'neckDesign'],
  Chudithar: ['chest', 'shoulder', 'sleeve', 'topLength', 'waist', 'hip', 'pantLength'],
  Kurti: ['bust', 'shoulder', 'sleeveLength', 'kurtiLength', 'neckDesign'],
  Other: ['length', 'chest', 'waist', 'hip', 'shoulder'],
};

const blankCustomer = { name: '', phone: '', email: '', address: '', password: '' };

export default function WalkInOrderPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerChoice, setCustomerChoice] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerDetails, setCustomerDetails] = useState(blankCustomer);
  const [createdAccount, setCreatedAccount] = useState(null);
  const [form, setForm] = useState({
    worker: '',
    measurement: '',
    dressType: 'Shirt',
    quantity: 1,
    totalAmount: 500,
    advancePayment: 0,
    paymentMethod: 'Cash',
    priority: 'Normal',
    orderDate: new Date().toISOString().slice(0, 10),
    expectedCompletionDate: '',
    measurementValues: {},
    designDescription: '',
    specialInstructions: '',
    notes: '',
  });
  const [referenceImage, setReferenceImage] = useState(null);

  useEffect(() => {
    Promise.all([customerService.getAll(), workerService.getAll()])
      .then(([customerResult, workerResult]) => {
        setCustomers(customerResult.customers || []);
        setWorkers(workerResult.workers || []);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!customerId) {
      setMeasurements([]);
      return;
    }
    measurementService.getAll({ customerId })
      .then((result) => setMeasurements(result.measurements || []))
      .catch((err) => setError(getErrorMessage(err)));
  }, [customerId]);

  const setCustomer = (value) => {
    setError('');
    setCustomerChoice(value);
    setForm((current) => ({ ...current, measurement: '', measurementValues: {} }));
    if (value === 'new') {
      setCustomerId('');
      setCustomerDetails(blankCustomer);
      return;
    }

    const customer = customers.find((item) => item._id === value);
    if (!customer) {
      setCustomerId('');
      setCustomerDetails(blankCustomer);
      return;
    }
    if (customer.user) {
      setCustomerId(customer._id);
      setCustomerDetails(blankCustomer);
    } else {
      setCustomerId('');
      setCustomerDetails({
        ...blankCustomer,
        name: customer.name,
        phone: customer.phone,
        email: customer.email || '',
        address: customer.address || '',
      });
    }
  };

  const updateCustomer = (key, value) =>
    setCustomerDetails((current) => ({ ...current, [key]: value }));

  const handleMeasurementSelect = (measurementId) => {
    const measurement = measurements.find((item) => item._id === measurementId);
    setForm((current) => ({
      ...current,
      measurement: measurementId,
      measurementValues: measurement ? { ...measurement.values } : {},
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = new FormData();
      if (customerId) payload.append('customer', customerId);
      else payload.append('customerDetails', JSON.stringify(customerDetails));
      if (form.measurement) payload.append('measurement', form.measurement);
      else payload.append('measurementValues', JSON.stringify(
        Object.fromEntries(Object.entries(form.measurementValues).filter(([, value]) => value !== ''))
      ));

      for (const key of [
        'worker', 'dressType', 'quantity', 'advancePayment', 'paymentMethod',
        'priority', 'orderDate', 'expectedCompletionDate', 'designDescription',
        'specialInstructions', 'notes',
      ]) {
        if (form[key] !== '' && form[key] !== null && form[key] !== undefined) {
          payload.append(key, String(form[key]));
        }
      }
      payload.append('pricePerItem', String(Number(form.totalAmount) / Number(form.quantity)));
      payload.append('totalAmount', String(form.totalAmount));
      if (referenceImage) payload.append('referenceImages', referenceImage);
      const result = await orderService.create(payload);
      if (result.customerLogin) {
        setCreatedAccount({
          orderId: result.order._id,
          loginIdentifier: result.customerLogin.loginIdentifier,
          loginMethod: result.customerLogin.loginMethod,
          password: customerDetails.password,
        });
      } else {
        navigate(`/admin/orders/${result.order._id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const needsAccount = !customerId;
  const total = Number(form.totalAmount || 0);
  const balance = total - Number(form.advancePayment || 0);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/admin/dashboard" className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create Walk-in Order</h1>
          <p className="text-sm text-slate-500">Record in-shop measurements, payment and worker assignment.</p>
        </div>
      </div>
      <ErrorAlert message={error} onClose={() => setError('')} />
      {createdAccount && (
        <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <p className="font-semibold">Walk-in order saved. Share these customer login details securely:</p>
          <p>Login with {createdAccount.loginMethod}: <strong>{createdAccount.loginIdentifier}</strong></p>
          <p>Temporary password: <strong>{createdAccount.password}</strong></p>
          <button type="button" onClick={() => navigate(`/admin/orders/${createdAccount.orderId}`)}
            className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white">
            Open saved order
          </button>
        </div>
      )}

      <form onSubmit={submit} className="space-y-5">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Customer Details</h2>
          <label className="block text-sm font-medium text-slate-700">
            Search and select existing customer
            <input type="search" value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)}
              placeholder="Search by name or phone"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
            <select value={customerChoice}
              onChange={(event) => setCustomer(event.target.value)}
              className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
              <option value="">Select a customer or add new</option>
              {customers.filter((customer) =>
                `${customer.name} ${customer.phone}`.toLowerCase().includes(customerSearch.toLowerCase())
              ).map((customer) => (
                <option key={customer._id} value={customer._id}>{customer.name} · {customer.phone}</option>
              ))}
              <option value="new">+ New customer</option>
            </select>
          </label>
          {needsAccount && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['name', 'Customer Name', 'text', true],
                ['phone', 'Phone Number', 'tel', true],
                ['email', 'Email (optional)', 'email', false],
                ['password', 'Temporary login password', 'password', true],
                ['address', 'Address', 'text', false],
              ].map(([key, label, type, required]) => (
                <label key={key} className="text-sm font-medium text-slate-700">
                  {label}{required && ' *'}
                  <input type={type} required={required} minLength={key === 'password' ? 6 : undefined}
                    value={customerDetails[key]} onChange={(event) => updateCustomer(key, event.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                </label>
              ))}
              <p className="sm:col-span-2 text-xs text-slate-500">
                If no email is provided, the customer signs in with their phone number. Give the temporary password securely.
              </p>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Order Details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Dress Type
              <select value={form.dressType} onChange={(event) => setForm((current) => ({
                ...current,
                dressType: event.target.value,
                measurement: '',
                measurementValues: {},
              }))} className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                {Object.keys(DRESS_FIELDS).map((dress) => <option key={dress}>{dress}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Quantity
              <input type="number" min="1" required value={form.quantity}
                onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
            </label>
            {customerId && (
              <label className="text-sm font-medium text-slate-700">
                Reuse saved measurements
                <select value={form.measurement} onChange={(event) => handleMeasurementSelect(event.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                  <option value="">Take new measurements</option>
                  {measurements.filter((item) => item.dressType === form.dressType).map((item) => (
                    <option key={item._id} value={item._id}>{item.label} · {item.unit}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-sm font-medium text-slate-700">
              Assign Worker
              <select value={form.worker} onChange={(event) => setForm({ ...form, worker: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                <option value="">Unassigned</option>
                {workers.map((worker) => <option key={worker._id} value={worker._id}>{worker.name}</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {DRESS_FIELDS[form.dressType].map((field) => (
              <label key={field} className="text-xs font-medium text-slate-600">
                {field.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}
                <input type={['neckDesign', 'bottom'].includes(field) ? 'text' : 'number'} min="0" step="0.25"
                  value={form.measurementValues[field] ?? ''}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    measurement: '',
                    measurementValues: { ...current.measurementValues, [field]: event.target.value },
                  }))}
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea value={form.designDescription} onChange={(event) => setForm({ ...form, designDescription: event.target.value })}
              placeholder="Design instructions" className="min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <textarea value={form.specialInstructions} onChange={(event) => setForm({ ...form, specialInstructions: event.target.value })}
              placeholder="Additional notes and special requirements" className="min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Reference image (optional)
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => setReferenceImage(event.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm" />
          </label>
          {referenceImage && <p className="text-xs text-slate-500">{referenceImage.name}</p>}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Payment and Schedule</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Total amount (₹)
              <input type="number" min="0" step="0.01" value={form.totalAmount}
                onChange={(event) => setForm({ ...form, totalAmount: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Advance amount (₹)
              <input type="number" min="0" max={total} step="0.01" value={form.advancePayment}
                onChange={(event) => setForm({ ...form, advancePayment: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Payment method
              <select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                {['Cash', 'UPI', 'Card', 'Bank Transfer'].map((method) => <option key={method}>{method}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Order Date
              <input type="date" value={form.orderDate} onChange={(event) => setForm({ ...form, orderDate: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Expected completion date
              <input type="date" value={form.expectedCompletionDate} onChange={(event) => setForm({ ...form, expectedCompletionDate: event.target.value })}
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
            </label>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
              <span>Total ₹{total.toFixed(2)} · Balance</span><strong>₹{balance.toFixed(2)}</strong>
            </div>
          </div>
        </section>
        <div className="flex justify-end gap-3">
          <Link to="/admin/dashboard" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">Cancel</Link>
          <button type="submit" disabled={saving || Boolean(createdAccount)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-900 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
            <Save className="h-4 w-4" />{saving ? 'Saving…' : 'Create Walk-in Order'}
          </button>
        </div>
      </form>
    </div>
  );
}

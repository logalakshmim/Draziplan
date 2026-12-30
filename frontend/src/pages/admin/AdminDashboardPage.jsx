import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  PlusCircle,
  ShoppingBag,
  Store,
  Wallet,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { dashboardService, workerService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';
import OrderStatusChart from '../../components/charts/OrderStatusChart.jsx';
import RevenueChart from '../../components/charts/RevenueChart.jsx';

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, workerResult] = await Promise.all([
        dashboardService.getAdmin(),
        workerService.getRecords(),
      ]);
      setData({ ...res, workerRecords: workerResult.records || [] });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} />;

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('dashboard.welcome')}, {user?.name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{t('app.pickupOnlyNotice')}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/walk-in"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-xs transition-colors"
          >
            <Store className="w-4 h-4" />
            Create Walk-in Order
          </Link>
          <Link
            to="/admin/orders/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            {t('nav.createOrder')}
          </Link>
          <Link
            to="/admin/customers/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            {t('nav.addCustomer')}
          </Link>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title={t('dashboard.totalCustomers')}
          value={stats.totalCustomers ?? 0}
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title={t('dashboard.totalWorkers')}
          value={stats.totalWorkers ?? 0}
          icon={UserCheck}
          accent="blue"
        />
        <StatCard
          title={t('dashboard.totalOrders')}
          value={stats.totalOrders ?? 0}
          icon={ShoppingBag}
          accent="indigo"
        />
        <StatCard
          title={t('dashboard.pendingOrders')}
          value={stats.pendingOrders ?? 0}
          subtitle={`${stats.totalOrders ?? 0} ${t('nav.orders')}`}
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title={t('dashboard.readyForPickup')}
          value={stats.readyForPickup ?? 0}
          subtitle={t('common.pickupOnly')}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title={t('dashboard.totalRevenue')}
          value={`₹${(stats.totalRevenue ?? 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          accent="green"
        />
        <StatCard
          title={t('dashboard.collectedAmount')}
          value={`₹${(stats.collectedAmount ?? 0).toLocaleString('en-IN')}`}
          icon={Wallet}
          accent="blue"
        />
        <StatCard
          title={t('dashboard.pendingBalance')}
          value={`₹${(stats.pendingBalance ?? 0).toLocaleString('en-IN')}`}
          icon={CreditCard}
          accent="amber"
        />
      </div>

      {/* Big Shop-Owner Quick Action Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          to="/admin/orders/new"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
        >
          <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-800">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <span className="text-sm font-semibold text-slate-800">{t('nav.createOrder')}</span>
        </Link>
        <Link
          to="/admin/measurements"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
        >
          <div className="p-2.5 rounded-xl bg-blue-100 text-blue-800">
            <UserCheck className="w-5 h-5" />
          </div>
          <span className="text-sm font-semibold text-slate-800">{t('nav.measurements')}</span>
        </Link>
        <Link
          to="/admin/payments"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 transition-colors"
        >
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800">
            <CreditCard className="w-5 h-5" />
          </div>
          <span className="text-sm font-semibold text-slate-800">{t('payments.recordPayment')}</span>
        </Link>
        <Link
          to="/admin/scheduling"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
        >
          <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-800">
            <CalendarClock className="w-5 h-5" />
          </div>
          <span className="text-sm font-semibold text-slate-800">{t('nav.scheduling')}</span>
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">ONLINE BOOKING REQUESTS</h2>
            <p className="text-xs text-slate-500">Customer bookings waiting for your review and manual worker assignment.</p>
          </div>
          <Link to="/admin/booking-requests" className="text-xs font-semibold text-blue-600 hover:underline">
            Review all requests
          </Link>
        </div>
        {(data?.pendingOnlineBookings || []).length === 0 ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.pendingOnlineBookings.map((booking) => (
              <Link key={booking._id} to="/admin/booking-requests" className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 hover:border-amber-400">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-indigo-900">{booking.orderNumber}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">{booking.bookingStatus}</span>
                </div>
                <p className="mt-2 text-sm text-slate-800">{booking.customer?.name} · {booking.customer?.phone}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {booking.dressItems?.map((item) => `${item.quantity}x ${item.dressType}`).join(', ')} · {new Date(booking.orderDate).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <OrderStatusChart data={data?.statusCounts || []} />
        <RevenueChart data={data?.revenueChart || []} />
      </div>

      {/* Worker Workload & Upcoming Completion Dates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              {t('dashboard.workerWorkload')}
            </h3>
            <Link to="/admin/workers" className="text-xs font-semibold text-blue-600 hover:underline">
              {t('common.view')}
            </Link>
          </div>
          {(data?.workerWorkload || []).length === 0 ? (
            <p className="text-sm text-slate-500">{t('common.noData')}</p>
          ) : (
            <div className="space-y-4">
              {data.workerWorkload.map((w) => (
                <div key={w._id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold text-slate-900">{w.name}</span>
                      <span className="ml-2 text-xs text-slate-500">({w.specialty})</span>
                    </div>
                    <span className="text-xs font-semibold text-indigo-800">
                      {w.activeTasks} {t('workers.activeTasks')} • {w.queuedHours} {t('common.hours')}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        w.loadPercent > 80
                          ? 'bg-amber-500'
                          : w.loadPercent > 40
                          ? 'bg-blue-600'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(4, w.loadPercent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              {t('dashboard.upcomingCompletions')}
            </h3>
            <Link to="/admin/scheduling" className="text-xs font-semibold text-blue-600 hover:underline">
              {t('nav.scheduling')}
            </Link>
          </div>
          {(data?.upcomingCompletions || []).length === 0 ? (
            <p className="text-sm text-slate-500">{t('common.noData')}</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingCompletions.map((o) => (
                <Link
                  key={o._id}
                  to={`/admin/orders/${o._id}`}
                  className="block rounded-xl border border-slate-200 p-3 hover:border-indigo-300 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {o.orderNumber} — {o.customer?.name} ({o.quantity}x {t(`dressTypes.${o.dressType}`)})
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {o.schedulingExplanation}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-indigo-900">
                        {new Date(o.expectedCompletionDate).toLocaleDateString()}
                      </p>
                      <OrderStatusBadge status={o.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">WORKER-WISE WORK RECORDS</h2>
            <p className="text-xs text-slate-500">Track assigned, completed and active work for each worker.</p>
          </div>
          <Link to="/admin/worker-records" className="text-xs font-semibold text-blue-600 hover:underline">
            View all records
          </Link>
        </div>
        {(data?.workerRecords || []).length === 0 ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.workerRecords.map((record) => (
              <Link key={record.worker._id} to={`/admin/worker-records?workerId=${record.worker._id}`} className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:bg-slate-50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{record.worker.name}</span>
                  <span className="text-xs text-indigo-800">{record.totalWorkHours} work hours</span>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  Assigned {record.totalAssignedOrders} · Completed {record.completedOrders} · Pending {record.pendingOrders} · Active {record.currentActiveTasks}
                </p>
                {record.orders.slice(0, 2).map((order) => (
                  <p key={order._id} className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                    {order.orderNumber} · {order.customer?.name} · {order.dressItems?.map((item) => `${item.quantity}x ${item.dressType}`).join(', ')} · {order.status} · ₹{order.totalAmount} (Advance ₹{order.advanceAmount})
                  </p>
                ))}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">{t('dashboard.recentOrders')}</h3>
          <Link to="/admin/orders" className="text-xs font-semibold text-blue-600 hover:underline">
            {t('common.view')}
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">{t('orders.orderNumber')}</th>
                <th className="px-5 py-3">{t('orders.customer')}</th>
                <th className="px-5 py-3">{t('measurements.dressType')}</th>
                <th className="px-5 py-3">{t('common.status')}</th>
                <th className="px-5 py-3">{t('orders.expectedCompletion')}</th>
                <th className="px-5 py-3">{t('orders.totalAmount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentOrders || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                data.recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-indigo-900">
                      <Link to={`/admin/orders/${order._id}`} className="hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{order.customer?.name}</td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {order.quantity}x {t(`dressTypes.${order.dressType}`)}
                    </td>
                    <td className="px-5 py-3.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {new Date(order.expectedCompletionDate).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">₹{order.totalAmount}</span>
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

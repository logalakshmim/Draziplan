import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Ruler,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { dashboardService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';

export default function CustomerDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardService
      .getCustomer()
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} />;

  const stats = data?.stats || {};
  const orders = data?.orders || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {t('dashboard.welcome')}, {user?.name}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('customerPortal.subtitle')}</p>
      </div>

      <div className="flex items-center gap-2.5 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm font-medium text-amber-900">
        <Store className="w-5 h-5 text-amber-600 shrink-0" />
        <span>{t('customerPortal.pickupReminder')}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('customerPortal.activeOrders')}
          value={stats.activeOrders ?? 0}
          icon={ShoppingBag}
          accent="indigo"
        />
        <StatCard
          title={t('customerPortal.readyPickup')}
          value={stats.readyForPickup ?? 0}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title={t('customerPortal.savedMeasurements')}
          value={stats.measurementCount ?? 0}
          icon={Ruler}
          accent="blue"
        />
        <StatCard
          title={t('customerPortal.remainingDue')}
          value={`₹${(stats.remainingBalance ?? 0).toLocaleString('en-IN')}`}
          subtitle={`${t('orders.totalAmount')}: ₹${(stats.totalBilled ?? 0).toLocaleString('en-IN')}`}
          icon={CreditCard}
          accent="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">{t('nav.myOrders')}</h2>
          <Link to="/customer/orders" className="text-xs font-semibold text-blue-600 hover:underline">
            {t('common.view')}
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-3">
            {orders.slice(0, 5).map((o) => (
              <div
                key={o._id}
                className="rounded-xl border border-slate-200 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-indigo-900">{o.orderNumber}</span>
                      {o.bookingStatus === 'Pending Admin Approval'
                        ? <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{o.bookingStatus}</span>
                        : o.bookingStatus === 'Rejected'
                        ? <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Booking Rejected</span>
                        : <OrderStatusBadge status={o.status} />}
                    <PaymentStatusBadge status={o.paymentStatus} />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                    <CalendarClock className="w-4 h-4 text-blue-600" />
                    {t('orders.expectedCompletion')}:{' '}
                    {o.bookingStatus === 'Pending Admin Approval'
                      ? 'Pending approval'
                      : new Date(o.expectedCompletionDate).toLocaleDateString()}
                  </div>
                </div>
                <p className="text-sm text-slate-700">
                  {o.dressItems?.length
                    ? o.dressItems.map((item) => `${item.quantity}x ${t(`dressTypes.${item.dressType}`)}`).join(', ')
                    : `${o.quantity}x ${t(`dressTypes.${o.dressType}`)}`} • {t('orders.totalAmount')}: ₹
                  {o.totalAmount} • {t('orders.remainingBalance')}: ₹{o.remainingBalance}
                </p>
                <p className="text-xs text-slate-500">Booking source: {o.bookingSource}</p>
                {o.schedulingExplanation && (
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                    {o.schedulingExplanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

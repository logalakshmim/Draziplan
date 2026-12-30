import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, Clock, RefreshCw } from 'lucide-react';
import { schedulingService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { OrderStatusBadge } from '../../components/common/StatusBadge.jsx';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SchedulingPage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await schedulingService.getOverview();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleRecalculate = async () => {
    setRecalculating(true);
    setError('');
    setSuccess('');
    try {
      const res = await schedulingService.recalculate();
      setSuccess(res.message);
      loadOverview();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRecalculating(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const workingDaysText = (data?.settings?.workingDays || [])
    .map((d) => DAY_LABELS[d])
    .join(', ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('scheduling.title')}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t('scheduling.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleRecalculate}
          disabled={recalculating}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${recalculating ? 'animate-spin' : ''}`} />
          {recalculating ? t('scheduling.recalculating') : t('scheduling.recalculateAll')}
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title={t('scheduling.pendingQueue')}
          value={data?.totalPendingOrders ?? 0}
          icon={CalendarClock}
          accent="indigo"
        />
        <StatCard
          title={t('scheduling.totalPendingHours')}
          value={`${data?.totalPendingHours ?? 0} ${t('common.hours')}`}
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title={t('scheduling.shopCapacity')}
          value={`${data?.settings?.dailyWorkingHours ?? 8} ${t('common.hours')}/day`}
          subtitle={`${t('scheduling.workingDays')}: ${workingDaysText}`}
          icon={CalendarClock}
          accent="green"
        />
      </div>

      {/* Worker Capacity & Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="text-base font-semibold text-slate-900">{t('dashboard.workerWorkload')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.workerWorkload || []).map((w) => (
            <div key={w._id} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">{w.name}</span>
                <span className="text-xs font-semibold text-indigo-800">
                  {w.queuedHours}h / {w.dailyWorkingHours}h/day
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    w.utilizationPercent > 80 ? 'bg-amber-500' : 'bg-blue-600'
                  }`}
                  style={{ width: `${Math.max(5, w.utilizationPercent)}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {w.activeOrderCount} {t('workers.activeTasks')} • ~{w.estimatedDaysToClear}{' '}
                {t('common.days')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Pending Queue with Explanations */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          {t('scheduling.pendingQueue')} ({(data?.pendingOrders || []).length})
        </h2>

        {(data?.pendingOrders || []).length === 0 ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-3">
            {data.pendingOrders.map((o) => (
              <div
                key={o._id}
                className="rounded-xl border border-slate-200 p-4 hover:border-indigo-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      to={`/admin/orders/${o._id}`}
                      className="font-bold text-indigo-900 hover:underline"
                    >
                      {o.orderNumber}
                    </Link>
                    <OrderStatusBadge status={o.status} />
                    <span className="text-sm text-slate-700">
                      {o.customer?.name} • {o.quantity}x {t(`dressTypes.${o.dressType}`)}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-emerald-700">
                    {t('orders.expectedCompletion')}:{' '}
                    {new Date(o.expectedCompletionDate).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                  <strong>{t('scheduling.explanation')}:</strong> {o.schedulingExplanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

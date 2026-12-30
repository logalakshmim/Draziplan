import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ClipboardList, Clock, Scissors, Activity } from 'lucide-react';
import { dashboardService, orderService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { OrderStatusBadge } from '../../components/common/StatusBadge.jsx';

export default function WorkerDashboardPage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getWorker();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickStatus = async (orderId, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      const res = await orderService.updateStatus(orderId, nextStatus);
      setSuccess(res.message);
      loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner />;

  const stats = data?.stats || {};
  const tasks = data?.tasks || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('workerPortal.title')}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t('workerPortal.subtitle')}</p>
        </div>
        <Link
          to="/worker/tasks"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 text-white text-sm font-semibold"
        >
          <ClipboardList className="w-4 h-4" />
          {t('nav.assignedTasks')}
        </Link>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title={t('workerPortal.assignedCount')}
          value={stats.totalAssigned ?? 0}
          icon={ClipboardList}
          accent="indigo"
        />
        <StatCard
          title={t('workerPortal.pendingCount')}
          value={stats.pendingTasks ?? 0}
          icon={Scissors}
          accent="blue"
        />
        <StatCard
          title={t('workerPortal.activeCount')}
          value={stats.activeTasks ?? 0}
          icon={Activity}
          accent="amber"
        />
        <StatCard
          title={t('workerPortal.completedCount')}
          value={stats.completedTasks ?? 0}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title={t('workerPortal.pendingHours')}
          value={`${stats.pendingHours ?? 0} ${t('common.hours')}`}
          icon={Clock}
          accent="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="text-base font-semibold text-slate-900">{t('nav.assignedTasks')}</h2>

        {tasks.length === 0 ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      to={`/worker/tasks/${task._id}`}
                      className="font-bold text-indigo-900 hover:underline"
                    >
                      {task.orderNumber}
                    </Link>
                    <OrderStatusBadge status={task.status} />
                  </div>
                  <p className="text-sm text-slate-700 mt-1">
                    {task.customer?.name} • {task.quantity}x {t(`dressTypes.${task.dressType}`)} •{' '}
                    {task.estimatedHours} {t('common.hours')}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('orders.expectedCompletion')}:{' '}
                    {new Date(task.expectedCompletionDate).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/worker/tasks/${task._id}`}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                  >
                    {t('common.view')} & {t('nav.measurements')}
                  </Link>
                  {task.status === 'Order Received' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(task._id, 'Cutting')}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold"
                    >
                      {t('workerPortal.startCutting')}
                    </button>
                  )}
                  {task.status === 'Cutting' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(task._id, 'Stitching')}
                      className="px-3.5 py-2 rounded-xl bg-indigo-700 text-white hover:bg-indigo-800 text-xs font-semibold"
                    >
                      {t('workerPortal.startStitching')}
                    </button>
                  )}
                  {task.status === 'Stitching' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(task._id, 'Finishing')}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 text-white hover:bg-amber-700 text-xs font-semibold"
                    >
                      {t('workerPortal.startFinishing')}
                    </button>
                  )}
                  {task.status === 'Finishing' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(task._id, 'Ready')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold"
                    >
                      {t('workerPortal.markCompleted')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

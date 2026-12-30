import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { orderService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge } from '../../components/common/StatusBadge.jsx';

export default function AssignedTasksPage() {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    orderService
      .getAll(statusFilter ? { status: statusFilter } : {})
      .then((res) => setTasks(res.orders || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('nav.assignedTasks')}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t('workerPortal.subtitle')}</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="">{t('common.all')} {t('common.status')}</option>
          <option value="Order Received">{t('statuses.Order Received')}</option>
          <option value="Cutting">{t('statuses.Cutting')}</option>
          <option value="Stitching">{t('statuses.Stitching')}</option>
          <option value="Finishing">{t('statuses.Finishing')}</option>
          <option value="Ready">{t('statuses.Ready')}</option>
        </select>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">{t('orders.orderNumber')}</th>
                  <th className="px-5 py-3">{t('orders.customer')}</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Booking Source</th>
                  <th className="px-5 py-3">{t('measurements.dressType')}</th>
                  <th className="px-5 py-3">{t('orders.estimatedHours')}</th>
                  <th className="px-5 py-3">{t('orders.expectedCompletion')}</th>
                  <th className="px-5 py-3">{t('common.status')}</th>
                  <th className="px-5 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-8 text-center text-slate-500">
                      {t('common.noData')}
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => (
                    <tr key={task._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-indigo-900">
                        {task.orderNumber}
                      </td>
                      <td className="px-5 py-3.5">{task.customer?.name}</td>
                      <td className="px-5 py-3.5">{task.customer?.phone}</td>
                      <td className="px-5 py-3.5">{task.bookingSource}</td>
                      <td className="px-5 py-3.5">
                        {task.dressItems?.length
                          ? task.dressItems.map((item) => `${item.quantity}x ${t(`dressTypes.${item.dressType}`)}`).join(', ')
                          : `${task.quantity}x ${t(`dressTypes.${task.dressType}`)}`}
                      </td>
                      <td className="px-5 py-3.5">
                        {task.estimatedHours} {t('common.hours')}
                      </td>
                      <td className="px-5 py-3.5">
                        {new Date(task.expectedCompletionDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <OrderStatusBadge status={task.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/worker/tasks/${task._id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 hover:bg-indigo-100 text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {t('common.view')}
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

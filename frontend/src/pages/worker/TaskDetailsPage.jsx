import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CheckCircle2, Ruler } from 'lucide-react';
import { orderService } from '../../services/shopServices.js';
import { getErrorMessage, getReferenceImageUrl } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge } from '../../components/common/StatusBadge.jsx';

const WORKER_STATUSES = ['Order Received', 'Cutting', 'Stitching', 'Finishing', 'Ready'];

export default function TaskDetailsPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadTask = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await orderService.getById(id);
      setOrder(res.order);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTask();
  }, [id]);

  const handleStatusUpdate = async (newStatus) => {
    setError('');
    setSuccess('');
    try {
      const res = await orderService.updateStatus(id, newStatus);
      setSuccess(res.message);
      loadTask();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!order) return <ErrorAlert message={error || 'Task not found'} />;
  const currentStatusIndex = WORKER_STATUSES.indexOf(order.status);
  const nextStatus = currentStatusIndex >= 0
    ? WORKER_STATUSES[currentStatusIndex + 1]
    : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/worker/tasks"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {order.customer?.name} • {order.dressItems?.length
                ? order.dressItems.map((item) => `${item.quantity}x ${t(`dressTypes.${item.dressType}`)}`).join(', ')
                : `${order.quantity}x ${t(`dressTypes.${order.dressType}`)}`}
            </p>
          </div>
        </div>

      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      {/* Progress Update Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h2 className="text-base font-semibold text-slate-900">{t('orders.updateStatus')}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-xl bg-indigo-900 px-4 py-3 text-xs font-bold text-white">{t(`statuses.${order.status}`)}</span>
          {nextStatus && (
            <button type="button"
              onClick={() => handleStatusUpdate(nextStatus)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Advance to {t(`statuses.${nextStatus}`)}
            </button>
          )}
        </div>
        {order.notes && (
          <p className="text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <strong>{t('common.notes')}:</strong> {order.notes}
          </p>
        )}
      </div>

      {/* Required Measurements */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <Ruler className="w-5 h-5 text-blue-600" />
          <h2>{t('nav.measurements')}</h2>
        </div>

        {order.dressItems?.length > 0 ? order.dressItems.map((item, index) => {
          const values = item.measurement?.values || item.measurements || {};
          return (
            <div key={item._id || index} className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-indigo-900">{item.quantity} × {t(`dressTypes.${item.dressType}`)}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== '').map(([field, value]) => (
                  <div key={field} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                    <p className="text-xs text-slate-500">{t(`measurements.fields.${field}`, field)}</p>
                    <p className="mt-0.5 text-lg font-bold text-indigo-950">{value}</p>
                  </div>
                ))}
              </div>
              {item.designDescription && <p className="mt-3 text-sm text-slate-700"><strong>Design:</strong> {item.designDescription}</p>}
            </div>
          );
        }) : !order.measurement ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-indigo-900">
              {t(`dressTypes.${order.measurement.dressType}`)} — {order.measurement.label} (
              {order.measurement.unit})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(order.measurement.values || {})
                .filter(([, v]) => v !== null && v !== undefined)
                .map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center"
                  >
                    <p className="text-xs text-slate-500">{t(`measurements.fields.${k}`, k)}</p>
                    <p className="text-lg font-bold text-indigo-950 mt-0.5">
                      {v} <span className="text-xs font-normal">{order.measurement.unit}</span>
                    </p>
                  </div>
                ))}
            </div>
            {order.measurement.notes && (
              <p className="text-xs text-slate-600">{order.measurement.notes}</p>
            )}
          </div>
        )}
        {order.designDescription && <p className="text-sm text-slate-700"><strong>Design instructions:</strong> {order.designDescription}</p>}
        {order.specialInstructions && <p className="text-sm text-slate-700"><strong>Special instructions:</strong> {order.specialInstructions}</p>}
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <p><strong>Customer phone:</strong> {order.customer?.phone || '—'}</p>
          <p><strong>Booking source:</strong> {order.bookingSource}</p>
          <p><strong>Total work hours:</strong> {order.estimatedHours}</p>
          <p><strong>Expected completion:</strong> {new Date(order.expectedCompletionDate).toLocaleDateString()}</p>
        </div>
        {order.referenceImages?.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {order.referenceImages.map((image, index) => (
              <a key={index} href={getReferenceImageUrl(image.url)} target="_blank" rel="noreferrer">
                <img src={getReferenceImageUrl(image.url)} alt={`Design reference ${index + 1}`} className="h-28 w-28 rounded-xl border border-slate-200 object-cover" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

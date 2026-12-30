import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Ruler,
  Store,
} from 'lucide-react';
import { orderService, paymentService, workerService } from '../../services/shopServices.js';
import { getErrorMessage, getReferenceImageUrl } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';
import WhatsAppModal from '../../components/common/WhatsAppModal.jsx';

const ORDER_STATUSES = [
  'Order Received',
  'Cutting',
  'Stitching',
  'Finishing',
  'Ready',
  'Collected',
];

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { t } = useTranslation();

  const [data, setData] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [whatsappData, setWhatsappData] = useState(null);

  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [paying, setPaying] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const [oRes, wRes] = await Promise.all([orderService.getById(id), workerService.getAll()]);
      setData(oRes);
      setWorkers(wRes.workers || []);
      setPayAmount(String(oRes.order?.remainingBalance || ''));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    setError('');
    setSuccess('');
    try {
      const res = await orderService.updateStatus(id, newStatus);
      setSuccess(res.message);
      if (res.whatsappNotification) {
        setWhatsappData(res.whatsappNotification);
      }
      loadOrder();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleWorkerReassign = async (workerId) => {
    setError('');
    setSuccess('');
    try {
      const res = await orderService.update(id, { worker: workerId || null });
      setSuccess(res.message);
      loadOrder();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setPaying(true);
    setError('');
    setSuccess('');
    try {
      const res = await paymentService.create({
        order: id,
        amount: Number(payAmount),
        paymentMethod: payMethod,
      });
      setSuccess(res.message);
      loadOrder();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!data?.order) return <ErrorAlert message={error || 'Order not found'} />;

  const { order, payments = [], whatsappNotification } = data;
  const activeStepIndex = ORDER_STATUSES.indexOf(order.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">{order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {order.customer?.name} ({order.customer?.phone}) • {order.dressItems?.length
                ? order.dressItems.map((item) => `${item.quantity}x ${t(`dressTypes.${item.dressType}`)}`).join(', ')
                : `${order.quantity}x ${t(`dressTypes.${order.dressType}`)}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {order.status !== 'Ready' && order.status !== 'Collected' && (
            <button
              type="button"
              onClick={() => handleStatusChange('Ready')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t('orders.markReady')}
            </button>
          )}
          {(order.status === 'Ready' || whatsappNotification) && (
            <button
              type="button"
              onClick={async () => {
                const res = await orderService.getWhatsApp(order._id);
                setWhatsappData(res.whatsappNotification);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-sm font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              {t('orders.whatsappNotify')}
            </button>
          )}
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      {/* Progress Stepper */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-semibold text-slate-900">{t('orders.statusTimeline')}</h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            <Store className="w-3.5 h-3.5" />
            {t('common.pickupOnly')} ({t('common.noHomeDelivery')})
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {ORDER_STATUSES.map((st, idx) => {
            const reached = idx <= activeStepIndex;
            const current = idx === activeStepIndex;
            return (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(st)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  current
                    ? 'bg-indigo-900 text-white border-indigo-900 shadow-xs'
                    : reached
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <p className="text-[11px] font-medium opacity-75">Step {idx + 1}</p>
                <p className="text-xs font-bold mt-0.5">{t(`statuses.${st}`)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Smart Scheduling Card & Worker Assignment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-indigo-50/70 rounded-2xl border border-indigo-200 p-5 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-indigo-950">
            <CalendarClock className="w-5 h-5 text-indigo-700" />
            <h2>{t('orders.expectedCompletion')}</h2>
          </div>
          <p className="text-2xl font-bold text-indigo-950">
            {new Date(order.expectedCompletionDate).toLocaleDateString('en-IN', {
              weekday: 'long',
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </p>
          <p className="text-xs text-slate-700 bg-white rounded-xl p-3 border border-indigo-100 leading-relaxed">
            <strong>{t('orders.predictionReason')}:</strong> {order.schedulingExplanation}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">{t('orders.worker')}</h2>
          <select
            value={order.worker?._id || ''}
            onChange={(e) => handleWorkerReassign(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="">{t('orders.unassigned')}</option>
            {workers.map((w) => (
              <option key={w._id} value={w._id}>
                {w.name} ({w.specialty}) — {w.dailyWorkingHours}h/day
              </option>
            ))}
          </select>

          <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
            <div>
              <span className="text-slate-500">{t('orders.estimatedHours')}</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {order.estimatedHours} {t('common.hours')}
              </p>
            </div>
            <div>
              <span className="text-slate-500">{t('orders.priority')}</span>
              <p className="font-bold text-slate-900 mt-0.5">{order.priority}</p>
            </div>
            <div>
              <span className="text-slate-500">{t('orders.orderDate')}</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {new Date(order.orderDate).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Measurements & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Ruler className="w-5 h-5 text-blue-600" />
            <h2>{t('nav.measurements')}</h2>
          </div>
          {order.dressItems?.length > 0 ? (
            <div className="space-y-4">
              {order.dressItems.map((item, index) => {
                const values = item.measurement?.values || item.measurements || {};
                return (
                  <div key={item._id || index} className="rounded-xl border border-slate-200 p-3">
                    <p className="text-xs font-semibold text-indigo-800">
                      {item.quantity}x {t(`dressTypes.${item.dressType}`)}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                      {Object.entries(values)
                        .filter(([, value]) => value !== null && value !== undefined && value !== '')
                        .map(([field, value]) => (
                          <div key={field} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                            <span className="text-slate-500">{t(`measurements.fields.${field}`, field)}: </span>
                            <span className="font-bold text-slate-900">{value}</span>
                          </div>
                        ))}
                    </div>
                    {item.designDescription && <p className="mt-2 text-xs text-slate-700"><strong>Design:</strong> {item.designDescription}</p>}
                  </div>
                );
              })}
            </div>
          ) : !order.measurement ? (
            <p className="text-sm text-slate-500">{t('common.noData')}</p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-indigo-800">
                {t(`dressTypes.${order.measurement.dressType}`)} — {order.measurement.label}
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {Object.entries(order.measurement.values || {})
                  .filter(([, v]) => v !== null && v !== undefined)
                  .map(([k, v]) => (
                    <div key={k} className="bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200">
                      <span className="text-slate-500">{t(`measurements.fields.${k}`, k)}: </span>
                      <span className="font-bold text-slate-900">
                        {v} {order.measurement.unit}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              <h2>{t('nav.payments')}</h2>
            </div>
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500">{t('orders.totalAmount')}</span>
              <p className="text-base font-bold text-slate-900">₹{order.totalAmount}</p>
            </div>
            <div>
              <span className="text-slate-500">{t('orders.paidAmount')}</span>
              <p className="text-base font-bold text-emerald-700">₹{order.paidAmount}</p>
            </div>
            <div>
              <span className="text-slate-500">{t('orders.remainingBalance')}</span>
              <p className="text-base font-bold text-indigo-900">₹{order.remainingBalance}</p>
            </div>
          </div>

          {order.remainingBalance > 0 && (
            <form onSubmit={handleRecordPayment} className="flex flex-wrap gap-2">
              <input
                type="number"
                min="1"
                max={order.remainingBalance}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder={t('payments.amount')}
                className="flex-1 min-w-[120px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
              <button
                type="submit"
                disabled={paying}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
              >
                {paying ? t('common.saving') : t('payments.recordPayment')}
              </button>
            </form>
          )}

          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between text-xs p-2.5 rounded-lg border border-slate-200"
              >
                <span>
                  {p.paymentType} • {p.paymentMethod} •{' '}
                  {new Date(p.paymentDate).toLocaleDateString()}
                </span>
                <span className="font-bold text-emerald-700">₹{p.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-semibold text-slate-900">Design Instructions</h2>
          <p className="mt-1 text-sm text-slate-700">{order.designDescription || 'No overall design description.'}</p>
          {order.specialInstructions && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{order.specialInstructions}</p>}
          <p className="mt-2 text-xs text-slate-500">Booking source: {order.bookingSource}</p>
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
      </section>

      <WhatsAppModal notification={whatsappData} onClose={() => setWhatsappData(null)} />
    </div>
  );
}

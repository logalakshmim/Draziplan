import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CalendarClock, Save, Sparkles, Store } from 'lucide-react';
import {
  customerService,
  measurementService,
  orderService,
  schedulingService,
  settingsService,
  workerService,
} from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';

const DRESS_TYPES = ['Shirt', 'Pant', 'Blouse', 'Kurta', 'Salwar', 'Other'];

export default function CreateOrderPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [customers, setCustomers] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState('');
  const [prediction, setPrediction] = useState(null);

  const [form, setForm] = useState({
    customer: searchParams.get('customerId') || '',
    worker: '',
    measurement: searchParams.get('measurementId') || '',
    dressType: 'Shirt',
    quantity: 1,
    pricePerItem: 500,
    advancePayment: 0,
    paymentMethod: 'Cash',
    priority: 'Normal',
    orderDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [cRes, wRes, sRes] = await Promise.all([
          customerService.getAll(),
          workerService.getAll(),
          settingsService.get(),
        ]);
        setCustomers(cRes.customers || []);
        setWorkers(wRes.workers || []);
        setSettings(sRes.settings);

        const defaultPrice = sRes.settings?.defaultPrices?.Shirt ?? 500;
        setForm((prev) => ({ ...prev, pricePerItem: defaultPrice }));
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Load saved measurements whenever selected customer changes (reuse previous measurements!)
  useEffect(() => {
    async function loadCustomerMeasurements() {
      if (!form.customer) {
        setMeasurements([]);
        return;
      }
      try {
        const res = await measurementService.getAll({ customerId: form.customer });
        setMeasurements(res.measurements || []);
      } catch {
        setMeasurements([]);
      }
    }
    loadCustomerMeasurements();
  }, [form.customer]);

  const handleDressChange = (dressType) => {
    const defaultPrice = settings?.defaultPrices?.[dressType] ?? 500;
    setForm((prev) => ({
      ...prev,
      dressType,
      pricePerItem: defaultPrice,
    }));
    setPrediction(null);
  };

  const handlePreviewSchedule = async () => {
    setPreviewing(true);
    setError('');
    try {
      const res = await schedulingService.preview({
        dressType: form.dressType,
        quantity: Number(form.quantity),
        workerId: form.worker || null,
        orderDate: form.orderDate,
        priority: form.priority,
      });
      setPrediction(res.prediction);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPreviewing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await orderService.create({
        ...form,
        quantity: Number(form.quantity),
        pricePerItem: Number(form.pricePerItem),
        advancePayment: Number(form.advancePayment || 0),
        worker: form.worker || null,
        measurement: form.measurement || null,
      });
      navigate(`/admin/orders/${res.order._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const totalAmount = Number(form.quantity || 1) * Number(form.pricePerItem || 0);
  const remaining = Math.max(0, totalAmount - Number(form.advancePayment || 0));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/admin/orders"
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('orders.createTitle')}</h1>
          <p className="text-sm text-slate-500">{t('app.pickupOnlyNotice')}</p>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.customer')} *
              </label>
              <select
                value={form.customer}
                onChange={(e) => setForm({ ...form, customer: e.target.value, measurement: '' })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                required
              >
                <option value="">-- {t('measurements.selectCustomer')} --</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.measurement')}
              </label>
              <select
                value={form.measurement}
                onChange={(e) => {
                  const mId = e.target.value;
                  const found = measurements.find((m) => m._id === mId);
                  setForm((prev) => ({
                    ...prev,
                    measurement: mId,
                    ...(found ? { dressType: found.dressType } : {}),
                  }));
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="">{t('common.none')}</option>
                {measurements.map((m) => (
                  <option key={m._id} value={m._id}>
                    {t(`dressTypes.${m.dressType}`)} — {m.label} ({m.unit})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">{t('measurements.reuseHint')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('measurements.dressType')} *
              </label>
              <select
                value={form.dressType}
                onChange={(e) => handleDressChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                {DRESS_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {t(`dressTypes.${dt}`)} ({settings?.dressDurations?.[dt] ?? 3}{' '}
                    {t('common.hours')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.worker')}
              </label>
              <select
                value={form.worker}
                onChange={(e) => {
                  setForm({ ...form, worker: e.target.value });
                  setPrediction(null);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="">{t('orders.unassigned')}</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} ({w.specialty}) — {w.pendingHours}h queued
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.quantity')} *
              </label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => {
                  setForm({ ...form, quantity: e.target.value });
                  setPrediction(null);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.pricePerItem')} (₹) *
              </label>
              <input
                type="number"
                min="0"
                value={form.pricePerItem}
                onChange={(e) => setForm({ ...form, pricePerItem: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.priority')}
              </label>
              <select
                value={form.priority}
                onChange={(e) => {
                  setForm({ ...form, priority: e.target.value });
                  setPrediction(null);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="Normal">{t('orders.normal')}</option>
                <option value="Urgent">{t('orders.urgent')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.orderDate')}
              </label>
              <input
                type="date"
                value={form.orderDate}
                onChange={(e) => {
                  setForm({ ...form, orderDate: e.target.value });
                  setPrediction(null);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Payment Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.advancePayment')} (₹)
              </label>
              <input
                type="number"
                min="0"
                max={totalAmount}
                value={form.advancePayment}
                onChange={(e) => setForm({ ...form, advancePayment: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('orders.paymentMethod')}
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 flex flex-col justify-center">
              <div className="flex justify-between text-xs text-slate-600">
                <span>{t('orders.totalAmount')}:</span>
                <span className="font-bold text-slate-900">₹{totalAmount}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600 mt-1">
                <span>{t('orders.remainingBalance')}:</span>
                <span className="font-bold text-indigo-900">₹{remaining}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {t('common.notes')}
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              placeholder="Fabric color, collar style, special instructions..."
            />
          </div>
        </div>

        {/* Smart Scheduling Preview Box */}
        <div className="bg-indigo-50/70 rounded-2xl border border-indigo-200 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-indigo-950 font-semibold">
              <CalendarClock className="w-5 h-5 text-indigo-700" />
              <span>{t('nav.scheduling')}</span>
            </div>
            <button
              type="button"
              onClick={handlePreviewSchedule}
              disabled={previewing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              {previewing ? t('scheduling.recalculating') : t('orders.previewSchedule')}
            </button>
          </div>

          {prediction && (
            <div className="bg-white rounded-xl border border-indigo-200 p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-indigo-950">
                  {t('orders.expectedCompletion')}:{' '}
                  {new Date(prediction.expectedCompletionDate).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-900">
                  {prediction.estimatedHours} {t('common.hours')}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>{t('orders.predictionReason')}:</strong> {prediction.schedulingExplanation}
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-indigo-900">
            <Store className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{t('app.pickupOnlyNotice')}</span>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            to="/admin/orders"
            className="px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            {t('common.cancel')}
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {submitting ? t('common.saving') : t('nav.createOrder')}
          </button>
        </div>
      </form>
    </div>
  );
}

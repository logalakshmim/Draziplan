import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Ruler, Trash2 } from 'lucide-react';
import { customerService, measurementService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';

const DRESS_TYPES = ['Shirt', 'Pant', 'Blouse', 'Kurta', 'Salwar', 'Other'];

const FIELDS_BY_DRESS = {
  Shirt: ['length', 'chest', 'waist', 'shoulder', 'sleeveLength', 'neck', 'armhole'],
  Pant: ['length', 'waist', 'hip', 'inseam', 'outseam', 'thigh', 'ankle'],
  Blouse: ['length', 'chest', 'waist', 'shoulder', 'sleeveLength', 'armhole', 'frontNeck', 'backNeck'],
  Kurta: ['length', 'chest', 'waist', 'hip', 'shoulder', 'sleeveLength', 'neck'],
  Salwar: ['length', 'waist', 'hip', 'inseam', 'thigh', 'ankle'],
  Other: ['length', 'chest', 'waist', 'hip', 'shoulder', 'sleeveLength'],
};

export default function MeasurementsPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialCustomerId = searchParams.get('customerId') || '';

  const [measurements, setMeasurements] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filterCustomer, setFilterCustomer] = useState(initialCustomerId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    customer: initialCustomerId,
    dressType: 'Shirt',
    label: 'Standard Fit',
    unit: 'inches',
    values: {},
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, cRes] = await Promise.all([
        measurementService.getAll(filterCustomer ? { customerId: filterCustomer } : {}),
        customerService.getAll(),
      ]);
      setMeasurements(mRes.measurements || []);
      setCustomers(cRes.customers || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterCustomer]);

  const handleValueChange = (field, val) => {
    setForm((prev) => ({
      ...prev,
      values: {
        ...prev.values,
        [field]: val === '' ? undefined : Number(val),
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.customer) {
      setError('Please select a customer.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await measurementService.create(form);
      setSuccess(res.message);
      setForm((prev) => ({ ...prev, label: 'Standard Fit', values: {}, notes: '' }));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      const res = await measurementService.remove(id);
      setSuccess(res.message);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const activeFields = FIELDS_BY_DRESS[form.dressType] || FIELDS_BY_DRESS.Other;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('measurements.title')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('measurements.subtitle')}</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      {/* Create Measurement Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 text-indigo-900 font-semibold">
          <Ruler className="w-5 h-5" />
          <h2>{t('measurements.addNew')}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('measurements.selectCustomer')} *
            </label>
            <select
              value={form.customer}
              onChange={(e) => setForm({ ...form, customer: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('measurements.dressType')}
            </label>
            <select
              value={form.dressType}
              onChange={(e) => setForm({ ...form, dressType: e.target.value, values: {} })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              {DRESS_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {t(`dressTypes.${dt}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('measurements.label')}
            </label>
            <input
              type="text"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="e.g. Office Slim Fit"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t('measurements.unit')}
            </label>
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
            >
              <option value="inches">{t('measurements.inches')}</option>
              <option value="cm">{t('measurements.cm')}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2">
          {activeFields.map((field) => (
            <div key={field}>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t(`measurements.fields.${field}`, field)} ({form.unit})
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={form.values[field] ?? ''}
                onChange={(e) => handleValueChange(field, e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between pt-2">
          <input
            type="text"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder={t('common.notes')}
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </form>

      {/* Filter & Saved Measurements List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            {t('customers.savedMeasurements')} ({measurements.length})
          </h2>
          <select
            value={filterCustomer}
            onChange={(e) => setFilterCustomer(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
          >
            <option value="">{t('common.all')} {t('nav.customers')}</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.phone})
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : measurements.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">{t('common.noData')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {measurements.map((m) => (
              <div key={m._id} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {m.customer?.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({m.customer?.phone})
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-indigo-800 mt-0.5">
                      {t(`dressTypes.${m.dressType}`)} — {m.label}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/orders/new?customerId=${m.customer?._id}&measurementId=${m._id}`}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                    >
                      + {t('nav.createOrder')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(m._id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  {Object.entries(m.values || {})
                    .filter(([, v]) => v !== null && v !== undefined)
                    .map(([k, v]) => (
                      <div key={k} className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200">
                        <span className="text-slate-500">{t(`measurements.fields.${k}`, k)}: </span>
                        <span className="font-semibold text-slate-900">
                          {v} {m.unit}
                        </span>
                      </div>
                    ))}
                </div>
                {m.notes && <p className="mt-2 text-xs text-slate-500">{m.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, PlusCircle, Ruler, Save } from 'lucide-react';
import { customerService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';

export default function CustomerDetailsPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', notes: '' });

  const loadCustomer = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await customerService.getById(id);
      setData(res);
      setForm({
        name: res.customer.name || '',
        phone: res.customer.phone || '',
        email: res.customer.email || '',
        address: res.customer.address || '',
        notes: res.customer.notes || '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomer();
  }, [id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await customerService.update(id, form);
      setSuccess(res.message);
      setEditing(false);
      loadCustomer();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!data?.customer) return <ErrorAlert message={error || 'Customer not found'} />;

  const { customer, measurements = [], orders = [], payments = [] } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/customers"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{customer.name}</h1>
            <p className="text-sm text-slate-500">
              {customer.phone} {customer.email ? `• ${customer.email}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/measurements?customerId=${customer._id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
          >
            <Ruler className="w-4 h-4 text-blue-600" />
            {t('measurements.addNew')}
          </Link>
          <Link
            to={`/admin/orders/new?customerId=${customer._id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            {t('nav.createOrder')}
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      {/* Customer Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">{t('customers.detailsTitle')}</h2>
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="text-sm font-semibold text-blue-600 hover:underline"
          >
            {editing ? t('common.cancel') : t('common.edit')}
          </button>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t('common.name')}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder={t('common.phone')}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={t('common.email')}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder={t('common.address')}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={t('common.notes')}
              className="sm:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              rows={2}
            />
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-900 text-white text-sm font-semibold"
              >
                <Save className="w-4 h-4" />
                {t('common.save')}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">{t('common.address')}</p>
              <p className="font-medium text-slate-900 mt-0.5">{customer.address || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('common.notes')}</p>
              <p className="font-medium text-slate-900 mt-0.5">{customer.notes || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('customers.ordersCount')}</p>
              <p className="font-bold text-indigo-900 mt-0.5">{orders.length}</p>
            </div>
          </div>
        )}
      </div>

      {/* Saved Measurements */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          {t('customers.savedMeasurements')}
        </h2>
        {measurements.length === 0 ? (
          <p className="text-sm text-slate-500">{t('common.noData')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {measurements.map((m) => (
              <div key={m._id} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-semibold text-indigo-900">
                      {t(`dressTypes.${m.dressType}`)}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">({m.label})</span>
                  </div>
                  <Link
                    to={`/admin/orders/new?customerId=${customer._id}&measurementId=${m._id}`}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    + {t('nav.createOrder')}
                  </Link>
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
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order History & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            {t('customers.orderHistory')}
          </h2>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500">{t('common.noData')}</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Link
                  key={o._id}
                  to={`/admin/orders/${o._id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-semibold text-indigo-900">
                      {o.orderNumber} ({o.quantity}x {t(`dressTypes.${o.dressType}`)})
                    </p>
                    <p className="text-xs text-slate-500">
                      {t('orders.expectedCompletion')}:{' '}
                      {new Date(o.expectedCompletionDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <OrderStatusBadge status={o.status} />
                    <p className="text-xs font-semibold text-slate-700">₹{o.totalAmount}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            {t('customers.paymentHistory')}
          </h2>
          {payments.length === 0 ? (
            <p className="text-sm text-slate-500">{t('common.noData')}</p>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {p.order?.orderNumber} • {p.paymentType}
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.paymentMethod} • {new Date(p.paymentDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-700">+ ₹{p.amount}</p>
                    <PaymentStatusBadge status="Paid" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

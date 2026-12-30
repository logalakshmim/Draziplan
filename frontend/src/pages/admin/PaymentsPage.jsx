import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CreditCard, IndianRupee, Plus, Trash2 } from 'lucide-react';
import { orderService, paymentService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';

export default function PaymentsPage() {
  const { t } = useTranslation();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    order: '',
    amount: '',
    paymentType: 'Installment',
    paymentMethod: 'Cash',
    referenceNumber: '',
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, oRes] = await Promise.all([paymentService.getAll(), orderService.getAll()]);
      setPayments(pRes.payments || []);
      setSummary(pRes.summary || {});
      const due = (oRes.orders || []).filter((o) => Number(o.remainingBalance) > 0);
      setUnpaidOrders(due);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOrderSelect = (orderId) => {
    const found = unpaidOrders.find((o) => o._id === orderId);
    setForm((prev) => ({
      ...prev,
      order: orderId,
      amount: found ? String(found.remainingBalance) : '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await paymentService.create({
        ...form,
        amount: Number(form.amount),
      });
      setSuccess(res.message);
      setForm({
        order: '',
        amount: '',
        paymentType: 'Installment',
        paymentMethod: 'Cash',
        referenceNumber: '',
        notes: '',
      });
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
      const res = await paymentService.remove(id);
      setSuccess(res.message);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('payments.title')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('payments.subtitle')}</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title={t('payments.totalBilled')}
          value={`₹${(summary.totalBilled ?? 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          accent="indigo"
        />
        <StatCard
          title={t('payments.totalCollected')}
          value={`₹${(summary.totalCollected ?? 0).toLocaleString('en-IN')}`}
          icon={CreditCard}
          accent="green"
        />
        <StatCard
          title={t('payments.totalPending')}
          value={`₹${(summary.totalPendingBalance ?? 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          accent="amber"
        />
      </div>

      {/* Record Payment Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <h2 className="text-base font-semibold text-indigo-900">{t('payments.recordPayment')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={form.order}
            onChange={(e) => handleOrderSelect(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            required
          >
            <option value="">-- {t('payments.selectOrder')} --</option>
            {unpaidOrders.map((o) => (
              <option key={o._id} value={o._id}>
                {o.orderNumber} — {o.customer?.name} (Due: ₹{o.remainingBalance})
              </option>
            ))}
          </select>

          <input
            type="number"
            min="1"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            placeholder={`${t('payments.amount')} (₹)`}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            required
          />

          <select
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? t('common.saving') : t('payments.recordPayment')}
          </button>
        </div>
      </form>

      {/* Payment Ledger */}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">{t('common.date')}</th>
                  <th className="px-5 py-3">{t('orders.orderNumber')}</th>
                  <th className="px-5 py-3">{t('orders.customer')}</th>
                  <th className="px-5 py-3">{t('payments.paymentType')}</th>
                  <th className="px-5 py-3">{t('payments.method')}</th>
                  <th className="px-5 py-3">{t('payments.amount')}</th>
                  <th className="px-5 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                      {t('common.noData')}
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-slate-600">
                        {new Date(p.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-indigo-900">
                        {p.order?._id ? (
                          <Link to={`/admin/orders/${p.order._id}`} className="hover:underline">
                            {p.order.orderNumber}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-800">{p.customer?.name}</td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-medium text-slate-700">{p.paymentType}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{p.paymentMethod}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-emerald-700">₹{p.amount}</span>
                          {p.order?.paymentStatus && (
                            <PaymentStatusBadge status={p.order.paymentStatus} />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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

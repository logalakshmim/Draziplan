import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CreditCard, IndianRupee } from 'lucide-react';
import { paymentService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import { PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';

export default function PaymentDetailsPage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    paymentService
      .getAll()
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} />;

  const summary = data?.summary || {};
  const payments = data?.payments || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('nav.paymentDetails')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('customerPortal.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title={t('payments.totalBilled')}
          value={`₹${(summary.totalBilled ?? 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          accent="indigo"
        />
        <StatCard
          title={t('orders.paidAmount')}
          value={`₹${(summary.totalCollected ?? 0).toLocaleString('en-IN')}`}
          icon={CreditCard}
          accent="green"
        />
        <StatCard
          title={t('orders.remainingBalance')}
          value={`₹${(summary.totalPendingBalance ?? 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          accent="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">{t('common.date')}</th>
                <th className="px-5 py-3">{t('orders.orderNumber')}</th>
                <th className="px-5 py-3">{t('payments.paymentType')}</th>
                <th className="px-5 py-3">{t('payments.method')}</th>
                <th className="px-5 py-3">{t('payments.amount')}</th>
                <th className="px-5 py-3">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-5 py-3.5 text-slate-600">
                      {new Date(p.paymentDate).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-indigo-900">
                      {p.order?.orderNumber}
                    </td>
                    <td className="px-5 py-3.5">{p.paymentType}</td>
                    <td className="px-5 py-3.5">{p.paymentMethod}</td>
                    <td className="px-5 py-3.5 font-bold text-emerald-700">₹{p.amount}</td>
                    <td className="px-5 py-3.5">
                      {p.order?.paymentStatus && (
                        <PaymentStatusBadge status={p.order.paymentStatus} />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

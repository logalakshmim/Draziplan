import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, CheckCircle2, IndianRupee, ShoppingBag } from 'lucide-react';
import { dashboardService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import OrderStatusChart from '../../components/charts/OrderStatusChart.jsx';
import RevenueChart from '../../components/charts/RevenueChart.jsx';

export default function ReportsPage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardService
      .getAdmin()
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} />;

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('reports.title')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('reports.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('nav.orders')}
          value={stats.totalOrders ?? 0}
          icon={ShoppingBag}
          accent="indigo"
        />
        <StatCard
          title={t('dashboard.readyForPickup')}
          value={stats.completedOrders ?? 0}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title={t('payments.totalBilled')}
          value={`₹${(stats.totalBilled ?? 0).toLocaleString('en-IN')}`}
          icon={BarChart3}
          accent="blue"
        />
        <StatCard
          title={t('payments.totalCollected')}
          value={`₹${(stats.totalRevenue ?? 0).toLocaleString('en-IN')}`}
          subtitle={`${t('payments.totalPending')}: ₹${(stats.pendingBalance ?? 0).toLocaleString('en-IN')}`}
          icon={IndianRupee}
          accent="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <OrderStatusChart data={data?.statusCounts || []} />
        <RevenueChart data={data?.revenueChart || []} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            {t('reports.dressPerformance')}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">{t('measurements.dressType')}</th>
                <th className="px-5 py-3">{t('nav.orders')}</th>
                <th className="px-5 py-3">{t('orders.quantity')}</th>
                <th className="px-5 py-3">{t('orders.totalAmount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.dressBreakdown || []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                data.dressBreakdown.map((row) => (
                  <tr key={row.dressType}>
                    <td className="px-5 py-3.5 font-semibold text-indigo-900">
                      {t(`dressTypes.${row.dressType}`, row.dressType)}
                    </td>
                    <td className="px-5 py-3.5">{row.orders}</td>
                    <td className="px-5 py-3.5">{row.quantity}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      ₹{row.revenue.toLocaleString('en-IN')}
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

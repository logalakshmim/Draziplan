import { useTranslation } from 'react-i18next';

const BAR_COLORS = {
  'Order Received': 'bg-slate-500',
  Cutting: 'bg-blue-500',
  Stitching: 'bg-indigo-600',
  Finishing: 'bg-amber-500',
  Ready: 'bg-emerald-500',
  Collected: 'bg-emerald-700',
};

export default function OrderStatusChart({ data = [] }) {
  const { t } = useTranslation();
  const total = data.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <h3 className="text-base font-semibold text-slate-900 mb-4">
        {t('dashboard.orderStatusChart')}
      </h3>
      <div className="space-y-3.5">
        {data.map((item) => {
          const percent = Math.round((item.count / total) * 100);
          return (
            <div key={item.status}>
              <div className="flex items-center justify-between text-xs font-medium mb-1">
                <span className="text-slate-700">{t(`statuses.${item.status}`, item.status)}</span>
                <span className="text-slate-900 font-semibold">
                  {item.count} ({percent}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    BAR_COLORS[item.status] || 'bg-indigo-600'
                  }`}
                  style={{ width: `${item.count === 0 ? 0 : Math.max(6, percent)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

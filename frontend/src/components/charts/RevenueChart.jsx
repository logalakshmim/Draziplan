import { useTranslation } from 'react-i18next';

export default function RevenueChart({ data = [] }) {
  const { t } = useTranslation();
  const maxVal = Math.max(100, ...data.flatMap((d) => [d.billed || 0, d.collected || 0]));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-semibold text-slate-900">{t('dashboard.revenueChart')}</h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="w-2.5 h-2.5 rounded-xs bg-indigo-200 inline-block" />
            {t('dashboard.billed')}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
            {t('dashboard.collected')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
        {data.map((month) => {
          const billedH = Math.round(((month.billed || 0) / maxVal) * 100);
          const collectedH = Math.round(((month.collected || 0) / maxVal) * 100);
          return (
            <div key={month.key} className="flex flex-col items-center h-full justify-end">
              <div className="w-full flex items-end justify-center gap-1.5 h-32">
                <div
                  title={`${t('dashboard.billed')}: ₹${month.billed}`}
                  className="w-3.5 sm:w-5 bg-indigo-200 rounded-t-md transition-all duration-500"
                  style={{ height: `${month.billed > 0 ? Math.max(8, billedH) : 4}%` }}
                />
                <div
                  title={`${t('dashboard.collected')}: ₹${month.collected}`}
                  className="w-3.5 sm:w-5 bg-emerald-500 rounded-t-md transition-all duration-500"
                  style={{ height: `${month.collected > 0 ? Math.max(8, collectedH) : 4}%` }}
                />
              </div>
              <span className="mt-2 text-[11px] font-medium text-slate-500">{month.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

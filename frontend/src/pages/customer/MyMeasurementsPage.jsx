import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ruler } from 'lucide-react';
import { measurementService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';

export default function MyMeasurementsPage() {
  const { t } = useTranslation();
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    measurementService
      .getAll()
      .then((res) => setMeasurements(res.measurements || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('nav.myMeasurements')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('measurements.reuseHint')}</p>
      </div>

      {measurements.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          {t('common.noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {measurements.map((m) => (
            <div key={m._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-indigo-900 font-semibold">
                <Ruler className="w-5 h-5 text-blue-600" />
                <span>
                  {t(`dressTypes.${m.dressType}`)} — {m.label} ({m.unit})
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {t('customerPortal.savedOn')} {new Date(m.createdAt).toLocaleDateString()}
              </p>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                {Object.entries(m.values || {})
                  .filter(([, v]) => v !== null && v !== undefined)
                  .map(([k, v]) => (
                    <div key={k} className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                      <span className="text-slate-500 block">
                        {t(`measurements.fields.${k}`, k)}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {v} {m.unit}
                      </span>
                    </div>
                  ))}
              </div>

              {m.notes && <p className="text-xs text-slate-500">{m.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

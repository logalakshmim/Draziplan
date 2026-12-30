import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Save, Settings as SettingsIcon } from 'lucide-react';
import { settingsService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';

const DRESS_TYPES = ['Shirt', 'Pant', 'Blouse', 'Kurta', 'Salwar', 'Other'];
const WEEKDAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export default function SettingsPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    settingsService
      .get()
      .then((res) => setSettings(res.settings))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (dayVal) => {
    setSettings((prev) => {
      const exists = prev.workingDays.includes(dayVal);
      const updated = exists
        ? prev.workingDays.filter((d) => d !== dayVal)
        : [...prev.workingDays, dayVal].sort();
      return { ...prev, workingDays: updated.length ? updated : prev.workingDays };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await settingsService.update(settings);
      setSettings(res.settings);
      setSuccess(res.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!settings) return <ErrorAlert message={error || 'Unable to load settings'} />;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('settings.title')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('settings.subtitle')}</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-indigo-900">
            <SettingsIcon className="w-5 h-5" />
            <h2>{t('settings.shopInfo')}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t('settings.shopName')}
              </label>
              <input
                type="text"
                value={settings.shopName || ''}
                onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t('settings.shopPhone')}
              </label>
              <input
                type="text"
                value={settings.shopPhone || ''}
                onChange={(e) => setSettings({ ...settings, shopPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t('settings.shopAddress')}
              </label>
              <input
                type="text"
                value={settings.shopAddress || ''}
                onChange={(e) => setSettings({ ...settings, shopAddress: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-semibold text-slate-900">{t('settings.scheduleConfig')}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t('settings.dailyWorkingHours')}
              </label>
              <input
                type="number"
                min="1"
                max="18"
                value={settings.dailyWorkingHours}
                onChange={(e) =>
                  setSettings({ ...settings, dailyWorkingHours: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                {t('scheduling.workingDays')}
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const active = settings.workingDays?.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => toggleDay(day.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-indigo-900 text-white border-indigo-900'
                          : 'bg-slate-50 text-slate-600 border-slate-300'
                      }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800 mb-3">
              {t('settings.dressDurations')}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {DRESS_TYPES.map((dt) => (
                <div key={dt}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t(`dressTypes.${dt}`)} (hrs)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={settings.dressDurations?.[dt] ?? 2}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        dressDurations: {
                          ...settings.dressDurations,
                          [dt]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800 mb-3">
              {t('settings.defaultPrices')} (₹)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {DRESS_TYPES.map((dt) => (
                <div key={dt}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t(`dressTypes.${dt}`)}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={settings.defaultPrices?.[dt] ?? 500}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        defaultPrices: {
                          ...settings.defaultPrices,
                          [dt]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? t('common.saving') : t('settings.saveAndRecalculate')}
          </button>
        </div>
      </form>
    </div>
  );
}

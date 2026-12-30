import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, UserCheck } from 'lucide-react';
import { workerService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';

export default function WorkersPage() {
  const { t } = useTranslation();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    specialty: 'All',
    dailyWorkingHours: 8,
    experienceYears: 2,
  });

  const loadWorkers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await workerService.getAll();
      setWorkers(res.workers || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await workerService.create({
        ...form,
        dailyWorkingHours: Number(form.dailyWorkingHours),
        experienceYears: Number(form.experienceYears),
      });
      setSuccess(res.message);
      setForm({
        name: '',
        phone: '',
        email: '',
        password: '',
        specialty: 'All',
        dailyWorkingHours: 8,
        experienceYears: 2,
      });
      loadWorkers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (worker) => {
    try {
      const res = await workerService.update(worker._id, {
        isAvailable: !worker.isAvailable,
      });
      setSuccess(res.message);
      loadWorkers();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      const res = await workerService.remove(id);
      setSuccess(res.message);
      loadWorkers();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('workers.title')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('workers.subtitle')}</p>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      {/* Add Worker Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 font-semibold text-indigo-900">
          <UserCheck className="w-5 h-5" />
          <h2>{t('workers.addWorker')}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder={`${t('common.name')} *`}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            required
          />
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder={`${t('common.phone')} *`}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            required
          />
          <select
            value={form.specialty}
            onChange={(e) => setForm({ ...form, specialty: e.target.value })}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="All">{t('common.all')}</option>
            <option value="Shirt">{t('dressTypes.Shirt')}</option>
            <option value="Pant">{t('dressTypes.Pant')}</option>
            <option value="Blouse">{t('dressTypes.Blouse')}</option>
            <option value="Kurta">{t('dressTypes.Kurta')}</option>
            <option value="Salwar">{t('dressTypes.Salwar')}</option>
          </select>
          <input
            type="number"
            min="1"
            max="16"
            value={form.dailyWorkingHours}
            onChange={(e) => setForm({ ...form, dailyWorkingHours: e.target.value })}
            placeholder={t('workers.dailyHours')}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder={`${t('common.email')} * (${t('workers.createLogin')})`}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm sm:col-span-2"
            required
          />
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder={`${t('auth.password')} (min 8 chars)`}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            minLength={8}
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? t('common.saving') : t('workers.addWorker')}
          </button>
        </div>
      </form>

      {/* Workers List */}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((w) => (
            <div
              key={w._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{w.name}</h3>
                  <p className="text-xs text-slate-500">
                    {w.phone} • {w.specialty}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleAvailability(w)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    w.isAvailable
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {w.isAvailable ? t('workers.available') : t('workers.unavailable')}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-200">
                <div>
                  <span className="text-slate-500">{t('workers.dailyHours')}</span>
                  <p className="font-bold text-slate-900 mt-0.5">{w.dailyWorkingHours}h</p>
                </div>
                <div>
                  <span className="text-slate-500">{t('workers.activeTasks')}</span>
                  <p className="font-bold text-indigo-900 mt-0.5">{w.activeTasks ?? 0}</p>
                </div>
                <div>
                  <span className="text-slate-500">{t('workers.queuedHours')}</span>
                  <p className="font-bold text-blue-700 mt-0.5">{w.pendingHours ?? 0}h</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleDelete(w._id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('common.delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

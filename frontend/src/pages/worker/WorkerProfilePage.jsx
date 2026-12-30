import { useAuth } from '../../context/AuthContext.jsx';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function WorkerProfilePage() {
  const { user } = useAuth();
  const worker = user?.workerProfile;
  const profileFields = [
    ['Name', worker?.name || user?.name],
    ['Email', worker?.email || user?.email],
    ['Phone', worker?.phone || user?.phone],
    ['Specialty', worker?.specialty || 'All'],
    ['Daily working hours', worker?.dailyWorkingHours ? `${worker.dailyWorkingHours} hours` : '—'],
    [
      'Working days',
      worker?.workingDays?.length
        ? worker.workingDays.map((day) => WEEKDAYS[day]).join(', ')
        : '—',
    ],
  ];

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Your account and shop work schedule.</p>
      </div>
      <dl className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        {profileFields.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

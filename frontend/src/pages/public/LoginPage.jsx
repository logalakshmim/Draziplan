import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, LogIn, Scissors, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../services/api.js';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { getHomeRouteForRole } from '../../components/auth/ProtectedRoute.jsx';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address or phone number'),
  password: z.string().min(1, 'Password is required'),
});

const PORTALS = {
  admin: {
    title: 'DarziPlan Shop Admin',
    submit: 'bg-indigo-900 hover:bg-indigo-800',
    badge: 'bg-indigo-600',
    background: 'bg-[#f7f4ee]',
    eyebrow: 'SHOP MANAGEMENT',
    description: 'Manage bookings, measurements, workers and collections from your shop workspace.',
  },
  worker: {
    title: 'DarziPlan Worker Portal',
    submit: 'bg-emerald-800 hover:bg-emerald-700',
    badge: 'bg-emerald-700',
    background: 'bg-[#f0f7f4]',
    eyebrow: 'TAILOR WORKSPACE',
    description: 'See your assigned tailoring tasks, customer measurements and design instructions.',
  },
  customer: {
    title: 'DarziPlan Customer Portal',
    submit: 'bg-blue-700 hover:bg-blue-600',
    badge: 'bg-blue-600',
    background: 'bg-[#f1f5fb]',
    eyebrow: 'CUSTOMER BOOKING',
    description: 'Book tailoring from home, track your orders and reuse saved measurements.',
  },
};

export default function LoginPage({ role = 'customer' }) {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const portal = PORTALS[role];
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await login({ ...values, portalRole: role });
      navigate(getHomeRouteForRole(data.user.role), { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Login failed. Please check your credentials.'));
    }
  };

  return (
    <div className={`min-h-screen grid lg:grid-cols-[1.08fr_0.92fr] ${portal.background}`}>
      <section className="relative hidden lg:flex min-h-screen overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-sky-800">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-400/20 blur-2xl" />
        <div className="absolute bottom-12 right-12 h-56 w-56 rounded-full border border-white/10" />
        <div className="absolute bottom-24 right-24 h-32 w-32 rounded-full border border-white/10" />
        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16 text-white">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl ${portal.badge} flex items-center justify-center`}><Scissors className="w-6 h-6" /></div>
            <div><h1 className="text-xl font-bold">{t('app.name')}</h1><p className="text-xs text-indigo-200">{t('app.tagline')}</p></div>
          </div>
          <div className="max-w-xl">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.28em] text-blue-200">{portal.eyebrow}</p>
            <h2 className="text-5xl xl:text-6xl font-bold leading-[1.05]">{portal.title}</h2>
            <p className="mt-5 max-w-lg text-base text-indigo-100">{portal.description}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-indigo-100"><Store className="w-4 h-4" /> Pickup at the shop only</div>
        </div>
      </section>
      <main className="flex min-h-screen flex-col justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden"><div className={`w-9 h-9 rounded-xl ${portal.badge} flex items-center justify-center`}><Scissors className="w-5 h-5 text-white" /></div><span className="font-bold text-indigo-950">{t('app.name')}</span></div>
            <div className="ml-auto"><LanguageSwitcher /></div>
          </div>
          <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{portal.title}</h2>
              <p className="text-sm text-slate-500 mt-1">Sign in with your {role} account.</p>
            </div>

            <ErrorAlert message={serverError} onClose={() => setServerError('')} />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {role === 'customer' ? t('auth.emailOrPhone') : t('auth.email')}
                </label>
                <input
                  type={role === 'customer' ? 'text' : 'email'}
                  {...register('email')}
                  placeholder={role === 'customer' ? t('auth.emailOrPhone') : 'admin@darziplan.com'}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                  />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Show or hide password">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600"><input type="checkbox" className="rounded border-slate-300" /> Remember me</label>
                <button type="button" onClick={() => setServerError('Please contact the shop administrator to reset your password.')} className="font-semibold text-indigo-700">Forgot password?</button>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl ${portal.submit} disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition-colors cursor-pointer`}
              >
                <LogIn className="w-4 h-4" />
                {isSubmitting ? t('auth.signingIn') : t('auth.signIn')}
              </button>
            </form>

            <div className="flex items-center gap-2 text-xs text-slate-500 bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2">
              <Store className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t('app.pickupOnlyNotice')}</span>
            </div>

            {role === 'customer' && (
              <p className="text-center text-sm text-slate-600">
                {t('auth.noAccount')}{' '}
                <Link to="/register" className="font-semibold text-blue-600 hover:underline">
                  {t('auth.signUp')}
                </Link>
              </p>
            )}
            <div className="flex justify-center gap-3 text-xs text-slate-500">
              {role !== 'admin' && <Link className="hover:text-indigo-700" to="/admin/login">Admin</Link>}
              {role !== 'worker' && <Link className="hover:text-indigo-700" to="/worker/login">Worker</Link>}
              {role !== 'customer' && <Link className="hover:text-indigo-700" to="/customer/login">Customer</Link>}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

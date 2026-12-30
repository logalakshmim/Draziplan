import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Scissors, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../services/api.js';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { getHomeRouteForRole } from '../../components/auth/ProtectedRoute.jsx';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(7, 'Please enter a valid phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  address: z.string().optional(),
});

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      address: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await registerUser({
        ...values,
        languagePreference: i18n.language === 'ta' ? 'ta' : 'en',
      });
      navigate(getHomeRouteForRole(data.user.role), { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="flex justify-end mb-4">
          <LanguageSwitcher />
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-indigo-950 text-white px-6 py-5 text-center">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-2.5">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold">{t('app.name')}</h1>
            <p className="text-xs text-indigo-200 mt-0.5">{t('app.tagline')}</p>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{t('auth.registerTitle')}</h2>
              <p className="text-sm text-slate-500 mt-1">{t('auth.registerSubtitle')}</p>
            </div>

            <ErrorAlert message={serverError} onClose={() => setServerError('')} />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('auth.name')}
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('auth.email')}
                  </label>
                  <input
                    type="email"
                    {...register('email')}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('auth.phone')}
                  </label>
                  <input
                    type="tel"
                    {...register('phone')}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('auth.password')}
                </label>
                <input
                  type="password"
                  {...register('password')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <textarea
                  {...register('address')}
                  rows="2"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {isSubmitting ? t('auth.creatingAccount') : t('auth.signUp')}
              </button>
            </form>

            <p className="text-center text-sm text-slate-600">
              {t('auth.hasAccount')}{' '}
              <Link to="/customer/login" className="font-semibold text-blue-600 hover:underline">
                {t('auth.signIn')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import LanguageSwitcher from '../common/LanguageSwitcher.jsx';
import { getLoginRouteForRole } from '../auth/ProtectedRoute.jsx';

export default function Navbar({ onMenuClick }) {
  const { user, logout, switchLanguage } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(getLoginRouteForRole(user?.role));
  };

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">
            {t(`roles.${user?.role}`, user?.role)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <LanguageSwitcher onChangeLanguage={switchLanguage} />

        <div className="hidden sm:block text-right">
          <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-sm font-medium transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">{t('nav.logout')}</span>
        </button>
      </div>
    </header>
  );
}

import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  CalendarClock,
  ClipboardList,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  PlusCircle,
  Ruler,
  Scissors,
  Settings,
  ShoppingBag,
  Store,
  UserCheck,
  UserCircle,
  UserPlus,
  Users,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const { t } = useTranslation();

  const adminNav = [
    { to: '/admin/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/admin/customers', label: t('nav.customers'), icon: Users },
    { to: '/admin/customers/new', label: t('nav.addCustomer'), icon: UserPlus },
    { to: '/admin/measurements', label: t('nav.measurements'), icon: Ruler },
    { to: '/admin/orders', label: t('nav.orders'), icon: ShoppingBag },
    { to: '/admin/booking-requests', label: 'Online Booking Requests', icon: ClipboardCheck },
    { to: '/admin/orders/new', label: t('nav.createOrder'), icon: PlusCircle },
    { to: '/admin/walk-in', label: 'Create Walk-in Order', icon: Store },
    { to: '/admin/workers', label: t('nav.workers'), icon: UserCheck },
    { to: '/admin/worker-records', label: 'Worker Performance', icon: BarChart3 },
    { to: '/admin/payments', label: t('nav.payments'), icon: CreditCard },
    { to: '/admin/scheduling', label: t('nav.scheduling'), icon: CalendarClock },
    { to: '/admin/reports', label: t('nav.reports'), icon: BarChart3 },
    { to: '/admin/settings', label: t('nav.settings'), icon: Settings },
  ];

  const workerNav = [
    { to: '/worker/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/worker/tasks', label: t('nav.assignedTasks'), icon: ClipboardList },
    { to: '/worker/schedule', label: t('nav.mySchedule'), icon: CalendarClock },
    { to: '/worker/completed', label: t('nav.completedTasks'), icon: CheckCircle2 },
    { to: '/worker/profile', label: t('nav.profile'), icon: UserCircle },
  ];

  const customerNav = [
    { to: '/customer/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/customer/book', label: 'Book Online', icon: PlusCircle },
    { to: '/customer/orders', label: t('nav.myOrders'), icon: ShoppingBag },
    { to: '/customer/orders', label: t('nav.orderTracking'), icon: ClipboardList },
    { to: '/customer/measurements', label: t('nav.myMeasurements'), icon: Ruler },
    { to: '/customer/payments', label: t('nav.paymentDetails'), icon: CreditCard },
    { to: '/customer/profile', label: t('nav.profile'), icon: UserCircle },
  ];

  const links =
    user?.role === 'admin' ? adminNav : user?.role === 'worker' ? workerNav : customerNav;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-indigo-950 text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-indigo-900/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">{t('app.name')}</h1>
              <p className="text-[11px] text-indigo-300 leading-tight">{t('app.tagline')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-indigo-300 hover:text-white p-1"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-indigo-200 hover:bg-indigo-900/70 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-xl bg-indigo-900/60 border border-indigo-800/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <Store className="w-4 h-4 shrink-0" />
            <span>{t('common.pickupOnly')}</span>
          </div>
          <p className="mt-1 text-[11px] text-indigo-200 leading-relaxed">
            {t('common.noHomeDelivery')}
          </p>
        </div>
      </aside>
    </>
  );
}

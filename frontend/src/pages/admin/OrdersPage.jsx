import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Eye,
  MessageCircle,
  PlusCircle,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { orderService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';
import WhatsAppModal from '../../components/common/WhatsAppModal.jsx';

const ORDER_STATUSES = [
  'Order Received',
  'Cutting',
  'Stitching',
  'Finishing',
  'Ready',
  'Collected',
];

export default function OrdersPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [whatsappData, setWhatsappData] = useState(null);

  const fetchOrders = async (statusVal = statusFilter, searchVal = search) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusVal) params.status = statusVal;
      if (searchVal) params.search = searchVal;
      const res = await orderService.getAll(params);
      setOrders(res.orders || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const handleMarkReady = async (orderId) => {
    setError('');
    setSuccess('');
    try {
      const res = await orderService.updateStatus(orderId, 'Ready', 'Marked ready for shop pickup');
      setSuccess(res.message);
      if (res.whatsappNotification) {
        setWhatsappData(res.whatsappNotification);
      }
      fetchOrders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleMarkCollected = async (orderId) => {
    setError('');
    setSuccess('');
    try {
      const res = await orderService.updateStatus(orderId, 'Collected', 'Collected by customer at shop');
      setSuccess(res.message);
      fetchOrders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleOpenWhatsApp = async (orderId) => {
    try {
      const res = await orderService.getWhatsApp(orderId);
      setWhatsappData(res.whatsappNotification);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (orderId) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      const res = await orderService.remove(orderId);
      setSuccess(res.message);
      fetchOrders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('orders.title')}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t('orders.subtitle')}</p>
        </div>
        <Link
          to="/admin/orders/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-sm font-semibold shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          {t('nav.createOrder')}
        </Link>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />

      <div className="flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrders(statusFilter, search);
          }}
          className="flex gap-2 flex-1"
        >
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            {t('common.search')}
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="">{t('common.all')} {t('common.status')}</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {t(`statuses.${st}`)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">{t('orders.orderNumber')}</th>
                  <th className="px-4 py-3">{t('orders.customer')}</th>
                  <th className="px-4 py-3">{t('measurements.dressType')}</th>
                  <th className="px-4 py-3">{t('orders.worker')}</th>
                  <th className="px-4 py-3">{t('orders.expectedCompletion')}</th>
                  <th className="px-4 py-3">{t('common.status')}</th>
                  <th className="px-4 py-3">{t('orders.remainingBalance')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                      {t('common.noData')}
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-indigo-900">
                        <Link to={`/admin/orders/${order._id}`} className="hover:underline">
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{order.customer?.name}</p>
                        <p className="text-xs text-slate-500">{order.customer?.phone}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {order.quantity}x {t(`dressTypes.${order.dressType}`)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {order.worker?.name || t('orders.unassigned')}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {new Date(order.expectedCompletionDate).toLocaleDateString()}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {order.estimatedHours} {t('common.hours')}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">₹{order.remainingBalance}</p>
                          <PaymentStatusBadge status={order.paymentStatus} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {!['Ready', 'Collected'].includes(order.status) && (
                            <button
                              type="button"
                              onClick={() => handleMarkReady(order._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('orders.markReady')}
                            </button>
                          )}
                          {order.status === 'Ready' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenWhatsApp(order._id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold border border-emerald-200"
                                title={t('orders.whatsappNotify')}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMarkCollected(order._id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-900 text-white hover:bg-indigo-800 text-xs font-semibold"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                {t('orders.markCollected')}
                              </button>
                            </>
                          )}
                          <Link
                            to={`/admin/orders/${order._id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(order._id)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <WhatsAppModal notification={whatsappData} onClose={() => setWhatsappData(null)} />
    </div>
  );
}

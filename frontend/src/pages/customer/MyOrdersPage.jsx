import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, Store } from 'lucide-react';
import { orderService } from '../../services/shopServices.js';
import { getErrorMessage, getReferenceImageUrl } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadge.jsx';

const ORDER_STEPS = ['Order Received', 'Cutting', 'Stitching', 'Finishing', 'Ready', 'Collected'];

export default function MyOrdersPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    orderService
      .getAll()
      .then((res) => setOrders(res.orders || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('nav.myOrders')}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t('customerPortal.subtitle')}</p>
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-medium text-amber-900">
        <Store className="w-4 h-4 text-amber-600 shrink-0" />
        <span>{t('customerPortal.pickupReminder')}</span>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          {t('common.noData')}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const currentIdx = ORDER_STEPS.indexOf(order.status);
            return (
              <div
                key={order._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-lg font-bold text-indigo-900">{order.orderNumber}</span>
                    {order.bookingStatus === 'Pending Admin Approval'
                      ? <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{order.bookingStatus}</span>
                      : order.bookingStatus === 'Rejected'
                      ? <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Booking Rejected</span>
                      : <OrderStatusBadge status={order.status} />}
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-950">
                    <CalendarClock className="w-4 h-4 text-blue-600" />
                    {t('orders.expectedCompletion')}:{' '}
                    {order.bookingStatus === 'Pending Admin Approval'
                      ? 'Pending admin approval'
                      : new Date(order.expectedCompletionDate).toLocaleDateString()}
                  </div>
                </div>
                <p className="text-xs text-slate-500">Booking source: {order.bookingSource}</p>

                {/* Visual Step Tracker */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ORDER_STEPS.map((st, idx) => (
                    <div
                      key={st}
                      className={`text-center py-2 px-1.5 rounded-lg text-[11px] font-semibold border ${
                        idx <= currentIdx
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      {t(`statuses.${st}`)}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div>
                    <span className="text-slate-500">{t('measurements.dressType')}</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {order.dressItems?.length
                        ? order.dressItems.map((item) => `${item.quantity}x ${t(`dressTypes.${item.dressType}`)}`).join(', ')
                        : `${order.quantity}x ${t(`dressTypes.${order.dressType}`)}`}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">{t('orders.totalAmount')}</span>
                    <p className="font-semibold text-slate-900 mt-0.5">₹{order.totalAmount}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">{t('orders.paidAmount')}</span>
                    <p className="font-semibold text-emerald-700 mt-0.5">₹{order.paidAmount}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">{t('orders.remainingBalance')}</span>
                    <p className="font-bold text-indigo-900 mt-0.5">₹{order.remainingBalance}</p>
                  </div>
                </div>

                {order.designDescription && (
                  <p className="text-sm text-slate-700"><strong>{t('orders.designInstructions')}:</strong> {order.designDescription}</p>
                )}
                {order.specialInstructions && (
                  <p className="whitespace-pre-line text-sm text-slate-600"><strong>{t('orders.additionalNotes')}:</strong> {order.specialInstructions}</p>
                )}

                {order.dressItems?.length > 0 && (
                  <div className="space-y-3">
                    {order.dressItems.map((item, index) => {
                      const values = item.measurement?.values || item.measurements || {};
                      const entries = Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== '');
                      return (
                        <div key={item._id || index} className="rounded-xl border border-slate-200 p-3">
                          <p className="text-xs font-semibold text-indigo-900">{item.quantity} × {t(`dressTypes.${item.dressType}`)}</p>
                          {entries.length > 0 && (
                            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                              {entries.map(([field, value]) => (
                                <p key={field} className="rounded-lg bg-slate-50 px-2.5 py-2 text-xs">
                                  <span className="text-slate-500">{t(`measurements.fields.${field}`, field)}: </span>
                                  <strong>{value}</strong>
                                </p>
                              ))}
                            </div>
                          )}
                          {item.designDescription && <p className="mt-2 text-xs text-slate-600"><strong>Item design:</strong> {item.designDescription}</p>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {order.referenceImages?.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {order.referenceImages.map((image, index) => (
                      <a key={index} href={getReferenceImageUrl(image.url)} target="_blank" rel="noreferrer">
                        <img src={getReferenceImageUrl(image.url)} alt={`Design reference ${index + 1}`} className="h-20 w-20 rounded-lg border border-slate-200 object-cover" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <p><span className="text-slate-500">{t('orders.advanceAmount')}:</span> ₹{order.advanceAmount ?? 0}</p>
                    <p><span className="text-slate-500">{t('orders.additionalPayments')}:</span> ₹{order.additionalPayments ?? 0}</p>
                    <p><span className="text-slate-500">{t('orders.totalPaid')}:</span> ₹{order.paidAmount}</p>
                    <p><span className="text-slate-500">{t('orders.remainingBalance')}:</span> ₹{order.remainingBalance}</p>
                  </div>
                  {order.paymentHistory?.length > 0 && (
                    <div className="mt-3 space-y-1 border-t border-slate-100 pt-2">
                      {order.paymentHistory.map((payment) => (
                        <p key={payment._id} className="text-xs text-slate-600">
                          {new Date(payment.paymentDate).toLocaleDateString()} · {payment.paymentType} · {payment.paymentMethod} · ₹{payment.amount}
                        </p>
                      ))}
                    </div>
                  )}
                  <Link to="/customer/payments" className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:underline">
                    {t('orders.viewAllPaymentHistory')}
                  </Link>
                </div>

                {order.schedulingExplanation && (
                  <p className="text-xs text-slate-600">
                    <strong>{t('orders.predictionReason')}:</strong> {order.schedulingExplanation}
                  </p>
                )}
                {order.rejectionReason && <p className="text-xs text-red-700">Reason: {order.rejectionReason}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

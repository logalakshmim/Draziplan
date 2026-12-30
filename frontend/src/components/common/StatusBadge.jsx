import { useTranslation } from 'react-i18next';

const ORDER_STATUS_STYLES = {
  'Order Received': 'bg-slate-100 text-slate-700 border-slate-200',
  Cutting: 'bg-blue-50 text-blue-700 border-blue-200',
  Stitching: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Finishing: 'bg-amber-50 text-amber-700 border-amber-200',
  Ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Collected: 'bg-emerald-100 text-emerald-800 border-emerald-300',
};

const PAYMENT_STATUS_STYLES = {
  Unpaid: 'bg-red-50 text-red-700 border-red-200',
  Partial: 'bg-amber-50 text-amber-700 border-amber-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function OrderStatusBadge({ status }) {
  const { t } = useTranslation();
  const style = ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES['Order Received'];
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${style}`}>
      {t(`statuses.${status}`, status)}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const { t } = useTranslation();
  const style = PAYMENT_STATUS_STYLES[status] || PAYMENT_STATUS_STYLES.Unpaid;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${style}`}>
      {t(`paymentStatuses.${status}`, status)}
    </span>
  );
}

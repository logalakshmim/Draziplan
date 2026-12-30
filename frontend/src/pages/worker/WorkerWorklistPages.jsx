import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { orderService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';
import { OrderStatusBadge } from '../../components/common/StatusBadge.jsx';

function useWorkerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    orderService
      .getAll()
      .then((response) => setOrders(response.orders || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return { orders, loading, error };
}

function WorkerOrderList({ title, emptyMessage, orders, icon: Icon }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-indigo-100 p-2.5 text-indigo-900"><Icon className="h-5 w-5" /></div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{orders.length} assigned task(s)</p>
        </div>
      </div>
      {orders.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">{emptyMessage}</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order._id}
              to={`/worker/tasks/${order._id}`}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-indigo-900">{order.orderNumber}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {order.customer?.name} · {order.dressItems?.length
                    ? order.dressItems.map((item) => `${item.quantity}x ${item.dressType}`).join(', ')
                    : `${order.quantity}x ${order.dressType}`}
                </p>
              </div>
              <div className="text-sm text-slate-600 sm:text-right">
                <p>Expected: {new Date(order.expectedCompletionDate).toLocaleDateString()}</p>
                <p>{order.estimatedHours} work hours</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function WorkerSchedulePage() {
  const { orders, loading, error } = useWorkerOrders();
  if (loading) return <LoadingSpinner />;
  const scheduledOrders = orders
    .filter((order) => !['Ready', 'Collected'].includes(order.status))
    .sort((a, b) => new Date(a.expectedCompletionDate) - new Date(b.expectedCompletionDate));

  return (
    <div className="space-y-4">
      <ErrorAlert message={error} />
      <WorkerOrderList
        title="My Schedule"
        emptyMessage="No pending tasks are assigned to you."
        orders={scheduledOrders}
        icon={CalendarClock}
      />
    </div>
  );
}

export function CompletedTasksPage() {
  const { orders, loading, error } = useWorkerOrders();
  if (loading) return <LoadingSpinner />;
  const completedOrders = orders
    .filter((order) => ['Ready', 'Collected'].includes(order.status))
    .sort((a, b) => new Date(b.readyAt || b.updatedAt) - new Date(a.readyAt || a.updatedAt));

  return (
    <div className="space-y-4">
      <ErrorAlert message={error} />
      <WorkerOrderList
        title="Completed Tasks"
        emptyMessage="No completed tasks yet."
        orders={completedOrders}
        icon={CheckCircle2}
      />
    </div>
  );
}

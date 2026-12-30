import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { workerService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert } from '../../components/common/Alerts.jsx';

export default function WorkerRecordsPage() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [filters, setFilters] = useState({
    workerId: searchParams.get('workerId') || '',
    customer: '',
    status: '',
    from: '',
    to: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    workerService.getAll()
      .then((data) => setWorkers(data.workers || []))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value)
    );
    setLoading(true);
    workerService.getRecords(params)
      .then((data) => setRecords(data.records || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [filters]);

  if (loading) return <LoadingSpinner />;
  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-slate-900">Worker-wise Work Records</h1><p className="text-sm text-slate-500">Assigned work, progress, customer details and order financial summaries.</p></div>
      </div>
      <ErrorAlert message={error} onClose={() => setError('')} />
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <select value={filters.workerId} onChange={(event) => updateFilter('workerId', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
          <option value="">All workers</option>
          {workers.map((worker) => <option key={worker._id} value={worker._id}>{worker.name}</option>)}
        </select>
        <input type="search" value={filters.customer} onChange={(event) => updateFilter('customer', event.target.value)} placeholder="Customer name or phone" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
        <select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
          <option value="">All statuses</option>
          {['Order Received', 'Cutting', 'Stitching', 'Finishing', 'Ready', 'Collected'].map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <input aria-label="Orders from date" type="date" value={filters.from} onChange={(event) => updateFilter('from', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
        <input aria-label="Orders to date" type="date" value={filters.to} onChange={(event) => updateFilter('to', event.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
      </div>
      <div className="grid gap-4">
        {records.map((record) => (
          <div key={record.worker._id} className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex flex-wrap justify-between gap-3">
              <div><h2 className="font-bold text-slate-900">{record.worker.name}</h2><p className="text-xs text-slate-500">{record.worker.specialty}</p></div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {[['Assigned', record.totalAssignedOrders], ['Completed', record.completedOrders], ['Pending', record.pendingOrders], ['Active', record.currentActiveTasks], ['Hours', record.totalWorkHours]].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-50 px-3 py-2 text-center"><p className="font-bold text-slate-900">{value}</p><p className="text-slate-500">{label}</p></div>
                ))}
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-500 border-b"><tr><th className="py-2">Order</th><th>Customer</th><th>Phone</th><th>Dress</th><th>Quantity</th><th>Status</th><th>Total</th><th>Advance</th><th>Additional</th><th>Total paid</th><th>Balance</th></tr></thead>
                <tbody>{record.orders.map((order) => <tr key={order._id} className="border-b border-slate-100"><td className="py-2 font-semibold">{order.orderNumber}</td><td>{order.customer?.name}</td><td>{order.customer?.phone}</td><td>{order.dressItems?.length ? order.dressItems.map((item) => item.dressType).join(', ') : order.dressType}</td><td>{order.quantity}</td><td>{order.status}</td><td>₹{order.totalAmount}</td><td>₹{order.advanceAmount}</td><td>₹{order.additionalPayments}</td><td>₹{order.totalPaid}</td><td>₹{order.remainingBalance}</td></tr>)}</tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">Payment totals are customer order payments, not worker earnings.</p>
          </div>
        ))}
        {records.length === 0 && <p className="text-sm text-slate-500">No worker order records match these filters.</p>}
      </div>
    </div>
  );
}

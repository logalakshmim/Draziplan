import { useEffect, useState } from 'react';
import { CheckCircle2, Image, XCircle } from 'lucide-react';
import { orderService, schedulingService, workerService } from '../../services/shopServices.js';
import { getErrorMessage, getReferenceImageUrl } from '../../services/api.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';

const EMPTY_FORM = {
  worker: '',
  totalAmount: '',
  advancePayment: '0',
  paymentMethod: 'Cash',
  expectedCompletionDate: '',
};

function toDateInput(value) {
  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

export default function OnlineBookingRequestsPage() {
  const [orders, setOrders] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [expandedId, setExpandedId] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [dateEdited, setDateEdited] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [orderData, workerData] = await Promise.all([
        orderService.getAll({}),
        workerService.getAll(),
      ]);
      setOrders((orderData.orders || []).filter((order) => order.bookingSource === 'Online'));
      setWorkers(workerData.workers || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selected || !form.worker) {
      setPreview(null);
      return undefined;
    }

    let active = true;
    setPreviewing(true);
    schedulingService.preview({
      dressItems: selected.dressItems,
      workerId: form.worker,
      orderDate: new Date().toISOString(),
    })
      .then((result) => {
        if (!active) return;
        setPreview(result.prediction);
        if (!dateEdited) {
          setForm((current) => ({
            ...current,
            expectedCompletionDate: toDateInput(result.prediction.expectedCompletionDate),
          }));
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setPreviewing(false);
      });

    return () => { active = false; };
  }, [selected, form.worker, dateEdited]);

  const handleAccept = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const result = await orderService.acceptBooking(selected._id, form);
      setSuccess(result.message);
      setSelected(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const reject = async (order) => {
    const reason = window.prompt('Reason for rejection (optional)') || '';
    try {
      const result = await orderService.rejectBooking(order._id, reason);
      setSuccess(result.message);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Online Booking Requests</h1>
        <p className="text-sm text-slate-500">Review customer bookings and convert accepted requests into active orders.</p>
      </div>
      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />
      {loading ? <LoadingSpinner /> : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-bold text-indigo-900">{order.orderNumber}</p>
                  <p className="text-sm text-slate-700">{order.customer?.name} • {order.customer?.phone}</p>
                  <p className="text-xs text-slate-500">{order.dressItems?.map((item) => `${item.quantity}x ${item.dressType}`).join(', ')}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Booked {new Date(order.orderDate).toLocaleDateString()} · Quantity {order.quantity}
                  </p>
                </div>
                <span className="h-fit rounded-full px-3 py-1 text-xs font-semibold bg-amber-50 text-amber-800">{order.bookingStatus}</span>
              </div>
              <button type="button" onClick={() => setExpandedId(expandedId === order._id ? '' : order._id)}
                className="mt-3 text-xs font-semibold text-indigo-700 hover:underline">
                {expandedId === order._id ? 'Hide booking details' : 'Review full booking'}
              </button>
              {expandedId === order._id && (
                <div className="mt-4 space-y-4 rounded-xl bg-slate-50 p-4">
                  <div className="grid gap-3 sm:grid-cols-2 text-sm">
                    <p><strong>Customer:</strong> {order.customer?.name}</p>
                    <p><strong>Phone:</strong> {order.customer?.phone}</p>
                    <p><strong>Email:</strong> {order.customer?.email || '—'}</p>
                    <p><strong>Address:</strong> {order.customer?.address || '—'}</p>
                    <p><strong>Booking ID:</strong> {order.orderNumber}</p>
                    <p><strong>Booking status:</strong> {order.bookingStatus}</p>
                  </div>
                  {(order.dressItems || []).map((item, index) => (
                    <div key={item._id || index} className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="font-semibold">{item.quantity} × {item.dressType}</p>
                      <p className="mt-2 text-xs font-semibold text-slate-600">Measurements</p>
                      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {Object.entries(item.measurements || {}).filter(([, value]) => value !== '').map(([field, value]) => (
                          <p key={field} className="text-xs text-slate-600">{field}: {value}</p>
                        ))}
                      </div>
                      {item.designDescription && <p className="mt-2 text-sm"><strong>Design:</strong> {item.designDescription}</p>}
                    </div>
                  ))}
                  {Object.keys(order.measurements || {}).length > 0 && (
                    <p className="text-sm"><strong>Measurements:</strong> {Object.entries(order.measurements).map(([field, value]) => `${field}: ${value}`).join(' · ')}</p>
                  )}
                  {order.designDescription && <p className="text-sm"><strong>Design instructions:</strong> {order.designDescription}</p>}
                  {order.specialInstructions && <p className="text-sm"><strong>Special notes:</strong> {order.specialInstructions}</p>}
                  {order.referenceImages?.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {order.referenceImages.map((image, index) => (
                        <a key={index} href={getReferenceImageUrl(image.url)} target="_blank" rel="noreferrer">
                          <img src={getReferenceImageUrl(image.url)} alt={`Reference ${index + 1}`} className="h-24 w-24 rounded-lg border object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {order.referenceImages?.length > 0 && (
                <div className="mt-3 flex gap-2 flex-wrap">
                  {order.referenceImages.map((image, index) => (
                    <a key={index} href={getReferenceImageUrl(image.url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs text-slate-600">
                      <Image className="w-3.5 h-3.5" /> Image {index + 1}
                    </a>
                  ))}
                </div>
              )}
              {order.bookingStatus === 'Pending Admin Approval' && (
                <div className="mt-4 flex gap-2">
                  <button type="button" onClick={() => {
                    setForm(EMPTY_FORM);
                    setDateEdited(false);
                    setSelected(order);
                  }} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">
                    <CheckCircle2 className="w-4 h-4" /> Accept
                  </button>
                  <button type="button" onClick={() => reject(order)} className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
          {orders.length === 0 && <p className="text-sm text-slate-500">No online booking requests.</p>}
        </div>
      )}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleAccept} className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold">Accept {selected.orderNumber}</h2>
            <select required value={form.worker} onChange={(event) => setForm({ ...form, worker: event.target.value })} className="w-full rounded-xl border px-3 py-2.5 text-sm">
              <option value="">Select worker</option>
              {workers.map((worker) => <option key={worker._id} value={worker._id}>{worker.name}</option>)}
            </select>
            <div className="grid sm:grid-cols-2 gap-3">
              <input required type="number" min="0" placeholder="Total amount" value={form.totalAmount} onChange={(event) => setForm({ ...form, totalAmount: event.target.value })} className="rounded-xl border px-3 py-2.5 text-sm" />
              <input type="number" min="0" placeholder="Advance amount" value={form.advancePayment} onChange={(event) => setForm({ ...form, advancePayment: event.target.value })} className="rounded-xl border px-3 py-2.5 text-sm" />
              <select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} className="rounded-xl border px-3 py-2.5 text-sm">
                <option>Cash</option><option>UPI</option><option>Card</option><option>Bank Transfer</option>
              </select>
              <input required type="date" value={form.expectedCompletionDate} onChange={(event) => {
                setDateEdited(true);
                setForm({ ...form, expectedCompletionDate: event.target.value });
              }} className="rounded-xl border px-3 py-2.5 text-sm" />
            </div>
            {preview && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-950">
                <p><strong>Smart Scheduling prediction:</strong> {new Date(preview.expectedCompletionDate).toLocaleDateString()}</p>
                <p className="mt-1">{preview.schedulingExplanation}</p>
                {dateEdited && <p className="mt-1 font-semibold">The date above has been manually adjusted for this booking.</p>}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
              <button type="submit" disabled={previewing || !form.expectedCompletionDate} className="rounded-lg bg-indigo-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{previewing ? 'Calculating…' : 'Accept & Assign'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

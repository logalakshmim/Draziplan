import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { measurementService, orderService } from '../../services/shopServices.js';
import { getErrorMessage } from '../../services/api.js';
import { ErrorAlert, SuccessAlert } from '../../components/common/Alerts.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';

const MEASUREMENTS = {
  Shirt: ['chest', 'shoulder', 'sleeveLength', 'shirtLength', 'waist', 'neck'],
  Pant: ['waist', 'hip', 'length', 'thigh', 'bottom'],
  Blouse: ['bust', 'waist', 'shoulder', 'sleeveLength', 'blouseLength', 'neckDesign'],
  Chudithar: ['chest', 'shoulder', 'sleeve', 'topLength', 'waist', 'hip', 'pantLength'],
  Kurti: ['bust', 'shoulder', 'sleeveLength', 'kurtiLength', 'neckDesign'],
  Other: ['length', 'chest', 'waist', 'hip', 'shoulder'],
};

const newItem = () => ({
  dressType: 'Shirt',
  quantity: 1,
  measurements: {},
  measurementId: '',
  designDescription: '',
});

export default function OnlineBookingPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([newItem()]);
  const [savedMeasurements, setSavedMeasurements] = useState([]);
  const [measurementsLoading, setMeasurementsLoading] = useState(true);
  const [designDescription, setDesignDescription] = useState('');
  const [sleeveDesign, setSleeveDesign] = useState('');
  const [neckDesign, setNeckDesign] = useState('');
  const [stitchingInstructions, setStitchingInstructions] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savingItem, setSavingItem] = useState(-1);

  useEffect(() => {
    measurementService.getAll()
      .then((result) => setSavedMeasurements(result.measurements || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setMeasurementsLoading(false));
  }, []);

  useEffect(() => {
    const objectUrls = files.map((file) => URL.createObjectURL(file));
    setPreviews(objectUrls);
    return () => objectUrls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const updateItem = (index, patch) =>
    setItems((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));

  const chooseSavedMeasurement = (index, measurementId) => {
    const measurement = savedMeasurements.find((item) => item._id === measurementId);
    updateItem(index, {
      measurementId,
      measurements: measurement ? { ...measurement.values } : {},
    });
  };

  const saveMeasurements = async (index) => {
    const item = items[index];
    const values = Object.fromEntries(
      Object.entries(item.measurements).filter(([, value]) => value !== '' && value !== undefined)
    );
    if (Object.keys(values).length === 0) {
      setError('Enter at least one measurement before saving.');
      return;
    }

    setSavingItem(index);
    setError('');
    try {
      const result = await measurementService.saveMine({
        dressType: item.dressType,
        label: `${item.dressType} Fit`,
        unit: 'inches',
        values,
      });
      setSavedMeasurements((current) => [result.measurement, ...current]);
      updateItem(index, { measurementId: result.measurement._id });
      setSuccess('Measurements saved to your account.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingItem(-1);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const form = new FormData();
      form.append('dressItems', JSON.stringify(items));
      form.append('measurements', JSON.stringify(
        Object.assign({}, ...items.map((item) => item.measurements))
      ));
      form.append('designDescription', designDescription);
      form.append('specialInstructions', [
        sleeveDesign && `Sleeve design: ${sleeveDesign}`,
        neckDesign && `Neck design: ${neckDesign}`,
        stitchingInstructions && `Stitching instructions: ${stitchingInstructions}`,
        additionalNotes && `Additional notes: ${additionalNotes}`,
      ].filter(Boolean).join('\n'));
      form.append('quantity', String(items.reduce((sum, item) => sum + Number(item.quantity || 1), 0)));
      files.forEach((file) => form.append('referenceImages', file));
      const result = await orderService.createOnlineBooking(form);
      setSuccess(`Booking submitted. Reference: ${result.bookingReference}`);
      setTimeout(() => navigate('/customer/orders'), 1200);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Online Dress Booking</h1>
        <p className="text-sm text-slate-500">Submit your tailoring request for admin approval.</p>
      </div>
      <ErrorAlert message={error} onClose={() => setError('')} />
      <SuccessAlert message={success} onClose={() => setSuccess('')} />
      <form onSubmit={handleSubmit} className="space-y-5">
        {items.map((item, index) => {
          const suitableMeasurements = savedMeasurements.filter(
            (measurement) => measurement.dressType === item.dressType
          );
          return (
            <div key={index} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap justify-between gap-3">
                <select
                  value={item.dressType}
                  onChange={(event) => updateItem(index, {
                    dressType: event.target.value,
                    measurements: {},
                    measurementId: '',
                  })}
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  {Object.keys(MEASUREMENTS).map((dress) => <option key={dress}>{dress}</option>)}
                </select>
                {items.length > 1 && (
                  <button type="button" onClick={() => setItems((current) => current.filter((_, i) => i !== index))} className="text-red-600 p-2" aria-label="Remove dress item">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  Quantity
                  <input type="number" min="1" value={item.quantity} onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })}
                    className="mt-1 block w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Reuse saved measurements
                  <select value={item.measurementId} onChange={(event) => chooseSavedMeasurement(index, event.target.value)}
                    disabled={measurementsLoading || suitableMeasurements.length === 0}
                    className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    <option value="">{measurementsLoading ? 'Loading measurements…' : 'Enter new measurements'}</option>
                    {suitableMeasurements.map((measurement) => (
                      <option key={measurement._id} value={measurement._id}>{measurement.label} · {measurement.unit}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MEASUREMENTS[item.dressType].map((field) => (
                  <label key={field} className="text-xs font-medium text-slate-600">
                    {field.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}
                    <input type={field === 'neckDesign' || field === 'bottom' ? 'text' : 'number'} min={field === 'neckDesign' || field === 'bottom' ? undefined : '0'} step="0.25"
                      value={item.measurements[field] ?? ''}
                      onChange={(event) => updateItem(index, {
                        measurements: { ...item.measurements, [field]: event.target.value },
                        measurementId: '',
                      })}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                ))}
              </div>
              <textarea placeholder="Dress-specific design instructions" value={item.designDescription}
                onChange={(event) => updateItem(index, { designDescription: event.target.value })}
                className="w-full min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <button type="button" disabled={savingItem === index} onClick={() => saveMeasurements(index)}
                className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-800 disabled:opacity-60">
                <Save className="w-3.5 h-3.5" />
                {savingItem === index ? 'Saving…' : 'Save these measurements'}
              </button>
            </div>
          );
        })}
        <button type="button" onClick={() => setItems((current) => [...current, newItem()])} className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800">
          <Plus className="w-4 h-4" /> Add another dress
        </button>
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="font-semibold text-slate-900">Design Instructions</h2>
          <textarea value={designDescription} onChange={(event) => setDesignDescription(event.target.value)}
            placeholder="Describe the overall design you want" className="w-full min-h-24 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea value={sleeveDesign} onChange={(event) => setSleeveDesign(event.target.value)}
              placeholder="Sleeve design" className="min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <textarea value={neckDesign} onChange={(event) => setNeckDesign(event.target.value)}
              placeholder="Neck design" className="min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <textarea value={stitchingInstructions} onChange={(event) => setStitchingInstructions(event.target.value)}
              placeholder="Stitching instructions" className="min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <textarea value={additionalNotes} onChange={(event) => setAdditionalNotes(event.target.value)}
              placeholder="Special requirements and additional notes" className="min-h-20 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <label className="block">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700"><ImagePlus className="w-4 h-4" /> Reference images (up to 5)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple
              onChange={(event) => {
                const added = Array.from(event.target.files || []);
                setError('');
                if (files.length + added.length > 5) setError('You can upload up to 5 reference images.');
                else setFiles((current) => [...current, ...added]);
                event.target.value = '';
              }}
              className="mt-2 block w-full text-sm" />
          </label>
          {files.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {files.map((file, index) => (
                <div key={`${file.name}-${index}`} className="relative overflow-hidden rounded-xl border border-slate-200">
                  <img src={previews[index]} alt={`Design reference ${index + 1}`} className="h-28 w-full object-cover" />
                  <button type="button" onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-red-600" aria-label={`Remove ${file.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <p className="truncate px-2 py-1 text-xs text-slate-600">{file.name}</p>
                </div>
              ))}
            </div>
          )}
        </section>
        <button type="submit" disabled={submitting} className="rounded-xl bg-indigo-900 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {submitting ? 'Submitting…' : 'Submit Booking Request'}
        </button>
      </form>
    </div>
  );
}

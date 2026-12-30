import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function LoadingSpinner({ fullScreen = false, text }) {
  const { t } = useTranslation();
  const label = text || t('common.loading');

  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-indigo-900">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12 text-indigo-700 gap-2">
      <Loader2 className="w-6 h-6 animate-spin" />
      <span className="text-sm font-medium text-slate-600">{label}</span>
    </div>
  );
}

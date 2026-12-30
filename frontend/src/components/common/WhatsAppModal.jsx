import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Store, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function WhatsAppModal({ notification, onClose }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!notification) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notification.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-emerald-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-6 h-6" />
            <h3 className="font-semibold text-base">{t('orders.whatsappModalTitle')}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-medium text-amber-900">
            <Store className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{t('app.pickupOnlyNotice')}</span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-800 whitespace-pre-line font-sans leading-relaxed max-h-64 overflow-y-auto">
            {notification.message}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <a
              href={notification.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              {t('orders.openWhatsapp')}
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? t('orders.copied') : t('orders.copyMessage')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

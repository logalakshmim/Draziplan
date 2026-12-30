import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { changeAppLanguage } from '../../i18n/i18n.js';

export default function LanguageSwitcher({ onChangeLanguage }) {
  const { i18n } = useTranslation();
  const current = i18n.language === 'ta' ? 'ta' : 'en';

  const handleSwitch = (lang) => {
    if (onChangeLanguage) {
      onChangeLanguage(lang);
    } else {
      changeAppLanguage(lang);
    }
  };

  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
      <Languages className="w-4 h-4 text-indigo-700 ml-2 mr-1.5 hidden sm:block" />
      <button
        type="button"
        onClick={() => handleSwitch('en')}
        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
          current === 'en'
            ? 'bg-indigo-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-indigo-900'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => handleSwitch('ta')}
        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
          current === 'ta'
            ? 'bg-indigo-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-indigo-900'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
}

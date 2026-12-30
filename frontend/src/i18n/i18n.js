import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ta from './locales/ta.json';

export const LANGUAGE_STORAGE_KEY = 'darziplan_lang';

const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ta: { translation: ta },
  },
  lng: savedLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export function changeAppLanguage(lang) {
  const validLang = lang === 'ta' ? 'ta' : 'en';
  localStorage.setItem(LANGUAGE_STORAGE_KEY, validLang);
  i18n.changeLanguage(validLang);
}

export default i18n;

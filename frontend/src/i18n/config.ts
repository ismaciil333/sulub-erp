import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import soCommon from './locales/so/common.json';

// Get language from localStorage safely or default to 'en'
const getStoredLanguage = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('erp_language') || 'en';
  }
  return 'en';
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        common: enCommon
      },
      so: {
        common: soCommon
      }
    },
    lng: getStoredLanguage(), // Initial language
    fallbackLng: 'en',
    defaultNS: 'common',
    interpolation: {
      escapeValue: false // React already escapes by default
    }
  });

export default i18n;

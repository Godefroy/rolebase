import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import de from './locales/de.json'
import en from './locales/en.json'
import fr from './locales/fr.json'

const defaultNS = 'translation'

const resources = {
  fr: {
    name: 'Français',
    emoji: '🇫🇷',
    translation: fr,
  },
  en: {
    name: 'English',
    emoji: '🇬🇧',
    translation: en,
  },
  de: {
    name: 'Deutsch',
    emoji: '🇩🇪',
    translation: de,
  },
}

// Full typing for useTranslation
// https://www.i18next.com/overview/typescript
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS
    resources: (typeof resources)['fr']
    // Some keys are intentionally empty (e.g. role domains)
    returnEmptyString: true
  }
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    defaultNS,
    resources,
    // Region codes (de-CH, en-US...) use their base language, and missing
    // keys or unsupported languages fall back to English
    fallbackLng: 'en',
    supportedLngs: Object.keys(resources),
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    // Since i18next 27, an empty translation falls back to the key by default.
    // Some keys are intentionally empty (e.g. role domains seeded at onboarding)
    returnEmptyString: true,
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
export const locales = resources
export const langs = Object.keys(locales) as Array<keyof typeof locales>

export function getLocale(lang: string) {
  if (lang in locales) {
    return locales[lang as keyof typeof locales]
  }
  const shortLang = lang.split('-')[0]
  if (shortLang in locales) {
    return locales[shortLang as keyof typeof locales]
  }
  return {
    emoji: '',
    name: 'Language',
  }
}

import en from './en.js';
import id from './id.js';

export const locales = ['en', 'id'];
export const defaultLocale = 'en';

const dictionaries = { en, id };

/** The dictionary of `lang`, or the default one for anything else (a name every object has, such as __proto__, too). */
export function getDictionary(lang) {
  return Object.hasOwn(dictionaries, lang) ? dictionaries[lang] : dictionaries[defaultLocale];
}

export function isLocale(value) {
  return locales.includes(value);
}

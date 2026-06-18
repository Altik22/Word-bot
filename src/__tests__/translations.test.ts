import { describe, it, expect } from 'vitest';
import { translations, Language } from '../lib/translations';

describe('translations', () => {
  const supportedLanguages: Language[] = ['ru', 'en', 'kk'];

  it('contains all supported languages', () => {
    for (const lang of supportedLanguages) {
      expect(translations[lang]).toBeDefined();
    }
  });

  it('all languages have identical key structure', () => {
    const ruKeys = getNestedKeys(translations.ru);
    const enKeys = getNestedKeys(translations.en);
    const kkKeys = getNestedKeys(translations.kk);

    expect(enKeys).toEqual(ruKeys);
    expect(kkKeys).toEqual(ruKeys);
  });

  it('no translation values are empty strings', () => {
    for (const lang of supportedLanguages) {
      const values = getNestedValues(translations[lang]);
      for (const val of values) {
        expect(val.length).toBeGreaterThan(0);
      }
    }
  });

  it('nav section has required keys', () => {
    for (const lang of supportedLanguages) {
      expect(translations[lang].nav.home).toBeDefined();
      expect(translations[lang].nav.history).toBeDefined();
      expect(translations[lang].nav.logout).toBeDefined();
    }
  });

  it('auth section has required keys', () => {
    for (const lang of supportedLanguages) {
      const auth = translations[lang].auth;
      expect(auth.title).toBeDefined();
      expect(auth.subtitle).toBeDefined();
      expect(auth.loginTab).toBeDefined();
      expect(auth.registerTab).toBeDefined();
      expect(auth.name).toBeDefined();
      expect(auth.email).toBeDefined();
      expect(auth.password).toBeDefined();
      expect(auth.submitLogin).toBeDefined();
      expect(auth.submitRegister).toBeDefined();
      expect(auth.error).toBeDefined();
      expect(auth.success).toBeDefined();
    }
  });

  it('home section has required keys', () => {
    for (const lang of supportedLanguages) {
      const home = translations[lang].home;
      expect(home.title).toBeDefined();
      expect(home.description).toBeDefined();
      expect(home.placeholder).toBeDefined();
      expect(home.magicBtn).toBeDefined();
      expect(home.stats).toBeDefined();
      expect(home.words).toBeDefined();
    }
  });

  it('results section has required keys', () => {
    for (const lang of supportedLanguages) {
      const results = translations[lang].results;
      expect(results.final).toBeDefined();
      expect(results.copy).toBeDefined();
      expect(results.useAsDraft).toBeDefined();
      expect(results.originality).toBeDefined();
      expect(results.style).toBeDefined();
      expect(results.corrections).toBeDefined();
    }
  });

  it('all languages share the same app title', () => {
    expect(translations.ru.auth.title).toBe('LingoMagic');
    expect(translations.en.auth.title).toBe('LingoMagic');
    expect(translations.kk.auth.title).toBe('LingoMagic');
  });
});

function getNestedKeys(obj: Record<string, any>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      keys.push(...getNestedKeys(obj[key], fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

function getNestedValues(obj: Record<string, any>): string[] {
  const values: string[] = [];
  for (const key of Object.keys(obj)) {
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      values.push(...getNestedValues(obj[key]));
    } else {
      values.push(obj[key]);
    }
  }
  return values;
}

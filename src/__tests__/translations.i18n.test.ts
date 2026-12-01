import { describe, it, expect } from 'vitest';
import { translations } from '@/components/providers/LanguageProvider';

describe('i18n translations parity', () => {
    it('has the exact same set of keys in es and en', () => {
        const esKeys = Object.keys(translations.es).sort();
        const enKeys = Object.keys(translations.en).sort();

        expect(esKeys).toEqual(enKeys);
    });

    it('has non-empty values for every key in es and en', () => {
        for (const [lang, dict] of Object.entries(translations)) {
            for (const [key, value] of Object.entries(dict)) {
                expect(value.trim(), `${lang}.${key} must not be empty`).not.toBe('');
            }
        }
    });
});

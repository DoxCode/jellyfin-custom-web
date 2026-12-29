import { describe, expect, it } from 'vitest';

import { getLanguages } from './languages';

describe('Doxflix subtitle languages', () => {
    it('keeps Spanish regions distinct even though both use spa', () => {
        const options = getLanguages([ 'es', 'es-419' ].map(code => ({
            Name: code,
            DisplayName: 'Spanish',
            TwoLetterISOLanguageName: code,
            ThreeLetterISOLanguageName: 'spa',
            ThreeLetterISOLanguageNames: [ 'spa' ]
        })), 'es');

        expect(options.map(option => option.code)).toEqual([ 'es-ES', 'es-419' ]);
        expect(options[0].search).toContain('Castellano');
        expect(options[1].search).toContain('esMX');
        expect(options.every(option => option.search.includes('spa'))).toBe(true);
    });

    it('handles languages without a two-letter code', () => {
        const options = getLanguages([ {
            Name: 'Undetermined',
            DisplayName: 'Undetermined',
            TwoLetterISOLanguageName: '',
            ThreeLetterISOLanguageName: 'und',
            ThreeLetterISOLanguageNames: [ 'und' ]
        } ], 'es');

        expect(options[0]).toMatchObject({ code: 'und', label: 'Idioma indeterminado' });
    });
});

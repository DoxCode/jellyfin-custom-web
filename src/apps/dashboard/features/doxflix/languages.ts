import type { CultureDto } from '@jellyfin/sdk/lib/generated-client/models/culture-dto';

export interface Language {
    code: string
    label: string
    search: string
}

// Older WebViews may lack Intl.DisplayNames. The server still supplies English names.
function languageName(locale: string, code: string) {
    try {
        const { DisplayNames } = Intl as typeof Intl & {
            DisplayNames?: new (locale: string, options: { type: 'language' }) => { of: (tag: string) => string | undefined }
        };
        return DisplayNames && new DisplayNames(locale, { type: 'language' }).of(code);
    } catch {
        return undefined;
    }
}

function languageLabel(code: string, locale: string, fallback: string) {
    const spanish = locale.split('-')[0] === 'es';
    switch (code) {
        case 'es-ES':
            return spanish ? 'Español (España)' : 'Spanish (Spain)';
        case 'es-419':
            return spanish ? 'Español (Latinoamérica)' : 'Spanish (Latin America)';
        case 'und':
            return spanish ? 'Idioma indeterminado' : 'Undetermined';
        case 'ze':
            return fallback;
    }
    const label = languageName(locale, code);
    if (!label || label === code) return fallback;
    return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

export function getLanguages(cultures: CultureDto[], locale: string) {
    const languages = new Map<string, Language>();
    for (const culture of cultures) {
        const iso = culture.TwoLetterISOLanguageName || culture.ThreeLetterISOLanguageName;
        if (!iso) continue;

        const code = iso === 'es' ? 'es-ES' : iso;
        const aliases: (string | null | undefined)[] = [
            code, code.replace('-', ''), code.replace('-', '_'), culture.DisplayName,
            ...(culture.ThreeLetterISOLanguageNames || [])
        ];
        const label = languageLabel(code, locale, culture.DisplayName || code);
        if (code === 'es-ES') {
            aliases.push('Castellano', 'Castilian', 'esp', 'spa-ES');
        } else if (code === 'es-419') {
            aliases.push('Latino', 'LATAM', 'México', 'Spanish', 'esp');
            for (const region of 'MX AR BO CL CO CR CU DO EC GT HN NI PA PE PR PY SV UY VE US LA'.split(' ')) {
                aliases.push('es-' + region, 'es' + region, 'es_' + region);
            }
        } else if (code === 'en') {
            aliases.push('en-US', 'enUS', 'en-GB', 'enGB');
        }
        aliases.push(label, languageName('es', code), languageName(code, code));
        languages.set(code, { code, label, search: aliases.join(' ') });
    }

    return Array.from(languages.values()).sort((a, b) => a.label.localeCompare(b.label, locale));
}

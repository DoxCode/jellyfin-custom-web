import globalize from 'lib/globalize';

// Fork-specific strings are kept separate from the upstream Weblate dictionaries.
const spanish = {
    DoxflixSettings: 'Configuración Doxflix',
    DoxflixSubtitleExtraction: 'Extracción de subtítulos',
    DoxflixExtractOnImport: 'Extraer subtítulos al añadir contenido',
    DoxflixExtractOnImportHelp: 'Al añadir una película o un episodio a la biblioteca, se extraerán en segundo plano los subtítulos de los idiomas permitidos. Si el filtro está desactivado, se extraerán todos los idiomas compatibles.',
    DoxflixLimitLanguages: 'Limitar los idiomas de subtítulos',
    DoxflixLimitHelp: 'Solo se mostrarán y extraerán los idiomas seleccionados para todos los usuarios. Se conservarán los archivos existentes. Desactiva el filtro para permitir todos los idiomas.',
    DoxflixLanguages: 'Idiomas permitidos',
    DoxflixSearchHelp: 'Busca por nombre o código de idioma. Las pistas en español sin región se incluyen con cualquiera de las dos variantes.',
    DoxflixSelectLanguage: 'Selecciona al menos un idioma.',
    DoxflixLoadError: 'No se pudieron cargar los ajustes o los idiomas. Comprueba que el servidor sea compatible con Doxflix.',
    DoxflixSaveError: 'No se pudieron guardar los cambios. Vuelve a intentarlo.'
};

export const doxflixText = (key: keyof typeof spanish) =>
    globalize.getCurrentLocale()?.split('-')[0] === 'es' ? spanish[key] : globalize.translate(key);

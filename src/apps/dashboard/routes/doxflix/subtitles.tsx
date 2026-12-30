import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import Alert from '@mui/material/Alert';
import Autocomplete, { type AutocompleteProps, createFilterOptions } from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useMemo, useState } from 'react';

import { getLanguages, type Language } from 'apps/dashboard/features/doxflix/languages';
import { doxflixText } from 'apps/dashboard/features/doxflix/strings';
import { useCultures } from 'apps/dashboard/features/libraries/api/useCultures';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { useApi } from 'hooks/useApi';
import { QUERY_KEY, useNamedConfiguration } from 'hooks/useNamedConfiguration';
import globalize from 'lib/globalize';

const KEY = 'doxflix';

interface DoxflixOptions {
    EnableSubtitleExtractionOnImport?: boolean
    EnableSubtitleLanguageFilter: boolean
    SubtitleExtractionLanguages: string[]
}

const filter = createFilterOptions<Language>({
    stringify: option => option.search
});

type LanguagePicker = AutocompleteProps<Language, true, false, false>;

const getLabel = (option: Language) => option.label;
const getKey = (option: Language) => option.code;
const renderLanguage: LanguagePicker['renderOption'] = ({ key, ...props }, option, { selected }) => (
    <li key={key} {...props}>
        <Checkbox checked={selected} tabIndex={-1} disableRipple />
        {option.label} ({option.code})
    </li>
);

export const Component = () => {
    const { api } = useApi();
    const client = useQueryClient();
    const settings = useNamedConfiguration<DoxflixOptions>(KEY);
    const cultures = useCultures();
    const [ draft, setDraft ] = useState<DoxflixOptions>();
    const config = draft ?? settings.data;
    const locale = globalize.getCurrentLocale() || 'en-us';
    const languages = useMemo(() => getLanguages(cultures.data || [], locale), [ cultures.data, locale ]);
    const save = useMutation({
        mutationFn: async (data: DoxflixOptions) => {
            if (!api) throw new Error('No API instance available');
            await getSystemApi(api).updateNamedConfiguration({ key: KEY, body: { ...data } });
        },
        onSuccess: (_, data) => {
            client.setQueryData([ QUERY_KEY, KEY ], data);
            setDraft(undefined);
        }
    });

    const title = doxflixText('DoxflixSubtitleExtraction');
    const selectedLanguages = useMemo(() => languages.filter(option =>
        config?.SubtitleExtractionLanguages.includes(option.code)
    ), [ config, languages ]);
    const invalid = config?.EnableSubtitleLanguageFilter && !selectedLanguages.length;
    const { reset, mutate } = save;
    const toggleExtraction = useCallback((_: React.ChangeEvent<HTMLInputElement>, checked: boolean) => {
        reset();
        if (config) setDraft({ ...config, EnableSubtitleExtractionOnImport: checked });
    }, [ config, reset ]);
    const toggleFilter = useCallback((_: React.ChangeEvent<HTMLInputElement>, checked: boolean) => {
        reset();
        if (config) setDraft({ ...config, EnableSubtitleLanguageFilter: checked });
    }, [ config, reset ]);
    const changeLanguages = useCallback((_: React.SyntheticEvent, selected: Language[]) => {
        reset();
        if (config) setDraft({ ...config, SubtitleExtractionLanguages: selected.map(option => option.code) });
    }, [ config, reset ]);
    const submit = useCallback(() => {
        if (config) mutate(config);
    }, [ config, mutate ]);
    const renderInput = useCallback<LanguagePicker['renderInput']>(params => (
        <TextField
            {...params}
            label={doxflixText('DoxflixLanguages')}
            error={invalid}
            helperText={doxflixText(invalid ? 'DoxflixSelectLanguage' : 'DoxflixSearchHelp')}
        />
    ), [ invalid ]);

    if (settings.isPending || cultures.isPending) return <Loading />;

    return (
        <Page id='doxflixSubtitlesPage' title={title} className='mainAnimatedPage type-interior'>
            <Box className='content-primary'>
                <Stack spacing={3}>
                    <Typography variant='h1'>{title}</Typography>
                    {settings.isError || cultures.isError || !config ? (
                        <Alert severity='error'>{doxflixText('DoxflixLoadError')}</Alert>
                    ) : (
                        <>
                            {config.EnableSubtitleExtractionOnImport !== undefined && (
                                <Box>
                                    <FormControlLabel
                                        control={<Switch
                                            checked={config.EnableSubtitleExtractionOnImport}
                                            disabled={save.isPending}
                                            onChange={toggleExtraction}
                                        />}
                                        label={doxflixText('DoxflixExtractOnImport')}
                                    />
                                    <Typography variant='body2' color='text.secondary'>
                                        {doxflixText('DoxflixExtractOnImportHelp')}
                                    </Typography>
                                </Box>
                            )}
                            <Box>
                                <FormControlLabel
                                    control={<Switch
                                        checked={config.EnableSubtitleLanguageFilter}
                                        disabled={save.isPending}
                                        onChange={toggleFilter}
                                    />}
                                    label={doxflixText('DoxflixLimitLanguages')}
                                />
                                <Typography variant='body2' color='text.secondary'>
                                    {doxflixText('DoxflixLimitHelp')}
                                </Typography>
                            </Box>
                            <Autocomplete
                                multiple
                                disableCloseOnSelect
                                disabled={!config.EnableSubtitleLanguageFilter || save.isPending}
                                options={languages}
                                getOptionLabel={getLabel}
                                getOptionKey={getKey}
                                filterOptions={filter}
                                value={selectedLanguages}
                                onChange={changeLanguages}
                                renderOption={renderLanguage}
                                renderInput={renderInput}
                            />
                            {save.isError && <Alert severity='error'>{doxflixText('DoxflixSaveError')}</Alert>}
                            {save.isSuccess && <Alert severity='success'>{globalize.translate('SettingsSaved')}</Alert>}
                            <Button size='large' disabled={!draft || invalid || save.isPending} onClick={submit}>
                                {globalize.translate('Save')}
                            </Button>
                        </>
                    )}
                </Stack>
            </Box>
        </Page>
    );
};

Component.displayName = 'DoxflixSubtitlesPage';

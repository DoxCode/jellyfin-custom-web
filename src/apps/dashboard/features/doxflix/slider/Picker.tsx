import React, { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';

import { useApi } from 'hooks/useApi';
import { newController, picture } from 'components/doxflixSlider/api';
import { t } from 'components/doxflixSlider/strings';

export default function Picker({ choose, close }: Readonly<{ choose: (item: BaseItemDto) => void, close: () => void }>) {
    const { api, user } = useApi();
    const [ term, setTerm ] = useState('');
    const [ results, setResults ] = useState<BaseItemDto[]>([]);
    const [ loading, setLoading ] = useState(false);
    const [ error, setError ] = useState(false);
    useEffect(() => {
        if (!api || !user?.Id) return;
        const controller = newController();
        const signal = controller.signal;
        setLoading(true);
        setError(false);
        const timer = window.setTimeout(() => {
            getLibraryApi(api).getItems({
                userId: user.Id, searchTerm: term.trim() || undefined, includeItemTypes: [ 'Movie', 'Series' ],
                recursive: true, limit: 40, fields: [ 'Overview' ], collapseBoxSetItems: false
            }, { signal }).then(({ data }) => {
                if (!signal.aborted) setResults(data.Items || []);
            }).catch(() => {
                if (!signal.aborted) setError(true);
            }).finally(() => {
                if (!signal.aborted) setLoading(false);
            });
        }, 280);
        return () => {
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [ api, user?.Id, term ]);
    const edit = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setTerm(event.target.value), []);
    const select = useCallback((event: React.MouseEvent<HTMLElement>) => {
        const item = results.find(result => result.Id === event.currentTarget.dataset.id);
        if (item) choose(item);
    }, [ choose, results ]);
    return <Dialog open fullWidth onClose={close}>
        <DialogTitle>{t('Search')}</DialogTitle>
        <DialogContent>
            <TextField fullWidth label={t('Search')} value={term} sx={{ mt: 1 }} onChange={edit} />
            <List>
                {loading && t('Loading')}
                {error && t('Unavailable')}
                {!error && !loading && !results.length && t('NoResults')}
                {!loading && !error && results.map(item => <ListItemButton key={item.Id} data-id={item.Id} onClick={select}>
                    {api && item.ImageTags?.Primary && <Box component='img' sx={{ height: 66, width: 44, objectFit: 'cover', borderRadius: 1, mr: 2 }} alt='' src={picture(api, item, 'Primary/0', 120)} />}
                    <ListItemText primary={item.Name} secondary={[ t(item.Type === 'Series' ? 'Series' : 'Movie'), item.ProductionYear ].filter(Boolean).join(' · ')} />
                </ListItemButton>)}
            </List>
        </DialogContent>
    </Dialog>;
}

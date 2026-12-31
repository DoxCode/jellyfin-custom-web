/* eslint-disable react/jsx-no-bind -- Field callbacks capture the current draft and field name. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

import Page from 'components/Page';
import Loading from 'components/loading/LoadingComponent';
import { useApi } from 'hooks/useApi';
import { newController, discard, findTitle, readSlider, saveSlider, thumbnail, titles, upload, type Library } from 'components/doxflixSlider/api';
import { validEntry, youtubeId } from 'components/doxflixSlider/logic';
import { defaultConfiguration, defaultEntry, type SliderConfiguration, type SliderEntry } from 'components/doxflixSlider/model';
import { t, type TextKey } from 'components/doxflixSlider/strings';
import EntryEditor, { type UploadFile } from 'apps/dashboard/features/doxflix/slider/EntryEditor';
import { Toggle } from 'apps/dashboard/features/doxflix/slider/Fields';
import Picker from 'apps/dashboard/features/doxflix/slider/Picker';
import Preview from 'apps/dashboard/features/doxflix/slider/Preview';
import { Appearance, Behavior } from 'apps/dashboard/features/doxflix/slider/Settings';

export const Component = () => {
    const { api, user } = useApi();
    const [ config, setConfig ] = useState<SliderConfiguration>();
    const [ library, setLibrary ] = useState<Library>({});
    const [ dirty, setDirty ] = useState(false);
    const [ selected, setSelected ] = useState(0);
    const [ picker, setPicker ] = useState<'add' | 'replace'>();
    const [ tab, setTab ] = useState(0);
    const [ progress, setProgress ] = useState<number>();
    const [ saving, setSaving ] = useState(false);
    const [ reload, setReload ] = useState(0);
    const [ status, setStatus ] = useState<TextKey>();
    const staged = useRef(new Set<string>());
    const pending = useRef<AbortController>();
    const busy = progress !== undefined || saving;
    const entries = config?.Entries || [];
    const current = entries[selected];
    const item = current && findTitle(library, current);
    const invalid = entries.some(e => !validEntry(e) || !findTitle(library, e));

    const clean = useCallback(() => {
        pending.current?.abort();
        if (api) {
            for (const id of staged.current) void discard(api, id).catch(() => undefined);
        }
        staged.current.clear();
    }, [ api ]);

    useEffect(() => {
        if (!api || !user?.Id) return;
        const id = user.Id;
        const controller = newController();
        const signal = controller.signal;
        setStatus(undefined);
        setConfig(undefined);
        setDirty(false);
        setSelected(0);
        readSlider(api, true, signal).then(async data => {
            const items = await titles(api, id, data.Entries.map(e => e.ItemId), signal);
            if (!signal.aborted) {
                setLibrary(items);
                setConfig(data);
            }
        }).catch(() => {
            if (!signal.aborted) setStatus('Unavailable');
        });
        return () => {
            controller.abort();
            clean();
        };
    }, [ api, clean, reload, user?.Id ]);

    const blocker = useBlocker(dirty || busy);
    useEffect(() => {
        if (blocker.state !== 'blocked') return;
        if (!busy && window.confirm(t('Unsaved'))) blocker.proceed();
        else blocker.reset();
    }, [ blocker, busy ]);
    useBeforeUnload(useCallback(event => {
        if (dirty || busy) {
            event.preventDefault();
        }
    }, [ dirty, busy ]));

    const update = (patch: Partial<SliderConfiguration>) => {
        setConfig(old => old && { ...old, ...patch });
        setDirty(true);
        setStatus(undefined);
    };
    const edit = (patch: Partial<SliderEntry>) =>
        update({ Entries: entries.map((entry, i) => i === selected ? { ...entry, ...patch } : entry) });
    const choose = (title: BaseItemDto) => {
        if (!title.Id) return;
        setLibrary({ ...library, [title.Id.replace(/-/g, '')]: title });
        const entry = { ...defaultEntry, ItemId: title.Id };
        if (picker === 'replace') {
            edit(entry);
        } else {
            update({ Entries: [ ...entries, entry ] });
            setSelected(entries.length);
        }
        setPicker(undefined);
    };
    const changeOrder = (from: number, to: number) => {
        const list = entries.slice();
        list.splice(to, 0, ...list.splice(from, 1));
        update({ Entries: list });
        setSelected(to);
    };
    const file: UploadFile = (data, field) => {
        if (!api || busy) return;
        const video = field === 'Trailer';
        if (!data.size || data.size > (video ? 500 : 20) * 1024 * 1024
            || (video ? data.type !== 'video/mp4' : ![ 'image/jpeg', 'image/png', 'image/webp' ].includes(data.type))) {
            setStatus('Invalid');
            return;
        }
        const controller = newController();
        pending.current = controller;
        setStatus(undefined);
        setProgress(0);
        upload(api, data, controller.signal, setProgress).then(id => {
            if (!controller.signal.aborted) {
                staged.current.add(id);
                edit({ [field]: id });
            }
        }).catch(() => {
            if (!controller.signal.aborted) setStatus('UploadError');
        }).finally(() => setProgress(undefined));
    };
    const save = async () => {
        if (!api || !config || busy || invalid) return;
        setSaving(true);
        try {
            const saved = await saveSlider(api, { ...config, Entries: entries.map(entry => entry.Media === 'YouTube' ?
                { ...entry, Trailer: youtubeId(entry.Trailer) } : entry) });
            setConfig(saved);
            setDirty(false);
            setStatus('Saved');
            clean();
        } catch (error) {
            setStatus((error as { response?: { status: number } }).response?.status === 409 ? 'Conflict' : 'Failed');
        } finally {
            setSaving(false);
        }
    };
    const remove = () => {
        update({ Entries: entries.filter((_, i) => i !== selected) });
        setSelected(Math.max(0, selected - 1));
    };
    const clear = () => {
        if (window.confirm(t('Confirm'))) {
            update({ ...defaultConfiguration, Revision: config?.Revision });
            setSelected(0);
        }
    };

    if (!config && !status) return <Loading />;
    return <Page id='doxflixSliderPage' title={t('Slider')} className='mainAnimatedPage type-interior'>
        <Box className='content-primary'>
            <Stack spacing={2} sx={{ maxWidth: 1400, mx: 'auto', pb: 4 }}>
                <Stack direction='row' alignItems='center' justifyContent='space-between'>
                    <Typography variant='h1'>{t('Slider')}</Typography>
                    {config && <Toggle label={t('Enabled')} value={config.Enabled} change={Enabled => !busy && update({ Enabled })} />}
                </Stack>
                {config && <Preview config={config} library={library} selected={selected} />}
                {config && <Box component='fieldset' disabled={busy} sx={{ minWidth: 0, border: 0, p: 0, m: 0 }}>
                    <Tabs value={tab} onChange={(_, value: number) => setTab(value)} variant='scrollable' sx={{ mb: 2 }}>
                        <Tab label={t('Contents')} /><Tab label={t('Appearance')} /><Tab label={t('Behavior')} />
                    </Tabs>
                    {tab === 0 && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(245px, 30%) 1fr' }, gap: 2 }}>
                        <Stack spacing={1}>
                            <Button variant='contained' disabled={entries.length >= 100} onClick={() => setPicker('add')}>+ {t('Add')}</Button>
                            <List>
                                {entries.map((entry, i) => {
                                    const title = findTitle(library, entry);
                                    const src = title && api && thumbnail(api, entry, title);
                                    return <ListItemButton key={entry.ItemId + '-' + entries.slice(0, i).filter(e => e.ItemId === entry.ItemId).length} selected={selected === i} onClick={() => setSelected(i)}
                                        draggable onDragStart={e => e.dataTransfer.setData('application/x-doxflix', String(i))}
                                        onDragOver={e => e.preventDefault()} onDrop={e => {
                                            e.preventDefault();
                                            const from = e.dataTransfer.getData('application/x-doxflix');
                                            if (from && entries[Number(from)]) changeOrder(Number(from), i);
                                        }} sx={{ gap: 1.5, borderRadius: 2, opacity: entry.Enabled ? 1 : 0.6 }}>
                                        <Typography variant='caption'>{i + 1}</Typography>
                                        {src && <Box component='img' src={src} alt='' sx={{ width: 65, height: 38, borderRadius: 1, objectFit: 'cover' }} />}
                                        <ListItemText primary={title?.Name || t('Missing')} secondary={t(entry.Media)} />
                                    </ListItemButton>;
                                })}
                            </List>
                            {current && <Stack direction='row' flexWrap='wrap'>
                                <Button disabled={!selected} onClick={() => changeOrder(selected, selected - 1)}>↑ {t('Up')}</Button>
                                <Button disabled={selected === entries.length - 1} onClick={() => changeOrder(selected, selected + 1)}>↓ {t('Down')}</Button>
                            </Stack>}
                            {!!entries.length && <Button color='error' onClick={clear}>{t('Clear')}</Button>}
                        </Stack>
                        {current && <Paper sx={{ p: 2, minWidth: 0 }}>
                            <Typography variant='h5'>{item?.Name || t('Missing')}</Typography>
                            <Stack direction='row' flexWrap='wrap' gap={1} my={2}>
                                <Button onClick={() => setPicker('replace')}>{t('Replace')}</Button>
                                <Button disabled={entries.length >= 100} onClick={() => {
                                    setSelected(entries.length);
                                    update({ Entries: [ ...entries, { ...current } ] });
                                }}>{t('Duplicate')}</Button>
                                <Button color='error' onClick={remove}>{t('Remove')}</Button>
                            </Stack>
                            {item && <EntryEditor key={current.ItemId} item={item} entry={current} style={config.Style} update={edit} file={file} />}
                        </Paper>}
                    </Box>}
                    {tab === 1 && <Appearance config={config} update={update} />}
                    {tab === 2 && <Behavior config={config} update={update} />}
                </Box>}
                <Stack spacing={1} sx={{ position: 'sticky', bottom: 0, zIndex: 3, bgcolor: 'background.default', py: 1 }}>
                    {status && <Alert severity={status === 'Saved' ? 'success' : 'error'}>{t(status)}</Alert>}
                    {invalid && !busy && <Alert severity='warning'>{t('Incomplete')}</Alert>}
                    {busy && <LinearProgress variant={progress === undefined ? 'indeterminate' : 'determinate'} value={progress} />}
                    <Stack direction='row' spacing={2} justifyContent='flex-end'>
                        {progress !== undefined && <Button onClick={() => pending.current?.abort()}>{t('Cancel')}</Button>}
                        <Button disabled={busy || (!dirty && !!config)} onClick={() => setReload(value => value + 1)}>{t('Discard')}</Button>
                        <Button variant='contained' disabled={busy || invalid || !dirty} onClick={save}>{t('Save')}</Button>
                    </Stack>
                </Stack>
            </Stack>
            {picker && <Picker choose={choose} close={() => setPicker(undefined)} />}
        </Box>
    </Page>;
};

Component.displayName = 'DoxflixSliderPage';
/* eslint-enable react/jsx-no-bind */

/* eslint-disable react/jsx-no-bind -- Field callbacks capture the current draft and field name. */
import React, { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';

import { useApi } from 'hooks/useApi';
import { defaultBadge, type SliderBadge, type SliderEntry, type SliderStyle } from 'components/doxflixSlider/model';
import { copyShading, ShadingFields, VideoFields } from './BackgroundFields';
import { newController, picture } from 'components/doxflixSlider/api';
import { validClip, youtubeId } from 'components/doxflixSlider/logic';
import { t } from 'components/doxflixSlider/strings';
import { Choice, Color, Fields, Range, Toggle, shapes } from './Fields';

type ImageKey = 'Background' | 'Thumbnail' | 'Logo';
export type UploadFile = (file: File, field: ImageKey | 'Trailer') => void;

function BadgeEditor({ badge, change, remove }: Readonly<{
    badge: SliderBadge, change: (patch: Partial<SliderBadge>) => void, remove: () => void
}>) {
    return <Stack spacing={2} sx={{ borderLeft: '3px solid', borderColor: badge.Border, pl: 2 }}>
        <Fields>
            <TextField size='small' label={t('Text')} value={badge.Text} onChange={e => change({ Text: e.target.value })} slotProps={{ htmlInput: { maxLength: 100 } }} />
            <Choice label={t('Shape')} value={badge.Shape} options={shapes} change={Shape => change({ Shape })} />
            <Button color='error' onClick={remove}>{t('Remove')}</Button>
        </Fields>
        <Fields>
            <Color label={t('TextColor')} value={badge.TextColor} change={TextColor => change({ TextColor })} />
            <Color label={t('Border')} value={badge.Border} change={Border => change({ Border })} />
            <Color label={t('Fill')} value={badge.Background} change={Background => change({ Background })} />
        </Fields>
        <Fields>
            <Toggle label={t('Uppercase')} value={badge.Uppercase} change={Uppercase => change({ Uppercase })} />
            <Toggle label={t('Filled')} value={badge.Filled} change={Filled => change({ Filled })} />
            {!badge.Filled && <Range label={t('Opacity')} value={badge.Opacity} min={0} max={100} change={Opacity => change({ Opacity })} />}
            <Range label={t('Thickness')} value={badge.Thickness} min={0} max={5} change={Thickness => change({ Thickness })} />
            <Range label={t('Size')} value={badge.Size} min={10} max={26} change={Size => change({ Size })} />
        </Fields>
    </Stack>;
}

interface Props {
    entry: SliderEntry
    style: SliderStyle
    item: BaseItemDto
    update: (patch: Partial<SliderEntry>) => void
    file: UploadFile
}

export default function EntryEditor({ entry, item, style, update, file }: Readonly<Props>) {
    const { api, user } = useApi();
    const [ images, setImages ] = useState<string[]>([]);
    const [ trailers, setTrailers ] = useState<BaseItemDto[]>([]);
    const [ remote, setRemote ] = useState<string[]>([]);
    const [ error, setError ] = useState(false);
    const badges = entry.Badges;
    useEffect(() => {
        if (!api) return;
        const itemId = entry.ItemId;
        const controller = newController();
        const options = { signal: controller.signal };
        const library = getLibraryApi(api);
        const params = { itemId, userId: user?.Id };
        const fail = () => {
            if (!controller.signal.aborted) setError(true);
        };
        getImageApi(api).getItemImageInfos({ itemId }, options).then(({ data }) => {
            setImages(data.filter(image => [ 'Backdrop', 'Primary', 'Logo', 'Art', 'Thumb', 'Banner' ].includes(image.ImageType || ''))
                .map(image => image.ImageType + '/' + (image.ImageIndex ?? 0)));
        }).catch(fail);
        library.getLocalTrailers(params, options).then(({ data }) => setTrailers(data)).catch(fail);
        library.getItem(params, options).then(({ data }) => {
            setRemote((data.RemoteTrailers || []).map(trailer => trailer.Url || '').filter(url => youtubeId(url)));
        }).catch(fail);
        return () => controller.abort();
    }, [ api, entry.ItemId, user?.Id ]);

    const uploadButton = (key: ImageKey | 'Trailer') => <Button variant='outlined' component='label'>
        {t('File')}
        <input hidden type='file' accept={key === 'Trailer' ? 'video/mp4' : 'image/jpeg,image/png,image/webp'} onChange={event => {
            const selected = event.target.files?.[0];
            if (selected) file(selected, key);
            event.target.value = '';
        }} />
    </Button>;
    const imageField = (key: ImageKey) => {
        const value = entry[key];
        const choices = Array.from(new Set([ ...images, value ].filter(v => v && v !== 'Text')));
        return <Box key={key} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <TextField size='small' select label={t(key)} value={value || 'auto'} sx={{ flex: 1 }}
                onChange={e => update({ [key]: e.target.value === 'auto' ? '' : e.target.value })}>
                <MenuItem value='auto'>{t('Auto')}</MenuItem>
                {key === 'Logo' && <MenuItem value='Text'>{t('Text')}</MenuItem>}
                {choices.map(src => <MenuItem key={src} value={src}>
                    {api && <Box component='img' sx={{ objectFit: 'contain', mr: 1, width: 58, height: 32 }} src={picture(api, item, src, 180)} alt='' />}
                    {src.includes('.') ? t('File') : src}
                </MenuItem>)}
            </TextField>
            {uploadButton(key)}
        </Box>;
    };
    return <Stack spacing={2}>
        {error && <Alert severity='warning'>{t('Unavailable')}</Alert>}
        <Fields>
            <Choice label={t('Source')} value={entry.Media} options={[ 'Image', 'Local', 'YouTube', 'Upload' ]}
                change={Media => update({ Media, Trailer: '', StartSeconds: 0, EndSeconds: null })} />
            <Toggle label={t('Enabled')} value={entry.Enabled} change={Enabled => update({ Enabled })} />
        </Fields>
        {entry.Media === 'Upload' && <Stack spacing={1}>
            {uploadButton('Trailer')}
            <Typography variant='caption'>{t('VideoHelp')}{entry.Trailer && ' \u2713'}</Typography>
        </Stack>}
        {entry.Media === 'Local' && <TextField size='small' select label={t('Choose')} value={entry.Trailer}
            onChange={e => update({ Trailer: e.target.value })}>
            <MenuItem value=''>{trailers.length ? t('Choose') : t('NoResults')}</MenuItem>
            {trailers.map(trailer => <MenuItem key={trailer.Id} value={trailer.Id}>{trailer.Name}</MenuItem>)}
        </TextField>}
        {entry.Media === 'YouTube' && <>
            <TextField size='small' label={t('Link')} value={entry.Trailer} onChange={e => update({ Trailer: e.target.value })}
                error={!!entry.Trailer && !youtubeId(entry.Trailer)} helperText={entry.Trailer && !youtubeId(entry.Trailer) ? t('InvalidLink') : ''} />
            {remote.map(url => <Button key={url} onClick={() => update({ Trailer: url })}>{url}</Button>)}
        </>}
        {entry.Media !== 'Image' && <>
            <Fields>
                <Choice label={t('VideoLayout')} value={entry.VideoLayout} options={[ 'Inherit', 'Inset', 'Full' ]}
                    change={VideoLayout => update({ VideoLayout })} />
                <Choice label={t('VideoAutoplay')} value={entry.VideoAutoplay} options={[ 'Inherit', 'On', 'Off' ]}
                    change={VideoAutoplay => update({ VideoAutoplay })} />
            </Fields>
            {entry.Media === 'YouTube' ? <Typography variant='caption'>{t('YouTubeLayout')}</Typography> :
                <VideoFields style={style} entry={entry} change={VideoFrame => update({ VideoFrame })}
                    inherit={() => update({ VideoFrame: null })} changeMobile={MobileVideoFrame => update({ MobileVideoFrame })} />}
            <Fields>
                <TextField size='small' type='number' label={t('StartSeconds')} value={entry.StartSeconds}
                    slotProps={{ htmlInput: { min: 0, step: 1 } }} error={!validClip(entry)}
                    onChange={event => update({ StartSeconds: Number(event.target.value) })} />
                <TextField size='small' type='number' label={t('EndSeconds')} value={entry.EndSeconds ?? ''}
                    slotProps={{ htmlInput: { min: entry.StartSeconds + 1, step: 1 } }} error={!validClip(entry)}
                    helperText={validClip(entry) ? t('ToEnd') : t('InvalidClip')}
                    onChange={event => update({ EndSeconds: event.target.value === '' ? null : Number(event.target.value) })} />
            </Fields>
        </>}
        <Typography variant='h6'>{t('Background')}</Typography>
        {imageField('Background')}{imageField('Thumbnail')}{imageField('Logo')}
        <Typography variant='caption'>{t('ImageHelp')}</Typography>
        <Fields>
            <Range label={t('X')} value={entry.X} min={0} max={100} change={X => update({ X })} />
            <Range label={t('Y')} value={entry.Y} min={0} max={100} change={Y => update({ Y })} />
            <Range label={t('Duration')} value={entry.Seconds} min={0} max={600} change={Seconds => update({ Seconds })} />
        </Fields>
        <Divider />
        <Toggle label={t('CustomShading')} value={!!entry.Shading} change={enabled => update({ Shading: enabled ? copyShading(style) : null })} />
        {entry.Shading && <ShadingFields value={entry.Shading} change={patch => update({ Shading: { ...entry.Shading!, ...patch } })} />}
        <Divider />
        <Choice label={t('Description')} value={entry.DescriptionMode} options={[ 'Auto', 'Custom', 'Hidden' ]} change={DescriptionMode => update({ DescriptionMode })} />
        {entry.DescriptionMode === 'Custom' && <TextField label={t('Description')} multiline minRows={2} value={entry.Description}
            slotProps={{ htmlInput: { maxLength: 3000 } }} onChange={e => update({ Description: e.target.value })} />}
        <Fields>
            <Toggle label={t('Play')} value={entry.ShowPlay} change={ShowPlay => update({ ShowPlay })} />
            <TextField size='small' label={t('Play')} value={entry.PlayLabel} slotProps={{ htmlInput: { maxLength: 100 } }} onChange={e => update({ PlayLabel: e.target.value })} />
            <Toggle label={t('Info')} value={entry.ShowInfo} change={ShowInfo => update({ ShowInfo })} />
            <TextField size='small' label={t('Info')} value={entry.InfoLabel} slotProps={{ htmlInput: { maxLength: 100 } }} onChange={e => update({ InfoLabel: e.target.value })} />
        </Fields>
        <Divider />
        <Typography variant='h6'>{t('Badges')} · {badges.length}/2</Typography>
        {badges.map((badge, i) => <BadgeEditor key={i === 0 ? 'first' : 'second'} badge={badge}
            change={patch => update({ Badges: badges.map((b, j) => i === j ? { ...b, ...patch } : b) })}
            remove={() => update({ Badges: badges.filter((_, j) => i !== j) })} />)}
        {badges.length < 2 && <Button variant='outlined' onClick={() => update({ Badges: [ ...badges, { ...defaultBadge, Text: t('New') } ] })}>
            + {t('AddBadge')}
        </Button>}
    </Stack>;
}
/* eslint-enable react/jsx-no-bind */

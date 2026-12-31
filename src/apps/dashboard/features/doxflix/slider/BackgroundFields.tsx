/* eslint-disable react/jsx-no-bind -- Field callbacks capture the current draft. */
import React from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import type { Shading, SliderEntry, SliderStyle, VideoFrame } from 'components/doxflixSlider/model';
import { t } from 'components/doxflixSlider/strings';
import { Choice, Color, Fields, Range, Toggle } from './Fields';

function FrameFields({ frame, update, entry }: Readonly<{
    frame: VideoFrame
    update: (frame: VideoFrame) => void
    entry?: SliderEntry
}>) {
    const follow = frame.X == null && frame.Y == null;
    return <Stack spacing={2}>
        <Fields>
            <Choice label={t('Fit')} options={[ 'Cover', 'Contain' ]} value={frame.Fit}
                change={Fit => update({ ...frame, Fit })} />
            {frame.Fit === 'Cover' && <Range label={t('Zoom')} min={100} max={300} value={frame.Zoom}
                change={Zoom => update({ ...frame, Zoom })} />}
        </Fields>
        <Toggle label={t('FollowImage')} value={follow} change={inherit => update({
            ...frame, X: inherit ? null : entry?.X ?? 50, Y: inherit ? null : entry?.Y ?? 50
        })} />
        {!follow && <Fields>
            <Range label={t('X')} value={frame.X ?? entry?.X ?? 50} min={0} max={100} change={X => update({ ...frame, X })} />
            <Range label={t('Y')} value={frame.Y ?? entry?.Y ?? 50} min={0} max={100} change={Y => update({ ...frame, Y })} />
        </Fields>}
    </Stack>;
}

type FrameProps = {
    style: SliderStyle
    entry?: SliderEntry
    change: (frame: VideoFrame) => void
    inherit?: () => void
    changeMobile: (frame: VideoFrame | null) => void
};

export function VideoFields({ style, entry, change, inherit, changeMobile }: Readonly<FrameProps>) {
    const frame = entry ? entry.VideoFrame : style.VideoFrame;
    const mobile = entry ? entry.MobileVideoFrame : style.MobileVideoFrame;
    return <Stack spacing={2}>
        <Typography variant='h6'>{t('VideoFrame')}</Typography>
        <Typography variant='caption'>{t('FrameHelp')}</Typography>
        {entry && <Toggle label={t('CustomFrame')} value={!!frame} change={enabled => {
            if (enabled) change(style.VideoFrame);
            else inherit?.();
        }} />}
        {frame && <FrameFields frame={frame} update={change} entry={entry} />}
        <Toggle label={t('MobileFrame')} value={!!mobile} change={enabled =>
            changeMobile(enabled ? (entry?.VideoFrame ?? style.MobileVideoFrame ?? style.VideoFrame) : null)} />
        {mobile && <FrameFields frame={mobile} update={changeMobile} entry={entry} />}
    </Stack>;
}

// Copy just the background settings when detaching an entry from the global style.
export function copyShading(style: SliderStyle): Shading {
    const { Shade, Darkness, Gradient, ShowGradient, GradientSide, Solid, BottomShadow, BottomDarkness, BottomExtent } = style;
    return { Shade, Darkness, Gradient, ShowGradient, GradientSide, Solid, BottomShadow, BottomDarkness, BottomExtent };
}

export function ShadingFields({ value, change }: Readonly<{ value: Shading, change: (patch: Partial<Shading>) => void }>) {
    return <Stack spacing={2}>
        <Toggle label={t('ShowGradient')} value={value.ShowGradient} change={ShowGradient => change({ ShowGradient })} />
        {value.ShowGradient && <>
            <Fields>
                <Color label={t('Shade')} value={value.Shade} change={Shade => change({ Shade })} />
                <Choice label={t('GradientSide')} options={[ 'Auto', 'Left', 'Right', 'Bottom' ]} value={value.GradientSide}
                    change={GradientSide => change({ GradientSide })} />
            </Fields>
            <Fields>
                <Range label={t('Darkness')} value={value.Darkness} min={0} max={100} change={Darkness => change({ Darkness })} />
                <Range label={t('Solid')} value={value.Solid} min={0} max={100} change={Solid => change({ Solid })} />
                <Range label={t('Gradient')} value={value.Gradient} min={20} max={100} change={Gradient => change({ Gradient })} />
            </Fields>
        </>}
        <Toggle label={t('BottomShadow')} value={value.BottomShadow} change={BottomShadow => change({ BottomShadow })} />
        {value.BottomShadow && <Fields>
            <Range label={t('BottomDarkness')} value={value.BottomDarkness} min={0} max={100}
                change={BottomDarkness => change({ BottomDarkness })} />
            <Range label={t('BottomExtent')} value={value.BottomExtent} min={0} max={100}
                change={BottomExtent => change({ BottomExtent })} />
        </Fields>}
    </Stack>;
}
/* eslint-enable react/jsx-no-bind */

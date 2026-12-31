/* eslint-disable react/jsx-no-bind -- Field callbacks capture the current draft and field name. */
import React from 'react';
import Button from '@mui/material/Button';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { defaultStyle, type SliderConfiguration, type SliderStyle } from 'components/doxflixSlider/model';
import { t, type TextKey } from 'components/doxflixSlider/strings';
import { Choice, Color, Fields, Range, Toggle, shapes } from './Fields';
import { ShadingFields, VideoFields } from './BackgroundFields';

export interface SettingsProps {
    config: SliderConfiguration
    update: (patch: Partial<SliderConfiguration>) => void
}

export const devices = [ 'Desktop', 'Tablet', 'Mobile', 'Tv' ] as const;

export function Behavior({ config, update }: Readonly<SettingsProps>) {
    const toggle = (key: 'Autoplay' | 'Muted' | 'Loop' | 'Random' | 'PauseOnHover' | typeof devices[number]) =>
        <Toggle key={key} label={t(key)} value={config[key]} change={value => update({ [key]: value })} />;
    return <Stack spacing={2}>
        <Fields>
            <Choice label={t('Advance')} options={[ 'Content', 'Interval', 'Manual' ]} value={config.Advance} change={Advance => update({ Advance })} />
            <Range label={t('Seconds')} value={config.Seconds} min={1} max={600} change={Seconds => update({ Seconds })} />
        </Fields>
        <Fields>
            <Choice label={t('VideoLayout')} options={[ 'Auto', 'Inset', 'Full' ]} value={config.VideoLayout} change={VideoLayout => update({ VideoLayout })} />
            {toggle('Autoplay')}{toggle('Muted')}
        </Fields>
        {config.Advance === 'Manual' && <Typography variant='caption'>{t('ManualHelp')}</Typography>}
        <Fields>
            {toggle('Loop')}{toggle('Random')}{toggle('PauseOnHover')}
        </Fields>
        <Typography variant='h6'>{t('Devices')}</Typography>
        <Fields>{devices.map(toggle)}</Fields>
    </Stack>;
}

export function Appearance({ config: { Style: style }, update }: Readonly<SettingsProps>) {
    const set = (patch: Partial<SliderStyle>) => update({ Style: { ...style, ...patch } });
    const color = (key: 'Accent' | 'TextColor' | 'Highlight' | 'ButtonText' | 'ControlColor') =>
        <Color label={t(key)} value={style[key]} change={value => set({ [key]: value, Profile: 'Custom' })} />;
    const range = (key: keyof SliderStyle, min: number, max: number, label?: string) =>
        <Range key={key} label={label || t(key as TextKey)} value={Number(style[key])} min={min} max={max} change={value => set({ [key]: value })} />;
    const panoramic = style.Layout === 'Panoramic';
    const toggle = (key: 'Icons' | 'Controls' | 'Times' | 'Progress' | 'ShowThumbnails' | 'ShowCarouselProgress') =>
        <Toggle label={t(key)} value={style[key]} change={value => set({ [key]: value })} />;
    return <Stack spacing={2.5}>
        <Typography variant='h6'>{t('SliderLayout')}</Typography>
        <ToggleButtonGroup exclusive fullWidth value={style.Layout} aria-label={t('SliderLayout')}
            onChange={(_, Layout: SliderStyle['Layout'] | null) => Layout && set({ Layout })}>
            {([ 'Panoramic', 'Cinematic' ] as const).map(layout =>
                <ToggleButton key={layout} value={layout} color='primary' sx={{ flexDirection: 'column', textTransform: 'none' }}>
                    <svg width='100%' height='54' viewBox='0 0 160 54' fill='currentColor' aria-hidden='true'>
                        <rect x='2' y='3' width='156' height='48' rx={layout === 'Cinematic' ? 6 : 0} fillOpacity='.1' stroke='currentColor' />
                        <path d='M10 12h42v5H10zM10 21h55v2H10zM10 27h21v6H10z' />
                        {layout === 'Cinematic' ? <path d='M10 38h32v8H10zM46 38h32v8H46zM82 38h32v8H82zM118 38h32v8H118z' /> :
                            <path d='M135 23l-4 4 4 4m9-8 4 4-4 4M10 43h140' fill='none' stroke='currentColor' strokeWidth='2' />}
                    </svg>
                    {t(layout)}
                </ToggleButton>)}
        </ToggleButtonGroup>
        <Fields>
            <Choice label={t('Profile')} options={[ 'Doxflix', 'Theme', 'Custom' ]} value={style.Profile}
                change={Profile => set(Profile === 'Doxflix' ? { ...defaultStyle, Layout: style.Layout,
                    ShowThumbnails: style.ShowThumbnails, ShowCarouselProgress: style.ShowCarouselProgress } : { Profile })} />
            <Button onClick={() => set(defaultStyle)}>{t('Reset')}</Button>
        </Fields>
        <Fields>{color('Accent')}{color('TextColor')}{color('ControlColor')}</Fields>
        <Typography variant='h6'>{t('Shading')}</Typography>
        <ShadingFields value={style} change={patch => set(patch.Shade ? { ...patch, Profile: 'Custom' } : patch)} />
        <VideoFields style={style} change={VideoFrame => set({ VideoFrame })} changeMobile={MobileVideoFrame => set({ MobileVideoFrame })} />
        <Typography variant='h6'>{t('Layout')}</Typography>
        <Fields>
            {devices.map((d, i) => range(`${d}Height`, [ 25, 30, 35, 30 ][i], d === 'Mobile' ? 90 : 85, t(d) + ' · ' + t('Height')))}
            {range('Margin', 1, 12)}{range('Width', 24, 55)}
        </Fields>
        <Typography variant='h6'>{t('Details')}</Typography>
        <Fields>
            {range('LogoWidth', 100, 650)}{range('LogoHeight', 36, 180)}
            {range('FontSize', 12, 26)}{range('Lines', 1, 6)}
            <Choice label={t('Alignment')} options={[ 'Left', 'Center', 'Right' ]} value={style.Alignment} change={Alignment => set({ Alignment })} />
        </Fields>
        <Typography variant='h6'>{t('Buttons')}</Typography>
        <Fields>
            <Choice label={t('Shape')} options={shapes} value={style.ButtonShape} change={ButtonShape => set({ ButtonShape })} />
            {color('ButtonText')}{toggle('Icons')}
            {range('ButtonSize', 12, 24, t('Size'))}{range('ButtonBorder', 0, 5, t('Thickness'))}
        </Fields>
        <Typography variant='h6'>{t('Thumbnails')}</Typography>
        {panoramic && toggle('ShowThumbnails')}
        {(!panoramic || style.ShowThumbnails) && <Fields>
            {panoramic && <Choice label={t('Side')} options={[ 'Left', 'Right' ]} value={style.Side} change={Side => set({ Side })} />}
            {color('Highlight')}{range('Thumbnails', 1, 8)}{panoramic && range('ThumbWidth', 80, 200)}{range('Gap', 4, 26)}
        </Fields>}
        <Typography variant='h6'>{t('VideoControls')}</Typography>
        <Fields>{toggle('Controls')}{toggle('Times')}{toggle('Progress')}</Fields>
        {toggle('ShowCarouselProgress')}
        <Fields>
            <Choice label={t('Transition')} options={[ 'Fade', 'Slide', 'None' ]} value={style.Transition} change={Transition => set({ Transition })} />
            {range('TransitionMs', 0, 2000)}
        </Fields>
    </Stack>;
}
/* eslint-enable react/jsx-no-bind */

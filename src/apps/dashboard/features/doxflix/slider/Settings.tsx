/* eslint-disable react/jsx-no-bind -- Field callbacks capture the current draft and field name. */
import React from 'react';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { defaultStyle, type SliderConfiguration, type SliderStyle } from 'components/doxflixSlider/model';
import { t, type TextKey } from 'components/doxflixSlider/strings';
import { Choice, Color, Fields, Range, Toggle, shapes } from './Fields';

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
            {toggle('Autoplay')}{toggle('Muted')}{toggle('Loop')}{toggle('Random')}{toggle('PauseOnHover')}
        </Fields>
        <Typography variant='h6'>{t('Devices')}</Typography>
        <Fields>{devices.map(toggle)}</Fields>
    </Stack>;
}

export function Appearance({ config: { Style: style }, update }: Readonly<SettingsProps>) {
    const set = (patch: Partial<SliderStyle>) => update({ Style: { ...style, ...patch } });
    const color = (key: 'Accent' | 'TextColor' | 'Shade' | 'Highlight' | 'ButtonText' | 'ControlColor') =>
        <Color label={t(key)} value={style[key]} change={value => set({ [key]: value, Profile: 'Custom' })} />;
    const range = (key: keyof SliderStyle, min: number, max: number, label?: string) =>
        <Range key={key} label={label || t(key as TextKey)} value={Number(style[key])} min={min} max={max} change={value => set({ [key]: value })} />;
    const toggle = (key: 'Icons' | 'Controls' | 'Times' | 'Progress') =>
        <Toggle label={t(key)} value={style[key]} change={value => set({ [key]: value })} />;
    return <Stack spacing={2.5}>
        <Fields>
            <Choice label={t('Profile')} options={[ 'Doxflix', 'Theme', 'Custom' ]} value={style.Profile}
                change={Profile => set(Profile === 'Doxflix' ? defaultStyle : { Profile })} />
            <Button onClick={() => set(defaultStyle)}>{t('Reset')}</Button>
        </Fields>
        <Fields>{color('Accent')}{color('TextColor')}{color('Shade')}{color('ControlColor')}</Fields>
        <Fields>{range('Darkness', 0, 100)}{range('Gradient', 20, 100)}</Fields>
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
        <Fields>
            <Choice label={t('Side')} options={[ 'Left', 'Right' ]} value={style.Side} change={Side => set({ Side })} />
            {color('Highlight')}{range('Thumbnails', 1, 8)}{range('ThumbWidth', 80, 200)}{range('Gap', 4, 26)}
        </Fields>
        <Fields>{toggle('Controls')}{toggle('Times')}{toggle('Progress')}</Fields>
        <Fields>
            <Choice label={t('Transition')} options={[ 'Fade', 'Slide', 'None' ]} value={style.Transition} change={Transition => set({ Transition })} />
            {range('TransitionMs', 0, 2000)}
        </Fields>
    </Stack>;
}
/* eslint-enable react/jsx-no-bind */

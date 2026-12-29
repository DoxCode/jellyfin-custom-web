/* eslint-disable react/jsx-no-bind -- Field callbacks capture the current draft and field name. */
import React from 'react';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { t, type TextKey } from 'components/doxflixSlider/strings';

export const shapes = [ 'Bevel', 'Square', 'Rounded', 'Pill' ] as const;

export function Fields({ children }: Readonly<React.PropsWithChildren>) {
    return <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 2, alignItems: 'center' }}>{children}</Box>;
}

export function Choice<T extends string>({ label, value, options, change }: Readonly<{
    label: string
    value: T
    options: ReadonlyArray<T & TextKey>
    change: (value: T) => void
}>) {
    return <TextField fullWidth select size='small' label={label} value={value} onChange={event => change(event.target.value as T)}>
        {options.map(option => <MenuItem key={option} value={option}>{t(option)}</MenuItem>)}
    </TextField>;
}

export function Toggle({ label, value, change }: Readonly<{ label: string, value: boolean, change: (value: boolean) => void }>) {
    return <FormControlLabel label={label} control={<Switch checked={value} onChange={(_, checked) => change(checked)} />} />;
}

export function Color({ label, value, change }: Readonly<{ label: string, value: string, change: (value: string) => void }>) {
    return <TextField fullWidth size='small' type='color' label={label} value={value}
        onChange={event => change(event.target.value)} slotProps={{ htmlInput: { style: { cursor: 'pointer' } } }} />;
}

export function Range({ label, value, min, max, change }: Readonly<{
    label: string, value: number, min: number, max: number, change: (value: number) => void
}>) {
    return <Stack sx={{ px: 1 }}>
        <Typography variant='body2'>{label} · <strong>{value}</strong></Typography>
        <Slider size='small' aria-label={label} valueLabelDisplay='auto' min={min} max={max} value={value}
            onChange={(_, next) => change(Number(next))} />
    </Stack>;
}
/* eslint-enable react/jsx-no-bind */

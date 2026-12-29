import ResizeObserver from 'resize-observer-polyfill';
import React, { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

import { findTitle, type Library } from 'components/doxflixSlider/api';
import type { Device } from 'components/doxflixSlider/logic';
import type { SliderConfiguration } from 'components/doxflixSlider/model';
import Slider from 'components/doxflixSlider/Slider';
import { t } from 'components/doxflixSlider/strings';
import { Toggle } from './Fields';
import { devices } from './Settings';

const screens = { Desktop: [ 1600, 900 ], Tablet: [ 900, 1024 ], Mobile: [ 395, 844 ], Tv: [ 1920, 1080 ] };

export default function Preview({ config, library, selected }: Readonly<{
    config: SliderConfiguration, library: Library, selected: number
}>) {
    const [ simulate, setSimulate ] = useState(false);
    const [ device, setDevice ] = useState<Device>('Desktop');
    const [ width, height ] = screens[device];
    const host = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const [ dimensions, setDimensions ] = useState([ 1, 200 ]);
    const slides = config.Entries.filter((entry, index) => (entry.Enabled || (!simulate && index === selected)) && findTitle(library, entry));
    const selection = Math.max(0, slides.indexOf(config.Entries[selected]));
    useEffect(() => {
        const node = host.current;
        const content = frame.current;
        if (!node || !content) return;
        const resize = () => {
            const size = content.offsetHeight;
            const ratio = Math.min(1, node.clientWidth / width, window.innerHeight * 0.39 / Math.max(1, size));
            setDimensions([ ratio, size * ratio ]);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(node);
        observer.observe(content);
        window.addEventListener('resize', resize);
        resize();
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', resize);
        };
    }, [ width ]);
    const switchDevice = useCallback((_: React.MouseEvent<HTMLElement>, value: Device | null) => {
        if (value) setDevice(value);
    }, []);
    return <Box component='section' aria-label={t('Preview')} sx={{ position: 'sticky', top: 48, zIndex: 2, py: 1, bgcolor: 'background.default' }}>
        <Stack direction='row' alignItems='center' justifyContent='space-between' flexWrap='wrap' gap={1} mb={1}>
            <Toggle label={t('Simulate')} value={simulate} change={setSimulate} />
            <ToggleButtonGroup size='small' exclusive value={device} onChange={switchDevice}>
                {devices.map(d => <ToggleButton key={d} value={d} sx={{ fontSize: 12, textTransform: 'none' }}>{t(d)}</ToggleButton>)}
            </ToggleButtonGroup>
        </Stack>
        <Box ref={host} sx={{ display: 'flex', justifyContent: 'center', overflow: 'hidden', borderRadius: 2, bgcolor: '#090c12',
            height: slides.length ? dimensions[1] : 100 }}>
            <div ref={frame} style={{ width, flexShrink: 0, alignSelf: 'flex-start', transform: 'scale(' + dimensions[0] + ')', transformOrigin: 'top center', '--dfx-screen': height + 'px' } as CSSProperties}>
                {slides.length > 0 && <Slider config={{ ...config, Entries: slides }} library={library} device={device} preview pinned={!simulate} selection={selection} />}
            </div>
            {!slides.length && <Typography sx={{ position: 'absolute', alignSelf: 'center', color: '#ccc', textAlign: 'center' }}>{t('Empty')}</Typography>}
        </Box>
    </Box>;
}

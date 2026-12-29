import React, { useEffect, useState } from 'react';

import { useApi } from 'hooks/useApi';
import layoutManager from 'components/layoutManager';
import { newController, readSlider, titles, findTitle, type Library } from './api';
import { ordered, type Device } from './logic';
import type { SliderConfiguration } from './model';
import Slider from './Slider';

function currentDevice(): Device {
    if (layoutManager.tv) return 'Tv';
    if (window.innerWidth < 680) return 'Mobile';
    return window.innerWidth < 1100 ? 'Tablet' : 'Desktop';
}

export default function HomeSlider() {
    const { api, user } = useApi();
    const [ device, setDevice ] = useState(currentDevice);
    const [ data, setData ] = useState<{ config: SliderConfiguration, library: Library, owner: string }>();
    const owner = api?.basePath + '/' + user?.Id;

    useEffect(() => {
        const resize = () => setDevice(currentDevice());
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    useEffect(() => {
        if (!api || !user?.Id) return;
        const id = user.Id;
        const controller = newController();
        const signal = controller.signal;
        setData(undefined);
        // Keep per-user results out of the persistent query cache, including on logout.
        readSlider(api, false, signal).then(async config => {
            if (!config.Enabled || !config[device]) return;
            const library = await titles(api, id, config.Entries.map(e => e.ItemId), signal);
            config.Entries = ordered(config.Entries, config.Random).filter(e => findTitle(library, e));
            if (!signal.aborted) setData({ config, library, owner });
        }).catch(() => {
            // Older servers do not expose Doxflix routes. Home must still render normally.
        });
        return () => controller.abort();
    }, [ api, device, owner, user?.Id ]);

    if (!data || data.owner !== owner || !data.config.Entries.length) return null;
    return <Slider config={data.config} library={data.library} device={device} />;
}

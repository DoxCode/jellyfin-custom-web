import classNames from 'classnames';
import { useLayoutEffect, useState } from 'react';
import ResizeObserver from 'resize-observer-polyfill';

import { videoLayout, type Device } from './logic';
import type { SliderConfiguration } from './model';
import type { SlideState } from './useSlides';

export function youtubePlacement(width: number, height: number, stage: number, sideBySide: boolean) {
    // Never crop an iframe or draw over the player controls.
    if (width < 200 || height < 200) return 'dialog';
    const minimum = sideBySide ? 224 : 310;
    return stage < minimum ? 'alone' : 'inline';
}

function railSize(width: number, height: number, horizontal: boolean, cinematic: boolean) {
    const maxHeight = cinematic ? 116 : 70;
    const minWidth = cinematic ? 180 : 72;
    const limit = horizontal ? (width - 100) / minWidth : (height - 100) / 42;
    return {
        railHeight: horizontal ? Math.min(maxHeight, Math.round(height * 0.26)) : 0,
        limit: Math.max(1, Math.floor(limit))
    };
}

export default function useSliderLayout(config: SliderConfiguration, state: SlideState, device: Device) {
    const { root, entry, playing, youtube, fullscreen, dialog, slides } = state;
    const [ size, setSize ] = useState({ width: 0, height: 0 });
    useLayoutEffect(() => {
        const node = root.current;
        if (!node) return;
        const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        measure();
        return () => observer.disconnect();
    }, [ root ]);

    const { width, height } = size;
    const style = config.Style;
    const cinematic = style.Layout === 'Cinematic';
    const mobile = device === 'Mobile' || width < 600;
    const horizontal = cinematic || mobile;
    const thumbs = cinematic || style.ShowThumbnails;
    const navigation = slides.length > 1 && !fullscreen;
    const { railHeight, limit } = railSize(width, height, navigation && horizontal && thumbs, cinematic);
    const stage = height - railHeight;
    const count = thumbs ? Math.min(slides.length, style.Thumbnails, limit) : 0;
    const inset = videoLayout(config, entry) === 'Inset' && !fullscreen;
    const sideBySide = inset && !mobile;
    const placement = youtubePlacement(width, height, stage, sideBySide);
    const needsDialog = youtube && !!width && placement === 'dialog';
    const embed = youtube && playing && !needsDialog && !dialog;
    const videoOnly = embed && placement === 'alone';
    const split = playing && !videoOnly && !needsDialog && (embed || inset);
    const classes = classNames('dfx-slider', 'dfx-' + device, 'dfx-' + style.Layout, 'dfx-side-' + style.Side, {
        'dfx-bottom': !!railHeight,
        'dfx-side': !railHeight,
        'dfx-arrows': !thumbs,
        'dfx-tight': stage < 330,
        'dfx-short': stage < 240,
        'dfx-compact': stage < 175,
        'dfx-narrow': mobile,
        'dfx-stacked': split && !sideBySide,
        'dfx-inset': split && sideBySide,
        'dfx-videoOnly': videoOnly,
        'dfx-expanded': fullscreen
    });
    return { classes, cinematic, horizontal, count, railHeight, needsDialog, videoOnly, navigation, embed };
}

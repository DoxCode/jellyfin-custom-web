import classNames from 'classnames';
import { useLayoutEffect, useState } from 'react';
import ResizeObserver from 'resize-observer-polyfill';

import { videoLayout, type Device } from './logic';
import type { SliderConfiguration } from './model';
import type { SlideState } from './useSlides';

export function youtubePlacement(width: number, height: number, sideBySide: boolean) {
    // Inset mode reserves the details column or two compact rows on mobile.
    const playerWidth = sideBySide ? width * 0.51 : width;
    const playerHeight = sideBySide ? height : height - 96;
    return playerWidth >= 200 && playerHeight >= 200 ? 'inline' : 'dialog';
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
    const [ size, setSize ] = useState({ width: 0, height: 0, sceneWidth: 0, sceneHeight: 0 });
    useLayoutEffect(() => {
        const node = root.current;
        const scene = node?.querySelector<HTMLElement>('.dfx-scene');
        if (!node || !scene) return;
        const measure = () => setSize({
            width: node.clientWidth, height: node.clientHeight,
            sceneWidth: scene.clientWidth, sceneHeight: scene.clientHeight
        });
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        observer.observe(scene);
        measure();
        return () => observer.disconnect();
    }, [ root, state.key ]);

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
    const full = videoLayout(config, entry) === 'Full';
    const placement = youtubePlacement(size.sceneWidth, size.sceneHeight, !mobile);
    const needsDialog = youtube && !full && !!width && placement === 'dialog';
    const embed = youtube && playing && !!width && !needsDialog && !dialog;
    const split = !full && !fullscreen && (youtube ? embed : playing);
    const classes = classNames('dfx-slider', 'dfx-' + device, 'dfx-' + style.Layout, 'dfx-side-' + style.Side, {
        'dfx-bottom': !!railHeight,
        'dfx-side': !railHeight,
        'dfx-arrows': !thumbs,
        'dfx-tight': stage < 330,
        'dfx-short': stage < 240,
        'dfx-compact': stage < 175,
        'dfx-narrow': mobile,
        'dfx-stacked': split && mobile,
        'dfx-inset': split && !mobile,
        'dfx-expanded': fullscreen
    });
    const youtubeBackground = youtube && full && !dialog;
    const showControls = playing && (!youtube || youtubeBackground);
    // Keep the baseline of the details identical when the next slide has video controls.
    const reserveControls = !showControls && (!mobile || entry.Media === 'Image' || full) && slides.some(slide =>
        slide.Media !== 'Image' && videoLayout(config, slide) === 'Full');
    return {
        classes, cinematic, horizontal, count, railHeight, needsDialog, navigation, embed, mobile,
        youtubeBackground, showControls, reserveControls, width, height
    };
}

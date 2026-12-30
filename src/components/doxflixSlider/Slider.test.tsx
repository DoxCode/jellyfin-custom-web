import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { defaultConfiguration, defaultEntry, defaultStyle } from './model';
import Slider from './Slider';
import { youtubePlacement } from './useSliderLayout';

vi.mock('hooks/useApi', () => ({ useApi: () => ({ api: {} }) }));
vi.mock('components/playback/playbackmanager', () => ({ playbackManager: {} }));
vi.mock('components/router/appRouter', () => ({ appRouter: {} }));
vi.mock('./useVisibility', () => ({ default: () => true }));
vi.mock('./strings', () => ({ t: (key: string) => key }));
vi.mock('./Trailer', () => ({ default: () => <video muted /> }));

const library = { a: { Name: 'One' }, b: { Name: 'Two' } };
const image = { ...defaultEntry, ItemId: 'a' };
const trailer = { ...defaultEntry, ItemId: 'b', Media: 'Local' as const, Trailer: 'extra' };
const config = { ...defaultConfiguration, Entries: [ image, trailer ], Seconds: 2 };
const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

it('keeps the fixed height and separates carousel timing from video controls', () => {
    const Style = { ...defaultStyle, ShowThumbnails: false };
    act(() => root.render(<Slider config={{ ...config, Style }} device='Desktop' library={library} />));
    const slider = host.querySelector('section');
    expect(slider?.style.getPropertyValue('--dfx-height')).toBe('37vh');
    expect(host.querySelector('.dfx-thumb')).toBeNull();
    expect(host.querySelector('.dfx-progress')).toBeTruthy();
    expect(host.querySelector('.dfx-controls')).toBeNull();
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="PauseCarousel"]')?.click());
    act(() => {
        vi.advanceTimersByTime(2500);
    });
    expect(host.querySelector('video')).toBeNull();
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="ResumeCarousel"]')?.click());
    act(() => {
        vi.advanceTimersByTime(2100);
    });
    expect(host.querySelector('video')).toBeTruthy();
    expect(host.querySelector('.dfx-controls')).toBeTruthy();
    expect(slider?.style.getPropertyValue('--dfx-height')).toBe('37vh');
});

it('offers manual trailer playback independently of title playback', () => {
    const Style = { ...defaultStyle, Layout: 'Cinematic' as const, ShowCarouselProgress: false };
    act(() => root.render(<Slider config={{ ...config, Style, Autoplay: false }} selection={1} device='Mobile' library={library} />));
    expect(host.querySelector('.dfx-progress')).toBeNull();
    expect(host.querySelector('.dfx-caption')?.textContent).toBe('02Two');
    expect(host.querySelector('video')).toBeNull();
    const play = Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'PlayTrailer');
    act(() => play?.click());
    expect(host.querySelector('video')).toBeTruthy();
});

it('prioritizes the YouTube player when space is limited', () => {
    expect(youtubePlacement(900, 440, 340, false)).toBe('inline');
    expect(youtubePlacement(900, 300, 240, true)).toBe('inline');
    expect(youtubePlacement(400, 300, 240, false)).toBe('alone');
    expect(youtubePlacement(400, 190, 130, true)).toBe('dialog');
});

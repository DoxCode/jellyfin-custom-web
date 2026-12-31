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
    expect(host.querySelector('.dfx-controlsSpace')).toBeTruthy();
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

it('waits for a click in a short YouTube slide and keeps both actions and navigation', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(240);
    const youtube = { ...trailer, Media: 'YouTube' as const, Trailer: 'abc_DEF-123', VideoLayout: 'Inset' as const };
    try {
        act(() => root.render(<Slider config={{ ...config, Entries: [ youtube, image ] }} device='Mobile' library={library} />));
        const actions = () => Array.from(host.querySelectorAll('.dfx-label')).map(node => node.textContent);
        expect(actions()).toEqual([ 'Play', 'PlayTrailer', 'Info' ]);
        expect(host.querySelector('.dfx-rail')).toBeTruthy();
        expect(document.querySelector('dialog')).toBeNull();
        act(() => host.querySelectorAll<HTMLButtonElement>('.dfx-action')[1].click());
        expect(document.querySelector('dialog video')).toBeTruthy();
        act(() => document.querySelector<HTMLButtonElement>('dialog button')?.click());
        expect(document.querySelector('dialog')).toBeNull();
        expect(actions()).toEqual([ 'Play', 'PlayTrailer', 'Info' ]);
    } finally {
        width.mockRestore();
        height.mockRestore();
    }
});

it('preserves explicit title actions during autoplay', () => {
    const youtube = { ...trailer, Media: 'YouTube' as const, Trailer: 'abc_DEF-123' };
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(320);
    try {
        for (const entry of [ youtube, trailer, { ...trailer, ShowInfo: false }, { ...youtube, ShowPlay: false } ]) {
            act(() => root.render(<Slider config={{ ...config, Entries: [ entry, image ] }} device='Desktop' library={library} />));
            expect(host.querySelector('video')).toBeTruthy();
            expect(host.textContent?.includes('Play')).toBe(entry.ShowPlay);
            expect(host.textContent?.includes('Info')).toBe(entry.ShowInfo);
        }
    } finally {
        width.mockRestore();
        height.mockRestore();
    }
});

it('uses the entire slider behind the details for full YouTube playback', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1280);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(240);
    const entry = {
        ...trailer, Media: 'YouTube' as const, Trailer: 'abc_DEF-123', DescriptionMode: 'Custom' as const,
        Description: 'Keep this description', X: 30, Y: 80
    };
    try {
        const full = { ...config, Entries: [ entry, image ], VideoLayout: 'Full' as const };
        act(() => root.render(<Slider config={full} device='Desktop' library={library} />));
        const slider = host.querySelector('section');
        const video = host.querySelector('video');
        expect(video).toBeTruthy();
        expect(slider?.classList.contains('dfx-stacked')).toBe(false);
        expect(slider?.classList.contains('dfx-inset')).toBe(false);
        expect(host.querySelector('.dfx-description')?.textContent).toBe(entry.Description);
        expect(host.querySelectorAll('.dfx-action')).toHaveLength(2);
        expect(host.querySelector('.dfx-controls')).toBeTruthy();
        expect(slider?.style.getPropertyValue('--dfx-player-height')).toBe('720px');
        const Style = { ...defaultStyle, VideoFrame: { ...defaultStyle.VideoFrame, Zoom: 150 } };
        act(() => root.render(<Slider config={{ ...full, Style }} device='Desktop' library={library} />));
        expect(host.querySelector('video')).toBe(video);
        expect(slider?.style.getPropertyValue('--dfx-player-height')).toBe('1080px');
        expect(slider?.style.getPropertyValue('--dfx-x')).toBe('30%');
        expect(slider?.style.getPropertyValue('--dfx-y')).toBe('80%');
        const inset = { ...entry, VideoLayout: 'Inset' as const };
        act(() => root.render(<Slider config={{ ...full, Entries: [ inset, entry ] }} device='Desktop' library={library} />));
        expect(slider?.classList.contains('dfx-inset')).toBe(true);
        expect(host.querySelector('.dfx-controlsSpace')).toBeTruthy();
        expect(host.querySelector('.dfx-description')?.textContent).toBe(entry.Description);
    } finally {
        width.mockRestore();
        height.mockRestore();
    }
});

it('reserves the details and buttons before embedding YouTube in a box', () => {
    expect(youtubePlacement(200, 296, false)).toBe('inline');
    expect(youtubePlacement(400, 200, true)).toBe('inline');
    expect(youtubePlacement(400, 295, false)).toBe('dialog');
    expect(youtubePlacement(400, 190, true)).toBe('dialog');
    expect(youtubePlacement(390, 350, true)).toBe('dialog');
});

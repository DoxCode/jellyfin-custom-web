import React, { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

import { useApi } from 'hooks/useApi';
import { background, findTitle, picture, thumbnail, type Library } from './api';
import { interval, time, validEntry, type Device } from './logic';
import type { SliderConfiguration } from './model';
import SlideDetails, { icon } from './SlideDetails';
import Trailer from './Trailer';
import useVisibility from './useVisibility';
import { t } from './strings';

import './slider.scss';

interface Props {
    config: SliderConfiguration
    library: Library
    device: Device
    preview?: boolean
    pinned?: boolean
    selection?: number
}

function useSlides(config: SliderConfiguration, selection: number, preview: boolean, pinned: boolean) {
    const [ index, setIndex ] = useState(selection);
    const [ cycle, setCycle ] = useState(0);
    const [ paused, setPaused ] = useState(false);
    const [ hover, setHover ] = useState(false);
    const [ focus, setFocus ] = useState(false);
    const [ started, setStarted ] = useState(false);
    const [ failed, setFailed ] = useState(false);
    const [ muted, setMuted ] = useState(config.Muted);
    const [ elapsed, setElapsed ] = useState(0);
    const [ duration, setDuration ] = useState(0);
    const [ position, setPosition ] = useState(0);
    const root = useRef<HTMLElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const visible = useVisibility(root);
    const slides = config.Entries;
    const active = index < slides.length ? index : 0;
    const entry = slides[active];
    const youtube = entry?.Media === 'YouTube';
    const canPlay = entry.Media !== 'Image' && validEntry(entry) && !failed;
    const automatic = config.Advance !== 'Manual' && config.Autoplay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasVideo = canPlay && (started || automatic);
    const seconds = pinned ? 0 : interval(config, entry, hasVideo);
    const waiting = !visible || paused;
    const hold = pinned || (!preview && config.PauseOnHover && (focus || hover));
    const count = Math.min(slides.length, config.Style.Thumbnails);
    const key = [ active, entry?.ItemId, entry?.Media, entry?.Trailer, cycle ].join('-');

    const select = useCallback((i: number) => {
        setIndex(i);
        setCycle(c => c + 1);
        setPaused(false);
        setElapsed(0);
        setStarted(false);
        setFailed(false);
        setDuration(0);
        setPosition(0);
    }, []);
    const selected = slides[selection];
    useEffect(() => {
        if (pinned && selected) setIndex(selection);
    }, [ pinned, selected, selection ]);
    useEffect(() => {
        if (!pinned && preview) select(selection);
    }, [ pinned, preview, selection, select ]);
    useEffect(() => setMuted(config.Muted), [ config.Muted ]);
    useEffect(() => {
        setPaused(false);
        setFailed(false);
        setStarted(false);
        setElapsed(0);
        setDuration(0);
        setPosition(0);
    }, [ key ]);

    const advance = useCallback(() => {
        if (active + 1 < slides.length) select(active + 1);
        else if (config.Loop && slides.length) select(0);
        else setPaused(true);
    }, [ active, config.Loop, select, slides.length ]);
    const blocked = useCallback(() => setPaused(true), []);

    useEffect(() => {
        if (!seconds || waiting || hold || slides.length < 2) return;
        let last = Date.now();
        const timer = window.setInterval(() => {
            const now = Date.now();
            const delta = now - last;
            setElapsed(v => v + delta / 1000);
            last = now;
        }, 150);
        return () => clearInterval(timer);
    }, [ seconds, waiting, hold, key, slides.length ]);

    useEffect(() => {
        if (seconds && elapsed >= seconds && !waiting && !hold) advance();
    }, [ seconds, elapsed, waiting, hold, advance ]);

    const native = hasVideo && !youtube;
    const play = canPlay && !hasVideo;
    const toggle = () => {
        if (play) {
            setStarted(true);
            setPaused(false);
            setElapsed(0);
        } else {
            setPaused(value => !value);
        }
    };
    const manual = (by: number) => select((active + by + slides.length) % slides.length);
    const end = () => {
        if (seconds) return;
        if (config.Advance === 'Manual' || hold) setPaused(true);
        else advance();
    };
    const onTime = useCallback((value: number, length: number) => {
        setPosition(value);
        setDuration(length);
    }, []);
    const seek = (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = Number(event.target.value);
        if (native && video.current) video.current.currentTime = value;
        else setElapsed(value);
    };
    const blur = (e: React.FocusEvent<HTMLElement>) => setFocus(e.currentTarget.contains(e.relatedTarget));
    const pick = (event: React.MouseEvent<HTMLButtonElement>) => select(Number(event.currentTarget.dataset.slide));
    return {
        active, entry, slides, count, key, root, visible, video, hasVideo, waiting, muted, failed, youtube,
        blocked, end, onTime, seek, native, seconds, paused, play, toggle, position, duration, elapsed, pick, blur,
        enter: () => setHover(true), leave: () => setHover(false), focus: () => setFocus(true),
        fail: () => setFailed(true), previous: () => manual(-1), next: () => manual(1),
        sound: () => setMuted(value => !value)
    };
}

function sliderStyle(style: SliderConfiguration['Style'], device: Device, preview: boolean) {
    const mobile = device === 'Mobile';
    const tablet = device === 'Tablet';
    const accent = style.Profile === 'Theme' ? 'var(--kxta-accent, var(--jf-palette-primary-main, #ffb000))' : style.Accent;
    const height = style[(device + 'Height') as 'DesktopHeight' | 'TabletHeight' | 'MobileHeight' | 'TvHeight'];
    return {
        '--dfx-accent': accent,
        '--dfx-color': style.TextColor,
        '--dfx-highlight': style.Profile === 'Theme' ? accent : style.Highlight,
        '--dfx-shade': style.Shade,
        '--dfx-alpha': style.Darkness / 100,
        '--dfx-gradient': style.Gradient + '%',
        '--dfx-height': preview ? 'calc(var(--dfx-screen) * ' + height / 100 + ')' : height + 'vh',
        '--dfx-margin': style.Margin + '%',
        '--dfx-width': (tablet ? Math.max(style.Width, 44) : style.Width) + '%',
        '--dfx-thumb': (mobile || tablet ? Math.min(style.ThumbWidth, 100) : style.ThumbWidth) + 'px',
        '--dfx-gap': style.Gap + 'px',
        '--dfx-button': style.ButtonSize + 'px',
        '--dfx-controls': style.ControlColor,
        '--dfx-duration': style.TransitionMs + 'ms'
    } as CSSProperties;
}

function Rail({ state, library, mobile }: Readonly<{ state: ReturnType<typeof useSlides>, library: Library, mobile: boolean }>) {
    const { api } = useApi();
    const { slides, count, active, pick, next, previous } = state;
    if (!api || slides.length < 2) return null;
    const first = Math.max(0, Math.min(active - Math.floor((count - 1) / 2), slides.length - count));
    return <div className='dfx-rail'>
        <button type='button' aria-label={t('Previous')} onClick={previous}>{icon(mobile ? 'chevron_left' : 'keyboard_arrow_up')}</button>
        {slides.slice(first, first + count).map((slide, i) => {
            const title = findTitle(library, slide);
            if (!title) return null;
            const src = thumbnail(api, slide, title);
            const occurrence = slides.slice(0, first + i).filter(e => e.ItemId === slide.ItemId).length;
            return <button type='button' key={slide.ItemId + '-' + occurrence} className='dfx-thumb' aria-label={title.Name || String(first + i + 1)}
                aria-current={first + i === active} data-slide={first + i} onClick={pick}>
                {src ? <img src={src} alt='' /> : title.Name}
            </button>;
        })}
        <button type='button' aria-label={t('Next')} onClick={next}>{icon(mobile ? 'chevron_right' : 'keyboard_arrow_down')}</button>
    </div>;
}

export default function Slider({ config, library, device, preview = false, pinned = false, selection = 0 }: Readonly<Props>) {
    const { api } = useApi();
    const mobile = device === 'Mobile';
    const style = config.Style;
    const state = useSlides(config, selection, preview, pinned);
    const {
        entry, slides, key, root, visible, video, hasVideo, waiting, muted, failed, youtube,
        blocked, end, onTime, seek, native, seconds, paused, play, toggle, position, duration, elapsed, blur,
        enter, leave, focus, fail, sound
    } = state;
    const item = entry && findTitle(library, entry);
    const progress = native ? position : elapsed;
    const total = native ? duration : seconds;
    const toggleLabel = paused ? t('Resume') : t('Pause');
    const pauseTitle = play ? t('PlayTrailer') : toggleLabel;
    const track = seconds > 0 && slides.length > 1;
    const controls = play || (style.Controls && (native || track));
    const embed = youtube && hasVideo;
    const showTrailer = hasVideo && (visible || !youtube);
    if (!entry || !item || !api) return null;
    const source = picture(api, item, entry.Background || background(item), 2048);
    const css = sliderStyle(style, device, preview);
    return (
        <section ref={root} aria-label={t('Slider')} className={'dfx-slider dfx-' + device + ' dfx-side-' + style.Side + (embed ? ' dfx-embed' : '')}
            style={css} onMouseEnter={enter} onMouseLeave={leave}
            onFocus={focus} onBlur={blur}>
            <div className={'dfx-scene dfx-transition-' + style.Transition} key={key}>
                {source && <img className='dfx-media' alt='' src={source} style={{ objectPosition: entry.X + '% ' + entry.Y + '%' }} />}
                {showTrailer && <Trailer entry={entry} paused={waiting} muted={muted} video={video}
                    onError={fail} onEnd={end} onBlocked={blocked}
                    onTime={onTime} />}
                <div className='dfx-shade' />
                <SlideDetails item={item} entry={entry} preview={preview} style={style} stop={blocked} />
            </div>
            <Rail state={state} library={library} mobile={mobile} />
            {controls && <div className='dfx-controls'>
                <button type='button' aria-label={pauseTitle} title={pauseTitle} onClick={toggle}>
                    {icon(paused || play ? 'play_arrow' : 'pause')}{play && t('PlayTrailer')}
                </button>
                {style.Times && !!total && <span>{time(progress)} / {time(total)}</span>}
                {style.Progress && !!total && <input type='range' min={0} step={0.1} max={total} value={Math.min(progress, total)}
                    aria-label={t('Position')} onChange={seek} />}
                {native && <button type='button' aria-label={muted ? t('Unmute') : t('Mute')} onClick={sound}>
                    {icon(muted ? 'volume_off' : 'volume_up')}
                </button>}
            </div>}
            {failed && preview && <small className='dfx-notice'>{t('Fallback')}</small>}
        </section>
    );
}

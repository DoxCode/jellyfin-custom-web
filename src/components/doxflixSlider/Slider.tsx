import React, { useCallback, useEffect, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import screenfull from 'screenfull';

import { useApi } from 'hooks/useApi';
import { background, findTitle, picture, thumbnail, type Library } from './api';
import { gradients, time, videoFrame, youtubeSize, type Device } from './logic';
import type { SliderConfiguration } from './model';
import SlideDetails, { icon } from './SlideDetails';
import Trailer from './Trailer';
import useSlides, { type SlideState } from './useSlides';
import useSliderLayout from './useSliderLayout';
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

function sliderStyle(style: SliderConfiguration['Style'], device: Device, preview: boolean) {
    const mobile = device === 'Mobile';
    const tablet = device === 'Tablet';
    const accent = style.Profile === 'Theme' ? 'var(--kxta-accent, var(--jf-palette-primary-main, #ffb000))' : style.Accent;
    const height = style[(device + 'Height') as 'DesktopHeight' | 'TabletHeight' | 'MobileHeight' | 'TvHeight'];
    return {
        '--dfx-accent': accent,
        '--dfx-color': style.TextColor,
        '--dfx-highlight': style.Profile === 'Theme' ? accent : style.Highlight,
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

interface NavigationProps {
    state: SlideState
    library: Library
    layout: ReturnType<typeof useSliderLayout>
}

function Rail({ state, library, layout }: Readonly<NavigationProps>) {
    const { api } = useApi();
    const { slides, active, pick, next, previous, timed, stopped, toggleCarousel } = state;
    const { count, horizontal, cinematic } = layout;
    if (!api || !layout.navigation) return null;
    const first = Math.max(0, Math.min(active - Math.floor((count - 1) / 2), slides.length - count));
    const arrows = !cinematic || slides.length > count;
    const sideways = horizontal || !count;
    const pauseTitle = stopped ? t('ResumeCarousel') : t('PauseCarousel');
    return <div className='dfx-rail'>
        {arrows && <button type='button' aria-label={t('Previous')} onClick={previous}>{icon(sideways ? 'chevron_left' : 'keyboard_arrow_up')}</button>}
        {slides.slice(first, first + count).map((slide, i) => {
            const title = findTitle(library, slide);
            if (!title) return null;
            const src = thumbnail(api, slide, title);
            const occurrence = slides.slice(0, first + i).filter(e => e.ItemId === slide.ItemId).length;
            const number = (first + i < 9 ? '0' : '') + (first + i + 1);
            return <button type='button' key={slide.ItemId + '-' + occurrence} className='dfx-thumb' aria-label={title.Name || number}
                aria-current={first + i === active} data-slide={first + i} onClick={pick}>
                {src && <img src={src} alt='' />}
                {cinematic ? <span className='dfx-caption'><b>{number}</b><span>{title.Name}</span></span> : !src && title.Name}
            </button>;
        })}
        {arrows && <button type='button' aria-label={t('Next')} onClick={next}>{icon(sideways ? 'chevron_right' : 'keyboard_arrow_down')}</button>}
        {timed && <button type='button' className='dfx-carouselPause' aria-label={pauseTitle} title={pauseTitle} onClick={toggleCarousel}>
            {icon(stopped ? 'play_arrow' : 'pause')}
        </button>}
    </div>;
}

function VideoControls({ state, style }: Readonly<{ state: SlideState, style: SliderConfiguration['Style'] }>) {
    const { paused, position, duration, from, to, seek, muted, sound, toggleVideo, root, fullscreen } = state;
    const toggleFull = useCallback(() => {
        if (root.current) void screenfull.toggle(root.current).catch(() => undefined);
    }, [ root ]);
    const pauseTitle = paused ? t('Resume') : t('Pause');
    return <div className='dfx-controls'>
        <button type='button' aria-label={pauseTitle} onClick={toggleVideo}>{icon(paused ? 'play_arrow' : 'pause')}</button>
        {style.Times && !!duration && <span>{time(position)} / {time(duration)}</span>}
        {style.Progress && to > from && <input type='range' min={from} step={0.1} max={to} value={Math.max(from, Math.min(position, to))}
            aria-label={t('Position')} onChange={seek} />}
        <button type='button' aria-label={muted ? t('Unmute') : t('Mute')} onClick={sound}>
            {icon(muted ? 'volume_off' : 'volume_up')}
        </button>
        {screenfull.isEnabled && <button type='button' aria-label={fullscreen ? t('ExitFullscreen') : t('Fullscreen')} onClick={toggleFull}>
            {icon(fullscreen ? 'fullscreen_exit' : 'fullscreen')}
        </button>}
    </div>;
}

function TrailerDialog({ children, close }: Readonly<React.PropsWithChildren<{ close: () => void }>>) {
    const element = React.useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const node = element.current;
        node?.showModal?.();
        if (node && !node.open) node.setAttribute('open', '');
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('keydown', escape);
            node?.close?.();
        };
    }, [ close ]);
    return createPortal(<dialog className='dfx-dialog' ref={element} onCancel={close} aria-label={t('PlayTrailer')}>
        <button type='button' onClick={close} aria-label={t('Close')}>{icon('close')}</button>
        {children}
    </dialog>, document.body);
}

export default function Slider({ config, library, device, preview = false, pinned = false, selection = 0 }: Readonly<Props>) {
    const { api } = useApi();
    const style = config.Style;
    const state = useSlides(config, selection, preview, pinned);
    const layout = useSliderLayout(config, state, device);
    const {
        entry, key, root, video, playing, waiting, muted, failed, youtube, setFullscreen,
        onBlocked, end, onTime, blur, enter, leave, focus, fail, dialog, start
    } = state;
    const { needsDialog, embed, youtubeBackground, showControls, reserveControls } = layout;
    const item = findTitle(library, entry);
    const play = useCallback(() => start(needsDialog), [ start, needsDialog ]);
    useEffect(() => {
        if (needsDialog && playing && !dialog) onBlocked();
    }, [ needsDialog, playing, dialog, onBlocked ]);
    useEffect(() => {
        if (!screenfull.isEnabled) return;
        const change = () => setFullscreen(root.current?.isSameNode(screenfull.element || null) === true);
        screenfull.on('change', change);
        return () => screenfull.off('change', change);
    }, [ root, setFullscreen ]);
    useEffect(() => {
        if (!playing && screenfull.isEnabled && root.current?.isSameNode(screenfull.element || null) === true) void screenfull.exit();
    }, [ playing, root ]);
    if (!item || !api) return null;
    const source = picture(api, item, entry.Background || background(item), 2048);
    const shading = entry.Shading ?? style;
    const { main, bottom } = gradients(shading, layout.mobile);
    const frame = videoFrame(style, entry, device === 'Mobile');
    const size = youtubeBackground && !state.fullscreen ? youtubeSize(layout.width, layout.height, frame) : undefined;
    const [ x, y ] = frame.position.split(' ');
    const css = {
        ...sliderStyle(style, device, preview),
        '--dfx-bottom': layout.railHeight + 'px',
        '--dfx-fit': frame.fit === 'Contain' ? 'contain' : 'cover',
        '--dfx-zoom': frame.zoom,
        '--dfx-position': frame.position,
        '--dfx-x': x,
        '--dfx-y': y,
        '--dfx-player-width': size?.width,
        '--dfx-player-height': size?.height
    } as CSSProperties;
    const trailer = playing && (!youtube || dialog || embed) && <Trailer entry={entry} paused={waiting} muted={muted}
        video={video} youtubePlayer={state.youtubePlayer} background={youtubeBackground}
        onError={fail} onEnd={end} onBlocked={onBlocked} onTime={onTime} />;
    return (
        <section ref={root} aria-label={t('Slider')} className={layout.classes} style={css}
            onMouseEnter={enter} onMouseLeave={leave} onFocus={focus} onBlur={blur}>
            <div className='dfx-stage'>
                <div className={'dfx-scene dfx-transition-' + style.Transition} key={key}>
                    {source && <img className='dfx-media' alt='' src={source} style={{ objectPosition: entry.X + '% ' + entry.Y + '%' }} />}
                    {dialog ? <TrailerDialog close={onBlocked}>{trailer}</TrailerDialog> : trailer}
                    <div className='dfx-shade' style={{ backgroundImage: main, opacity: shading.Darkness / 100 }} />
                    <div className='dfx-shade' style={{ backgroundImage: bottom }} />
                    <SlideDetails item={item} entry={entry} preview={preview} style={style} stop={onBlocked}
                        playTrailer={state.canPlay && (!playing || needsDialog) ? play : undefined} />
                </div>
                {style.Controls && showControls && <VideoControls state={state} style={style} />}
                {style.Controls && reserveControls && <div className='dfx-controlsSpace' aria-hidden='true' />}
            </div>
            <Rail state={state} library={library} layout={layout} />
            {state.timed && style.ShowCarouselProgress && <div key={key} className='dfx-progress' aria-hidden='true'>
                <div style={{ transform: 'scaleX(' + state.progress + ')' }} />
            </div>}
            {preview && !embed && (failed || (!!state.duration && state.duration <= entry.StartSeconds))
                && <small className='dfx-notice'>{failed ? t('Fallback') : t('ClipFallback')}</small>}
        </section>
    );
}

import { useCallback, useEffect, useRef, useState } from 'react';

import type { YoutubePlayer } from 'plugins/youtubePlayer/loader';
import { autoplay, clipBounds, interval, validEntry } from './logic';
import type { SliderConfiguration } from './model';
import useVisibility from './useVisibility';

export default function useSlides(config: SliderConfiguration, selection: number, preview: boolean, pinned: boolean) {
    const [ index, setIndex ] = useState(selection);
    const [ cycle, setCycle ] = useState(0);
    const [ frozenProgress, setFrozenProgress ] = useState(0);
    const [ stopped, setStopped ] = useState(false);
    const [ paused, setPaused ] = useState(false);
    const [ hover, setHover ] = useState(false);
    const [ focus, setFocus ] = useState(false);
    const [ started, setStarted ] = useState(false);
    const [ failed, setFailed ] = useState(false);
    const [ blocked, setBlocked ] = useState(false);
    const [ ended, setEnded ] = useState(false);
    const [ muted, setMuted ] = useState(config.Muted);
    const [ elapsed, setElapsed ] = useState(0);
    const [ duration, setDuration ] = useState(0);
    const [ position, setPosition ] = useState(0);
    const [ dialog, setDialog ] = useState(false);
    const [ fullscreen, setFullscreen ] = useState(false);
    const root = useRef<HTMLElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const youtubePlayer = useRef<YoutubePlayer | null>(null);
    const visible = useVisibility(root);
    const slides = config.Entries;
    const active = index < slides.length ? index : 0;
    const entry = slides[active];
    const youtube = entry.Media === 'YouTube';
    const canPlay = entry.Media !== 'Image' && validEntry(entry) && !failed;
    const automatic = autoplay(config, entry, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const hasVideo = canPlay && !blocked && (started || automatic);
    const playing = hasVideo && !ended;
    const seconds = interval(config, entry, hasVideo);
    const waiting = !visible && !dialog;
    const timed = !pinned && slides.length > 1 && config.Advance !== 'Manual'
        && (config.Loop || active < slides.length - 1);
    const hold = !timed || stopped || waiting || dialog || fullscreen
        || (!preview && config.PauseOnHover && (focus || hover));
    const key = [ active, entry.ItemId, entry.Media, entry.Trailer, entry.StartSeconds, entry.EndSeconds,
        entry.VideoAutoplay, config.Autoplay, cycle ].join('-');

    const select = useCallback((i: number) => {
        setElapsed(0);
        setEnded(false);
        setFrozenProgress(0);
        setIndex(i);
        setCycle(c => c + 1);
    }, []);
    useEffect(() => {
        if (preview) select(selection);
    }, [ pinned, preview, selection, select ]);
    useEffect(() => setMuted(config.Muted), [ config.Muted ]);
    useEffect(() => {
        setPaused(false);
        setFailed(false);
        setBlocked(false);
        setStarted(false);
        setEnded(false);
        setDialog(false);
        setElapsed(0);
        setDuration(0);
        setPosition(0);
    }, [ key ]);

    useEffect(() => {
        if (!seconds || hold) return;
        let last = Date.now();
        const timer = window.setInterval(() => {
            const now = Date.now();
            const delta = now - last;
            setElapsed(v => v + delta / 1000);
            last = now;
        }, 100);
        return () => clearInterval(timer);
    }, [ seconds, hold, key ]);

    useEffect(() => {
        if (!hold && (seconds ? elapsed >= seconds : ended)) select((active + 1) % slides.length);
    }, [ seconds, elapsed, hold, ended, active, select, slides.length ]);

    const start = useCallback((openDialog: boolean) => {
        setStarted(true);
        setBlocked(false);
        setEnded(false);
        setPaused(false);
        setElapsed(0);
        setDialog(openDialog);
    }, []);
    const onBlocked = useCallback(() => {
        setBlocked(true);
        setDialog(false);
    }, []);
    const fail = useCallback(() => {
        setFailed(true);
        setDialog(false);
    }, []);
    const end = useCallback(() => {
        setEnded(true);
        setDialog(false);
    }, []);
    const onTime = useCallback((value: number, length: number) => {
        setPosition(value);
        setDuration(length);
    }, []);
    const { start: from, end: to } = clipBounds(entry, duration);
    const progress = seconds ? elapsed / seconds : (position - from) / (to - from);
    const toggleCarousel = () => {
        setFrozenProgress(progress);
        setStopped(value => !value);
    };
    const seek = (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = Number(event.target.value);
        if (video.current) video.current.currentTime = value;
        else youtubePlayer.current?.seekTo(value, true);
    };
    const manual = (by: number) => select((active + by + slides.length) % slides.length);
    const blur = (e: React.FocusEvent<HTMLElement>) => setFocus(e.currentTarget.contains(e.relatedTarget));
    const pick = (event: React.MouseEvent<HTMLButtonElement>) => select(Number(event.currentTarget.dataset.slide));
    return {
        active, entry, slides, key, root, video, playing, muted, failed, youtube, youtubePlayer, canPlay, start, dialog,
        onBlocked, end, onTime, seek, paused, position, duration, pick, blur, fail, from, to, timed, stopped,
        fullscreen, setFullscreen, waiting: waiting || paused,
        progress: Math.max(0, Math.min(1, (stopped ? frozenProgress : progress) || 0)),
        toggleVideo: () => setPaused(value => !value), toggleCarousel,
        enter: () => setHover(true), leave: () => setHover(false), focus: () => setFocus(true),
        previous: () => manual(-1), next: () => manual(1),
        sound: () => setMuted(value => !value)
    };
}

export type SlideState = ReturnType<typeof useSlides>;

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import type Hls from 'hls.js';

import { useApi } from 'hooks/useApi';
import { playbackManager } from 'components/playback/playbackmanager';
import { loadYouTube, type YoutubePlayer } from 'plugins/youtubePlayer/loader';
import { newController, assetUrl } from './api';
import { clipBounds, youtubeId } from './logic';
import type { SliderEntry } from './model';
import useVisibility from './useVisibility';

interface Props {
    entry: SliderEntry
    paused: boolean
    muted: boolean
    onError: () => void
    onEnd: () => void
    onBlocked: () => void
    onTime: (value: number, duration: number) => void
    video: React.RefObject<HTMLVideoElement>
    youtubePlayer: React.MutableRefObject<YoutubePlayer | null>
    background: boolean
}

function YouTube({ entry, paused, muted, onTime, onError, onEnd, onBlocked, youtubePlayer, background }: Readonly<Props>) {
    const host = useRef<HTMLDivElement>(null);
    const visible = useVisibility(host);
    const [ player, setPlayer ] = useState<YoutubePlayer>();
    const events = useRef({ onError, onEnd, onBlocked });
    events.current = { onError, onEnd, onBlocked };

    useEffect(() => {
        let active = true;
        let instance: YoutubePlayer;
        let timer: number | undefined;
        let corrected = false;
        const update = () => {
            if (!active) return;
            const duration = instance.getDuration();
            if (duration <= 0) return;
            if (entry.StartSeconds >= duration && !corrected) {
                corrected = true;
                instance.seekTo(0, true);
            }
            const position = instance.getCurrentTime();
            onTime(position, duration);
            if (entry.EndSeconds !== null && position >= entry.EndSeconds) {
                instance.pauseVideo();
                events.current.onEnd();
            }
        };
        const fail = () => active && events.current.onError();
        loadYouTube().then(yt => {
            if (!active || !host.current) return;
            const target = document.createElement('div');
            host.current.appendChild(target);
            instance = new yt.Player(target, {
                videoId: youtubeId(entry.Trailer),
                playerVars: {
                    playsinline: 1, controls: background ? 0 : 1, origin: window.location.origin, rel: 0,
                    start: entry.StartSeconds, ...(entry.EndSeconds === null ? {} : { end: entry.EndSeconds })
                },
                events: {
                    onReady: () => {
                        if (active) {
                            timer = window.setInterval(update, 200);
                            youtubePlayer.current = instance;
                            setPlayer(instance);
                        }
                    },
                    onStateChange: e => {
                        if (active && e.data === 0) events.current.onEnd();
                    },
                    onAutoplayBlocked: () => active && events.current.onBlocked(),
                    onError: fail
                }
            });
        }).catch(fail);
        return () => {
            active = false;
            clearInterval(timer);
            youtubePlayer.current = null;
            instance?.destroy();
        };
    }, [ entry.Trailer, entry.StartSeconds, entry.EndSeconds, onTime, youtubePlayer, background ]);

    useEffect(() => {
        if (muted) player?.mute();
        else player?.unMute();
    }, [ muted, player ]);

    useEffect(() => {
        if (paused || !visible) player?.pauseVideo();
        else player?.playVideo();
    }, [ paused, player, visible ]);

    return <div ref={host} className={background ? 'dfx-youtube dfx-media' : 'dfx-youtube'} />;
}

function NativeTrailer({ entry, video, paused, muted, onTime, onEnd, onError, onBlocked }: Readonly<Props>) {
    const { api, user, __legacyApiClient__: client } = useApi();
    const [ ready, setReady ] = useState(false);
    const [ started, setStarted ] = useState(false);
    const error = useRef(onError);
    error.current = onError;

    useEffect(() => {
        const element = video.current;
        if (!api || !element) return;
        const controller = newController();
        const signal = controller.signal;
        let hls: Hls | undefined;
        let session: string | undefined;
        const stopEncoding = () => {
            if (session) void client?.stopActiveEncodings(session).catch(() => undefined);
        };
        const start = async () => {
            let url = assetUrl(api, entry.Trailer);
            if (entry.Media === 'Local') {
                const { data } = await getLibraryApi(api).getLocalTrailers({ itemId: entry.ItemId, userId: user?.Id }, { signal });
                const trailer = data.find(item => item.Id === entry.Trailer);
                if (!trailer) throw new Error('Missing local trailer');
                const stream = await playbackManager.getPlaybackInfo(trailer, { forceLocalPlayer: true });
                session = stream.playSessionId;
                if (signal.aborted) {
                    stopEncoding();
                    return;
                }
                url = stream.url;
                if (stream.mimeType === 'application/x-mpegURL' && !element.canPlayType(stream.mimeType)) {
                    const { default: HlsPlayer } = await import('hls.js/dist/hls.js');
                    if (signal.aborted) return;
                    hls = new HlsPlayer({ lowLatencyMode: false });
                    hls.on(HlsPlayer.Events.ERROR, (_, event) => {
                        if (event.fatal && !signal.aborted) error.current();
                    });
                    hls.loadSource(url);
                    hls.attachMedia(element);
                }
            }
            if (!hls) element.src = url;
            setReady(true);
        };
        start().catch(() => {
            if (!signal.aborted) error.current();
        });
        return () => {
            controller.abort();
            hls?.destroy();
            element.pause();
            element.removeAttribute('src');
            element.load();
            stopEncoding();
        };
    }, [ api, client, entry.ItemId, entry.Media, entry.Trailer, user?.Id, video ]);

    useEffect(() => {
        const element = video.current;
        if (!element || !ready || !started) return;
        let active = true;
        if (paused) {
            element.pause();
        } else {
            element.play()?.catch((reason: unknown) => {
                if (!active) return;
                if ((reason as Error).name === 'NotAllowedError') onBlocked();
                else error.current();
            });
        }
        return () => {
            active = false;
        };
    }, [ paused, ready, started, video, onBlocked ]);

    // Both direct and HLS URLs use the original timeline. Seek once after metadata,
    // before play(), so the start is not applied twice or on every resume.
    const prepare = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
        const element = e.currentTarget;
        if (started || !Number.isFinite(element.duration) || !element.duration) return;
        const { start } = clipBounds(entry, element.duration);
        if (start) element.currentTime = start;
        onTime(start, element.duration);
        setStarted(true);
    }, [ entry, started, onTime ]);
    const timeUpdate = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
        const element = e.currentTarget;
        if (!started) return;
        onTime(element.currentTime, element.duration);
        if (entry.EndSeconds !== null && element.currentTime >= entry.EndSeconds) {
            element.pause();
            onEnd();
        }
    }, [ started, entry.EndSeconds, onTime, onEnd ]);
    return <div className={'dfx-media dfx-native' + (started ? '' : ' dfx-loading')}>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- Decorative preview. Library playback handles subtitle tracks. */}
        <video
            aria-hidden='true'
            ref={video}
            muted={muted}
            playsInline
            onLoadedMetadata={prepare}
            onDurationChange={prepare}
            onTimeUpdate={timeUpdate}
            onEnded={onEnd}
            onError={onError}
        />
    </div>;
}

export default function Trailer(props: Props) {
    return props.entry.Media === 'YouTube' ? <YouTube key={String(props.background)} {...props} /> : <NativeTrailer {...props} />;
}

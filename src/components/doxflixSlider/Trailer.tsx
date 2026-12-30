import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import type Hls from 'hls.js';

import { useApi } from 'hooks/useApi';
import { playbackManager } from 'components/playback/playbackmanager';
import { loadYouTube, type YoutubePlayer } from 'plugins/youtubePlayer/loader';
import { newController, assetUrl } from './api';
import { youtubeId } from './logic';
import type { SliderEntry } from './model';

interface Props {
    entry: SliderEntry
    paused: boolean
    muted: boolean
    onError: () => void
    onEnd: () => void
    onBlocked: () => void
    onTime: (value: number, duration: number) => void
    video: React.RefObject<HTMLVideoElement>
}

function YouTube({ entry, paused, onError, onEnd, onBlocked }: Readonly<Props>) {
    const host = useRef<HTMLDivElement>(null);
    const [ player, setPlayer ] = useState<YoutubePlayer>();
    const events = useRef({ onError, onEnd, onBlocked });
    events.current = { onError, onEnd, onBlocked };

    useEffect(() => {
        let active = true;
        let instance: YoutubePlayer;
        const fail = () => active && events.current.onError();
        loadYouTube().then(yt => {
            if (!active || !host.current) return;
            const target = document.createElement('div');
            host.current.appendChild(target);
            instance = new yt.Player(target, {
                videoId: youtubeId(entry.Trailer),
                playerVars: { playsinline: 1, controls: 1, origin: window.location.origin, rel: 0 },
                events: {
                    onReady: () => {
                        if (active) {
                            instance.mute();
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
            instance?.destroy();
        };
    }, [ entry.Trailer ]);

    useEffect(() => {
        if (paused) player?.pauseVideo();
        else player?.playVideo();
    }, [ paused, player ]);

    return <div ref={host} className='dfx-youtube' />;
}

function NativeTrailer({ entry, video, paused, muted, onTime, onEnd, onError, onBlocked }: Readonly<Props>) {
    const { api, user, __legacyApiClient__: client } = useApi();
    const [ ready, setReady ] = useState(false);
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
        if (!element || !ready) return;
        let active = true;
        if (paused) {
            element.pause();
        } else {
            element.play()?.catch(() => {
                if (active) onBlocked();
            });
        }
        return () => {
            active = false;
        };
    }, [ paused, ready, video, onBlocked ]);

    const timeUpdate = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => onTime(e.currentTarget.currentTime, e.currentTarget.duration || 0), [ onTime ]);
    // eslint-disable-next-line jsx-a11y/media-has-caption -- Decorative preview. Library playback handles subtitle tracks.
    return <video
        aria-hidden='true'
        className='dfx-media'
        ref={video}
        muted={muted}
        playsInline
        style={{ objectPosition: entry.X + '% ' + entry.Y + '%' }}
        onTimeUpdate={timeUpdate}
        onEnded={onEnd}
        onError={onError}
    />;
}

export default function Trailer(props: Props) {
    return props.entry.Media === 'YouTube' ? <YouTube {...props} /> : <NativeTrailer {...props} />;
}

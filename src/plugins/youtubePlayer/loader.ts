export interface YoutubePlayer {
    playVideo(): void
    getCurrentTime(): number
    getDuration(): number
    seekTo(seconds: number, allowSeekAhead: boolean): void
    pauseVideo(): void
    mute(): void
    unMute(): void
    destroy(): void
}

interface YoutubeApi {
    Player: new (element: HTMLElement, options: {
        videoId: string
        playerVars: Record<string, number | string>
        events: {
            onReady(): void
            onStateChange(event: { data: number }): void
            onError(): void
            onAutoplayBlocked(): void
        }
    }) => YoutubePlayer
}

const scope = window as Window & { YT?: YoutubeApi, onYouTubeIframeAPIReady?: () => void };
let pending: Promise<YoutubeApi> | undefined;

// The full player and the home trailer must not overwrite each other's global callback.
export function loadYouTube() {
    if (scope.YT?.Player) return Promise.resolve(scope.YT);
    if (!pending) {
        pending = new Promise<YoutubeApi>((resolve, reject) => {
            const previous = scope.onYouTubeIframeAPIReady;
            const script = document.createElement('script');
            const failure = () => {
                clearTimeout(timeout);
                pending = undefined;
                script.remove();
                scope.onYouTubeIframeAPIReady = previous;
                reject(new Error('YouTube API unavailable'));
            };
            const timeout = window.setTimeout(failure, 15000);
            scope.onYouTubeIframeAPIReady = () => {
                clearTimeout(timeout);
                if (scope.YT?.Player) resolve(scope.YT);
                else failure();
                previous?.();
            };
            script.src = 'https://www.youtube.com/iframe_api';
            script.onerror = failure;
            document.head.appendChild(script);
        });
    }
    return pending;
}

import { useEffect, useState, type RefObject } from 'react';

import { playbackManager } from 'components/playback/playbackmanager';
import events from 'utils/events';

function hidden() {
    // eslint-disable-next-line compat/compat -- Older WebKit exposes webkitHidden instead.
    return document.hidden ?? (document as Document & { webkitHidden?: boolean }).webkitHidden;
}

export default function useVisibility(element: RefObject<HTMLElement>) {
    const [ visible, setVisible ] = useState(false);
    useEffect(() => {
        const node = element.current;
        if (!node) return;
        let inView = false;
        let playing = playbackManager.isPlaying();
        const update = () => setVisible(inView && !hidden() && !playing);
        const start = () => {
            playing = true;
            update();
        };
        const stop = () => {
            playing = false;
            update();
        };
        const observer = new IntersectionObserver(records => {
            // Scaling the preview can queue multiple changes in a single frame.
            inView = records[records.length - 1].intersectionRatio > 0.5;
            update();
        }, { threshold: [ 0, 0.5, 0.51, 1 ] });
        observer.observe(node);
        const change = 'hidden' in document ? 'visibilitychange' : 'webkitvisibilitychange';
        document.addEventListener(change, update);
        events.on(playbackManager, 'playbackstart', start);
        events.on(playbackManager, 'playbackstop', stop);
        return () => {
            observer.disconnect();
            document.removeEventListener(change, update);
            events.off(playbackManager, 'playbackstart', start);
            events.off(playbackManager, 'playbackstop', stop);
        };
    }, [ element ]);
    return visible;
}

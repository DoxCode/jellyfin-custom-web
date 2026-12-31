import type { Shading, SliderConfiguration, SliderEntry, SliderStyle } from './model';

export type Device = 'Desktop' | 'Tablet' | 'Mobile' | 'Tv';

export function youtubeId(input: string) {
    if (/^[\w-]{11}$/.test(input)) return input;
    try {
        const url = new URL(input);
        if (!/^https?:$/.test(url.protocol)) return '';
        const host = url.hostname.replace(/^(www|m|music)\./, '');
        const parts = url.pathname.split('/');
        let id = '';
        if (host === 'youtu.be') id = parts[1];
        if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
            if (parts[1] === 'watch') id = url.searchParams.get('v') || '';
            else if ([ 'embed', 'shorts', 'live' ].includes(parts[1])) id = parts[2];
        }
        return id && /^[\w-]{11}$/.test(id) ? id : '';
    } catch {
        return '';
    }
}

export function videoLayout(config: SliderConfiguration, entry: SliderEntry) {
    const layout = entry.VideoLayout === 'Inherit' ? config.VideoLayout : entry.VideoLayout;
    if (layout !== 'Auto') return layout;
    return entry.Media === 'YouTube' ? 'Inset' : 'Full';
}

export function videoFrame(style: SliderStyle, entry: SliderEntry, mobile: boolean) {
    const frame = (mobile ? entry.MobileVideoFrame : null) ?? entry.VideoFrame
        ?? (mobile ? style.MobileVideoFrame : null) ?? style.VideoFrame;
    return {
        fit: frame.Fit,
        zoom: frame.Fit === 'Contain' ? 1 : frame.Zoom / 100,
        position: (frame.X ?? entry.X) + '% ' + (frame.Y ?? entry.Y) + '%'
    };
}

// Iframes do not implement object-fit. Size a 16:9 player to cover the same
// rectangle as a native video, then anchor the surplus at the chosen focus.
export function youtubeSize(width: number, height: number, frame: ReturnType<typeof videoFrame>) {
    if (frame.fit === 'Contain') return { width: '100%', height: '100%' };
    const playerWidth = Math.max(width, height * 16 / 9) * frame.zoom;
    return { width: Math.ceil(playerWidth) + 'px', height: Math.ceil(playerWidth * 9 / 16) + 'px' };
}

export function gradients(shading: Shading, mobile: boolean) {
    const { GradientSide, Gradient, Solid, BottomExtent } = shading;
    const automatic = mobile ? 'Bottom' : 'Left';
    const side = GradientSide === 'Auto' ? automatic : GradientSide;
    const direction = { Left: 'right', Right: 'left', Bottom: 'top' }[side];
    const main = shading.ShowGradient && shading.Darkness ?
        `linear-gradient(to ${direction}, ${shading.Shade} ${Solid * Gradient / 100}%, transparent ${Gradient}%)` : 'none';
    const bottom = shading.BottomShadow && BottomExtent && shading.BottomDarkness ?
        `linear-gradient(to top, rgba(0,0,0,${shading.BottomDarkness / 100}), transparent ${BottomExtent}%)` : 'none';
    return { main, bottom };
}

export function autoplay(config: SliderConfiguration, entry: SliderEntry, reducedMotion: boolean) {
    if (reducedMotion) return false;
    if (entry.VideoAutoplay !== 'Inherit') return entry.VideoAutoplay === 'On';
    return config.Autoplay && config.Advance !== 'Manual';
}

export function validClip({ StartSeconds: start, EndSeconds: end }: SliderEntry) {
    return Number.isInteger(start) && start >= 0 && start <= 2147483647
        && (end === null || (Number.isInteger(end) && end > start && end <= 2147483647));
}

export function clipBounds(entry: SliderEntry, duration: number) {
    const start = entry.StartSeconds < duration ? entry.StartSeconds : 0;
    const end = Math.min(entry.EndSeconds ?? duration, duration);
    return { start, end };
}

export function validEntry(entry: SliderEntry) {
    if (!validClip(entry)) return false;
    if (entry.Media === 'Image') return !entry.Trailer;
    if (entry.Media === 'YouTube') return !!youtubeId(entry.Trailer);
    if (entry.Media === 'Upload') return /^[a-f0-9]{32}\.mp4$/.test(entry.Trailer);
    return !!entry.Trailer;
}

export function ordered(entries: SliderEntry[], random: boolean) {
    const slides = entries.filter(entry => entry.Enabled);
    if (random) {
        for (let i = slides.length - 1; i > 0; i--) {
            // eslint-disable-next-line sonarjs/pseudo-random -- Display order only.
            const j = Math.floor(Math.random() * (i + 1));
            [ slides[i], slides[j] ] = [ slides[j], slides[i] ];
        }
    }
    return slides;
}

export function interval(config: SliderConfiguration, entry: SliderEntry, playingVideo: boolean) {
    if (config.Advance === 'Manual' || (playingVideo && config.Advance === 'Content')) return 0;
    return entry.Seconds || config.Seconds;
}

export function time(value: number) {
    const seconds = Math.floor(Number.isFinite(value) ? value : 0);
    return Math.floor(seconds / 60) + ':' + ('0' + seconds % 60).slice(-2);
}

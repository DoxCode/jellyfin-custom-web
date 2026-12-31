import { describe, expect, it } from 'vitest';

import { autoplay, clipBounds, gradients, interval, ordered, time, validClip, validEntry, videoFrame, videoLayout, youtubeId, youtubeSize } from './logic';
import { defaultConfiguration, defaultEntry, defaultStyle } from './model';

describe('Doxflix slider', () => {
    it('only accepts YouTube identifiers and supported URLs', () => {
        for (const prefix of [ '', 'https://youtu.be/', 'https://www.youtube.com/watch?v=', 'https://youtube.com/shorts/', 'https://www.youtube-nocookie.com/embed/' ]) {
            expect(youtubeId(prefix + 'abc_DEF-123')).toBe('abc_DEF-123');
        }
        expect(youtubeId('https://youtube.com.example.org/watch?v=abc_DEF-123')).toBe('');
        expect(youtubeId('https://www.youtube.com/watch?v=short')).toBe('');
        expect(youtubeId('file:///abc_DEF-123')).toBe('');
    });

    it('keeps duplicates, omits disabled entries and leaves the original order untouched', () => {
        const input = [ defaultEntry, { ...defaultEntry, Enabled: false }, defaultEntry ];
        expect(ordered(input, false)).toEqual([ defaultEntry, defaultEntry ]);
        expect(ordered(input, true)).toHaveLength(2);
        expect(input).toHaveLength(3);
    });

    it('distinguishes manual, fixed and complete video timing', () => {
        expect(interval(defaultConfiguration, defaultEntry, false)).toBe(8);
        expect(interval(defaultConfiguration, defaultEntry, true)).toBe(0);
        const entry = { ...defaultEntry, Seconds: 12 };
        expect(interval({ ...defaultConfiguration, Advance: 'Interval' }, entry, true)).toBe(12);
        expect(interval({ ...defaultConfiguration, Advance: 'Manual' }, entry, false)).toBe(0);
        expect(time(65.9)).toBe('1:05');
    });

    it('inherits placement and allows individual video overrides', () => {
        const entry = { ...defaultEntry, Media: 'YouTube' as const };
        expect(videoLayout(defaultConfiguration, entry)).toBe('Inset');
        expect(videoLayout(defaultConfiguration, { ...entry, Media: 'Local' })).toBe('Full');
        expect(videoLayout({ ...defaultConfiguration, VideoLayout: 'Full' }, entry)).toBe('Full');
        expect(videoLayout(defaultConfiguration, { ...entry, VideoLayout: 'Full' })).toBe('Full');
    });

    it('resolves mobile, slide and global focus without changing the still image', () => {
        const mobile = { ...defaultStyle.VideoFrame, Zoom: 140, X: 24 };
        const style = { ...defaultStyle, MobileVideoFrame: mobile };
        const slide = { ...defaultEntry, X: 35, Y: 66 };
        expect(videoFrame(style, slide, false)).toEqual({ fit: 'Cover', zoom: 1, position: '35% 66%' });
        expect(videoFrame(style, slide, true)).toEqual({ fit: 'Cover', zoom: 1.4, position: '24% 66%' });
        const custom = { ...slide, VideoFrame: { ...mobile, Zoom: 250, Y: 20 } };
        expect(videoFrame(style, custom, true)).toEqual({ fit: 'Cover', zoom: 2.5, position: '24% 20%' });
        const entry = { ...custom, MobileVideoFrame: { ...mobile, Fit: 'Contain' as const } };
        expect(videoFrame(style, entry, true)).toEqual({ fit: 'Contain', zoom: 1, position: '24% 66%' });
        expect(videoFrame(style, entry, false).zoom).toBe(2.5);
    });

    it('covers both wide and tall sliders without stretching the embedded video', () => {
        const frame = videoFrame(defaultStyle, defaultEntry, false);
        expect(youtubeSize(1600, 330, frame)).toEqual({ width: '1600px', height: '900px' });
        expect(youtubeSize(390, 450, frame)).toEqual({ width: '800px', height: '450px' });
        expect(youtubeSize(1600, 330, { ...frame, fit: 'Contain' })).toEqual({ width: '100%', height: '100%' });
    });

    it('keeps the bottom shadow independent of the main gradient', () => {
        const shading = { ...defaultStyle, Solid: 20, Gradient: 65 };
        expect(gradients(shading, false).main).toContain('to right, #000000 13%, transparent 65%');
        expect(gradients(shading, true).main).toContain('to top');
        expect(gradients({ ...shading, GradientSide: 'Right' }, true).main).toContain('to left');
        expect(gradients({ ...shading, BottomShadow: false }, false).bottom).toBe('none');
        const result = gradients({ ...shading, ShowGradient: false }, false);
        expect(result.main).toBe('none');
        expect(result.bottom).toContain('0.76');
    });

    it('requires explicit autoplay in manual mode and respects reduced motion', () => {
        const manual = { ...defaultConfiguration, Advance: 'Manual' as const };
        const enabled = { ...defaultEntry, VideoAutoplay: 'On' as const };
        expect(autoplay(manual, defaultEntry, false)).toBe(false);
        expect(autoplay(manual, enabled, false)).toBe(true);
        expect(autoplay(manual, enabled, true)).toBe(false);
        expect(autoplay({ ...manual, Autoplay: false }, enabled, false)).toBe(true);
        expect(autoplay(defaultConfiguration, { ...enabled, VideoAutoplay: 'Off' }, false)).toBe(false);
    });

    it('validates absolute clip times and clamps them to available media', () => {
        const clip = { ...defaultEntry, StartSeconds: 15, EndSeconds: 45 };
        expect(validClip(clip)).toBe(true);
        for (const value of [ 0, 15, 14, 16.5, Infinity ]) {
            expect(validClip({ ...clip, EndSeconds: value })).toBe(false);
        }
        expect(validClip({ ...clip, StartSeconds: -1 })).toBe(false);
        expect(clipBounds(clip, 120)).toEqual({ start: 15, end: 45 });
        expect(clipBounds(clip, 30)).toEqual({ start: 15, end: 30 });
        expect(clipBounds(clip, 10)).toEqual({ start: 0, end: 10 });
        expect(clipBounds({ ...clip, EndSeconds: null }, 120)).toEqual({ start: 15, end: 120 });
    });

    it('does not publish an invalid video selection', () => {
        expect(validEntry({ ...defaultEntry, Media: 'Local' })).toBe(false);
        expect(validEntry({ ...defaultEntry, Media: 'Upload', Trailer: 'file.mp4' })).toBe(false);
        expect(validEntry({ ...defaultEntry, Media: 'Upload', Trailer: 'a'.repeat(32) + '.mp4' })).toBe(true);
        expect(validEntry({ ...defaultEntry, Media: 'YouTube', Trailer: 'abc_DEF-123' })).toBe(true);
    });
});

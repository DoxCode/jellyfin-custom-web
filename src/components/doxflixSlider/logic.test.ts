import { describe, expect, it } from 'vitest';

import { autoplay, clipBounds, interval, ordered, time, validClip, validEntry, videoLayout, youtubeId } from './logic';
import { defaultConfiguration, defaultEntry } from './model';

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

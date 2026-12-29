import { describe, expect, it } from 'vitest';

import { interval, ordered, time, validEntry, youtubeId } from './logic';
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

    it('does not publish an invalid video selection', () => {
        expect(validEntry({ ...defaultEntry, Media: 'Local' })).toBe(false);
        expect(validEntry({ ...defaultEntry, Media: 'Upload', Trailer: 'file.mp4' })).toBe(false);
        expect(validEntry({ ...defaultEntry, Media: 'Upload', Trailer: 'a'.repeat(32) + '.mp4' })).toBe(true);
        expect(validEntry({ ...defaultEntry, Media: 'YouTube', Trailer: 'abc_DEF-123' })).toBe(true);
    });
});

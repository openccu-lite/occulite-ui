import {describe, expect, it} from 'vitest';

import {formatDateTime, formatDuration, formatFullStamp, formatShortStamp, formatTime} from './format.js';

describe('formatTime and formatDateTime', () => {
    const timestamp = Date.parse('2026-09-05T09:57:02Z');

    it('prints a 24-hour time and a date plus time', () => {
        expect(formatTime(timestamp, 'de-DE')).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        expect(formatDateTime(timestamp, 'de-DE')).toMatch(/^\d.*\d{2}:\d{2}:\d{2}$/);
    });
});

describe('formatDuration', () => {
    it('switches from milliseconds to seconds at one second', () => {
        expect(formatDuration(0)).toBe('0 ms');
        expect(formatDuration(184.4)).toBe('184 ms');
        expect(formatDuration(999)).toBe('999 ms');
        expect(formatDuration(1000)).toBe('1.00 s');
        expect(formatDuration(1902)).toBe('1.90 s');
    });
});

describe('formatShortStamp', () => {
    const now = new Date(2026, 11, 11, 16, 0, 0);
    const at = (...parts: [number, number, number, number, number, number?]): number =>
        new Date(parts[0], parts[1], parts[2], parts[3], parts[4], parts[5] ?? 0).getTime();

    it('shows the time alone today, with seconds unless told otherwise', () => {
        expect(formatShortStamp(at(2026, 11, 11, 15, 15, 54), {locale: 'de', now})).toBe('15:15:54');
        expect(formatShortStamp(at(2026, 11, 11, 0, 0, 1), {locale: 'en', now})).toBe('00:00:01');
        expect(formatShortStamp(at(2026, 11, 11, 15, 15, 54), {locale: 'de', now, seconds: false})).toBe('15:15');
    });

    it('names yesterday and tomorrow in the locale', () => {
        expect(formatShortStamp(at(2026, 11, 12, 8, 17), {locale: 'de', now})).toBe('morgen 08:17');
        expect(formatShortStamp(at(2026, 11, 10, 8, 17), {locale: 'de', now})).toBe('gestern 08:17');
        expect(formatShortStamp(at(2026, 11, 12, 8, 17), {locale: 'en', now})).toBe('tomorrow 08:17');
        expect(formatShortStamp(at(2026, 11, 10, 23, 59), {locale: 'en', now})).toBe('yesterday 23:59');
    });

    it('shows day and month in the same year, the short date in another', () => {
        expect(formatShortStamp(at(2026, 10, 12, 8, 17), {locale: 'de', now})).toBe('12.11. 08:17');
        expect(formatShortStamp(at(2026, 10, 12, 8, 17), {locale: 'en', now})).toBe('11/12 08:17');
        expect(formatShortStamp(at(2025, 10, 12, 8, 17), {locale: 'de', now})).toBe('12.11.25');
        expect(formatShortStamp(at(2027, 0, 2, 8, 17), {locale: 'de', now})).toBe('02.01.27');
    });

    it('counts calendar days, not 24 hours', () => {
        const late = new Date(2026, 11, 11, 23, 59, 0);
        expect(formatShortStamp(at(2026, 11, 12, 0, 1), {locale: 'en', now: late})).toBe('tomorrow 00:01');
        expect(formatShortStamp(at(2026, 11, 11, 0, 1), {locale: 'en', now: late.getTime()})).toBe('00:01:00');
    });

    it('takes the clock when no now is given', () => {
        expect(formatShortStamp(Date.now() - 1000, {locale: 'de'})).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    });

    it('puts the whole stamp into formatFullStamp', () => {
        expect(formatFullStamp(at(2026, 11, 11, 15, 15, 54), 'de')).toBe('11.12.2026, 15:15:54');
        expect(formatFullStamp(at(2026, 11, 11, 15, 15, 54), 'en')).toBe('Dec 11, 2026, 15:15:54');
    });
});

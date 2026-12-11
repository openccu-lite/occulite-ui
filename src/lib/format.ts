/** `14:22:41` - a time of day, 24-hour, in the given locale. */
export function formatTime(timestamp: number, locale?: string): string {
    return new Date(timestamp).toLocaleTimeString(locale, {hour12: false});
}

/** The date and the time, for where the day matters. */
export function formatDateTime(timestamp: number, locale?: string): string {
    const date = new Date(timestamp);
    return `${date.toLocaleDateString(locale)} ${date.toLocaleTimeString(locale, {hour12: false})}`;
}

/** `184 ms`, `1.20 s` - a duration. */
export function formatDuration(durationMs: number): string {
    if (durationMs < 1000) {
        return `${Math.round(durationMs)} ms`;
    }
    return `${(durationMs / 1000).toFixed(2)} s`;
}

export interface ShortStampOptions {
    /** The locale (`de`, `en-GB`); the browser's when absent. */
    readonly locale?: string | undefined;
    /** Seconds in a time of today (`15:15:54`); on by default. The other days show minutes. */
    readonly seconds?: boolean | undefined;
    /** What counts as now - a test's fixed clock; `Date.now()` by default. */
    readonly now?: number | Date | undefined;
}

/** The local calendar day of a moment, as a count of days, so two days can be subtracted. */
function dayNumber(date: Date): number {
    return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/**
 * A point in time, as short as the day allows - for a table cell or a list line:
 *
 * - today: the time alone, `15:15:54`;
 * - yesterday and tomorrow: the word and the time, `tomorrow 08:17` / `morgen 08:17`;
 * - another day of this year: day, month and time, `12.11., 08:17` / `11/12, 08:17`;
 * - another year: the short date, `12.11.25`.
 *
 * Put {@link formatFullStamp} into the element's `title`, so nothing is lost (`TimeStamp` does both).
 * The words come from `Intl.RelativeTimeFormat`, so they follow the locale without a catalogue.
 */
export function formatShortStamp(timestamp: number, options: ShortStampOptions = {}): string {
    const {locale, seconds = true} = options;
    const date = new Date(timestamp);
    const now = options.now === undefined ? new Date() : new Date(options.now);
    const days = dayNumber(date) - dayNumber(now);
    const time = date.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
        ...(seconds && days === 0 ? {second: '2-digit'} : {}),
        hour12: false,
    });
    if (days === 0) {
        return time;
    }
    if (days === 1 || days === -1) {
        const word = new Intl.RelativeTimeFormat(locale, {numeric: 'auto'}).format(days, 'day');
        return `${word} ${time}`;
    }
    if (date.getFullYear() === now.getFullYear()) {
        const day = date.toLocaleDateString(locale, {day: '2-digit', month: '2-digit'});
        return `${day} ${time}`;
    }
    return date.toLocaleDateString(locale, {dateStyle: 'short'});
}

/** The whole stamp, for a tooltip: the date and the time with seconds, `11.12.2026, 15:15:54`. */
export function formatFullStamp(timestamp: number, locale?: string): string {
    return new Date(timestamp).toLocaleString(locale, {dateStyle: 'medium', timeStyle: 'medium', hour12: false});
}

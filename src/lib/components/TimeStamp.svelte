<script lang="ts">
    import {i18n} from '../i18n/i18n.svelte.js';
    import {formatFullStamp, formatShortStamp} from '../format.js';

    /**
     * A point in time, as short as the day allows (`formatShortStamp`: today the time alone,
     * yesterday and tomorrow by name, else the date), with the full stamp in the tooltip and in
     * the `datetime` of the `<time>` element.
     */
    interface Props {
        /** Milliseconds since the epoch, or a `Date`. */
        value: number | Date;
        /** The locale; the page's language by default. */
        locale?: string | undefined;
        /** Seconds in today's time; on by default. */
        seconds?: boolean;
        /** "Now" for the comparison; the clock by default. A test passes a fixed one. */
        now?: number | Date | undefined;
        testId?: string | undefined;
    }

    let {value, locale = undefined, seconds = true, now = undefined, testId = undefined}: Props = $props();

    const shownLocale = $derived(locale ?? i18n.language);
    const time = $derived(typeof value === 'number' ? value : value.getTime());
</script>

<time datetime={new Date(time).toISOString()} title={formatFullStamp(time, shownLocale)} data-testid={testId}
    >{formatShortStamp(time, {locale: shownLocale, seconds, now})}</time
>

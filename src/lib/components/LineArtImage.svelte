<script lang="ts">
    import type {Snippet} from 'svelte';

    /**
     * A product picture that is a line drawing on white - what a vendor ships for its devices -,
     * shown so that it looks cut out in both themes: dark lines on the page in light, light lines
     * on the page in dark.
     *
     * Such pictures come in two makes, often mixed in one set: with a transparent ground (the lines
     * vanish on a dark page) and with an opaque white one (a white tile on a dark page, and on any
     * tinted row in light). The theme's `--hmm-lineart-filter` turns the picture round in dark
     * (inverted, the hue put back, a little dimmer), and `--hmm-lineart-blend` lets the picture's
     * ground take the colour of what is behind it - multiply in light, screen in dark -, so both
     * makes look the same on a page, a table row, a hovered or a selected row.
     *
     * The box is `size` pixels square whatever the picture's own shape, and stays so when there is
     * no picture or it cannot be loaded: then `fallback` is drawn, or two letters of `label`.
     */
    interface Props {
        /** The picture's address; absent or empty: the fallback. */
        src?: string | undefined;
        /** The edge of the square box in pixels. */
        size?: number;
        /** What the picture shows (a type name): its tooltip, and the fallback's two letters. */
        label?: string;
        /** The alternative text; empty by default, as the name usually stands beside the picture. */
        alt?: string;
        /** Loaded when it comes into view (`lazy`, the default) or at once (`eager`). */
        loading?: 'lazy' | 'eager';
        /** Drawn instead of the two letters when there is no picture. */
        fallback?: Snippet | undefined;
        testId?: string | undefined;
    }

    let {
        src = undefined,
        size = 32,
        label = '',
        alt = '',
        loading = 'lazy',
        fallback = undefined,
        testId = undefined,
    }: Props = $props();

    /** The picture could not be loaded: the fallback takes its place, until `src` changes. */
    let broken = $state(false);
    $effect(() => {
        void src;
        broken = false;
    });
    const shown = $derived(src !== undefined && src !== '' && !broken);
    /** Two letters, so the placeholder still tells things apart at a small size. */
    const initials = $derived(
        label
            .replace(/[^\p{L}\p{N}]/gu, '')
            .slice(0, 2)
            .toUpperCase(),
    );
</script>

<span
    class="hmm-lineart"
    class:hmm-lineart-empty={!shown}
    style:width={`${size}px`}
    style:height={`${size}px`}
    style:font-size={`${Math.max(8, Math.round(size * 0.4))}px`}
    title={label === '' ? undefined : label}
    data-testid={testId}
    data-state={shown ? 'picture' : 'fallback'}
    >{#if shown}<img
            {src}
            {alt}
            {loading}
            width={size}
            height={size}
            onerror={() => (broken = true)}
        />{:else if fallback}{@render fallback()}{:else}{initials}{/if}</span
>

<style>
    .hmm-lineart {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        box-sizing: border-box;
        overflow: hidden;
        vertical-align: middle;
        line-height: 1;
    }

    .hmm-lineart img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        filter: var(--hmm-lineart-filter);
        mix-blend-mode: var(--hmm-lineart-blend);
    }

    /* drawn from tokens that follow the theme already: no filter, no blending */
    .hmm-lineart-empty {
        border: 1px solid var(--hmm-border-muted);
        border-radius: var(--hmm-radius);
        background: var(--hmm-bg-sunken);
        color: var(--hmm-fg-faint);
        font-weight: 600;
    }
</style>

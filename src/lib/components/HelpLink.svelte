<script lang="ts">
    import {t as kitT} from '../i18n/i18n.svelte.js';
    import {iconHelp} from '../icons/index.js';
    import Icon from './Icon.svelte';
    import Tooltip from './Tooltip.svelte';

    /**
     * The "?" after a heading that leads to the part of the documentation the heading is about.
     *
     * One size wherever it stands: the drawing is 20 px whatever the font around it, and the hit
     * area is `--hmm-target-size` (24 px with a mouse, 40 px under a finger) - larger than what is
     * drawn, so the line it stands in does not grow for it. Put it directly
     * after the heading it explains, never after a button; one per section is plenty.
     *
     * With `href` it is a link (a new tab by default); without, a button that calls `onclick` - an
     * app that opens its help in a panel of its own.
     */
    interface Props {
        /** Where the help is: a page of the documentation, best with the section's anchor. */
        href?: string | undefined;
        /** `_blank` by default; `_self` for help inside the app. */
        target?: string;
        /** Instead of a link: what a press does. */
        onclick?: (() => void) | undefined;
        /** The tooltip and accessible name: "Help: Conditions". The kit's "Help" by default. */
        label?: string | undefined;
        testId?: string | undefined;
    }

    let {
        href = undefined,
        target = '_blank',
        onclick = undefined,
        label = undefined,
        testId = undefined,
    }: Props = $props();

    const name = $derived(label ?? kitT('Help'));
</script>

<Tooltip text={name}>
    {#if href !== undefined}
        <a
            class="hmm-help-link"
            {href}
            {target}
            rel={target === '_blank' ? 'noopener' : undefined}
            aria-label={name}
            data-testid={testId}><Icon icon={iconHelp} size={20} /></a
        >
    {:else}
        <button type="button" class="hmm-help-link" aria-label={name} data-testid={testId} onclick={() => onclick?.()}
            ><Icon icon={iconHelp} size={20} /></button
        >
    {/if}
</Tooltip>

<style>
    /*
     * 20 px in the line, `--hmm-target-size` under the pointer: the hit area is a pseudo-element
     * around the drawing, so the heading's line does not grow with it.
     */
    .hmm-help-link {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 20px;
        height: 20px;
        padding: 0;
        border: none;
        border-radius: 50%;
        background: none;
        color: var(--hmm-fg-muted);
        font-size: 13px;
        line-height: 1;
        text-decoration: none;
        vertical-align: middle;
        cursor: pointer;
    }

    .hmm-help-link::before {
        content: '';
        position: absolute;
        inset: calc((20px - var(--hmm-target-size)) / 2);
        border-radius: 50%;
    }

    .hmm-help-link:hover {
        color: var(--hmm-link);
    }

    .hmm-help-link:focus-visible {
        outline: 2px solid var(--hmm-focus);
        outline-offset: -2px;
    }
</style>

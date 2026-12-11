<script lang="ts">
    import type {Snippet} from 'svelte';

    import {t as kitT} from '../i18n/i18n.svelte.js';
    import {iconAttention, iconError, iconInfo, iconRemove} from '../icons/index.js';
    import Icon from './Icon.svelte';

    /**
     * A notice in the page, where it belongs: above the list it is about, at the line that failed,
     * under a page's head. One shape for every kind of message, so the user does not have to learn
     * four (a banner, a red line, a bar, a toast):
     *
     * - **`info`** - something to know: a setting is pending, a list is empty for a reason.
     * - **`attention`** - something to look at, nothing failed: a link that is not there any more.
     * - **`error`** - something failed. Announced at once (`role="alert"`); the others politely.
     *
     * An optional action is the way out ("Retry", "Back to the list"), and an optional `ondismiss`
     * draws a close button. The toasts at the window's edge are `Notices`; this one stays put.
     * Say what happened and what the user can do, in their words - not the exception's text.
     */
    interface Props {
        kind?: 'info' | 'attention' | 'error';
        /** A short first line in bold. */
        title?: string | undefined;
        /** The text; or `children` for more than a sentence. */
        message?: string | undefined;
        children?: Snippet | undefined;
        /** The caption of the action button; drawn when `onaction` is given too. */
        actionLabel?: string | undefined;
        onaction?: (() => void) | undefined;
        /** Draws a close button. */
        ondismiss?: (() => void) | undefined;
        /** Fills the width of its container (the default) or stays as wide as its text. */
        block?: boolean;
        testId?: string | undefined;
    }

    let {
        kind = 'info',
        title = undefined,
        message = undefined,
        children = undefined,
        actionLabel = undefined,
        onaction = undefined,
        ondismiss = undefined,
        block = true,
        testId = undefined,
    }: Props = $props();

    const icon = $derived(kind === 'error' ? iconError : kind === 'attention' ? iconAttention : iconInfo);
    /** Read out before the text: the colour and the icon say it to the eye only. */
    const kindLabel = $derived(
        kind === 'error' ? kitT('Error') : kind === 'attention' ? kitT('Attention') : kitT('Note'),
    );
    const part = (name: string): string | undefined => (testId === undefined ? undefined : `${testId}-${name}`);
</script>

<div
    class={['hmm-inline-notice', `hmm-inline-notice-${kind}`]}
    class:hmm-inline-notice-inline={!block}
    role={kind === 'error' ? 'alert' : 'status'}
    data-testid={testId}
    data-kind={kind}
>
    <span class="hmm-inline-notice-icon"><Icon {icon} size={16} label={kindLabel} /></span>
    <div class="hmm-inline-notice-body">
        {#if title !== undefined}<strong class="hmm-inline-notice-title">{title}</strong>{/if}
        {#if children}{@render children()}{:else if message !== undefined}<span>{message}</span>{/if}
    </div>
    {#if actionLabel !== undefined && onaction !== undefined}
        <button
            type="button"
            class="hmm-button hmm-inline-notice-action"
            data-testid={part('action')}
            onclick={onaction}>{actionLabel}</button
        >
    {/if}
    {#if ondismiss !== undefined}
        <button
            type="button"
            class="hmm-inline-notice-close"
            aria-label={kitT('Dismiss')}
            data-testid={part('dismiss')}
            onclick={ondismiss}><Icon icon={iconRemove} size={14} /></button
        >
    {/if}
</div>

<style>
    .hmm-inline-notice {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        box-sizing: border-box;
        padding: 7px 8px 7px 10px;
        border: 1px solid transparent;
        border-left-width: 3px;
        border-radius: var(--hmm-radius);
        line-height: 1.4;
    }

    .hmm-inline-notice-inline {
        display: inline-flex;
    }

    .hmm-inline-notice-info {
        border-color: var(--hmm-info-bg);
        border-left-color: var(--hmm-accent);
        background: var(--hmm-info-bg);
        color: var(--hmm-fg);
    }

    .hmm-inline-notice-attention {
        border-color: var(--hmm-warn-bg);
        border-left-color: var(--hmm-warn);
        background: var(--hmm-warn-bg);
        color: var(--hmm-fg);
    }

    .hmm-inline-notice-error {
        border-color: var(--hmm-error-bg);
        border-left-color: var(--hmm-error);
        background: var(--hmm-error-bg);
        color: var(--hmm-fg);
    }

    /* the icon carries the kind's colour; the text stays the page's ink */
    .hmm-inline-notice-icon {
        display: flex;
        flex: none;
        padding-top: 1px;
    }

    .hmm-inline-notice-info .hmm-inline-notice-icon {
        color: var(--hmm-info-ink);
    }

    .hmm-inline-notice-attention .hmm-inline-notice-icon {
        color: var(--hmm-warn-ink);
    }

    .hmm-inline-notice-error .hmm-inline-notice-icon {
        color: var(--hmm-error-ink);
    }

    .hmm-inline-notice-body {
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex: 1 1 auto;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .hmm-inline-notice-action {
        flex: none;
        align-self: center;
    }

    .hmm-inline-notice-close {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: var(--hmm-target-size);
        height: var(--hmm-target-size);
        margin: -3px -4px -3px 0;
        padding: 0;
        border: none;
        border-radius: var(--hmm-radius);
        background: none;
        color: var(--hmm-fg-muted);
        cursor: pointer;
    }

    .hmm-inline-notice-close:hover {
        background: var(--hmm-control-bg-hover);
        color: var(--hmm-fg);
    }
</style>

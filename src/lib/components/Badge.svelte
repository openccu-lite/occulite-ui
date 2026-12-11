<script lang="ts">
    import type {Snippet} from 'svelte';

    /**
     * A small label on a row, a heading or an icon. Three kinds, so colour keeps meaning "look
     * here":
     *
     * - **`status`** - a state: active, faulty, paused, a result. A tinted ground and coloured
     *   text, by `tone`.
     * - **`tag`** - a label: a type, a kind, a mark, a channel letter. Grey ground, no border.
     * - **`count`** - a number: unread messages, alarms. A round pill in the accent, or by `tone`.
     *
     * A badge whose text changes with a state must not move what is around it: give it a `width`
     * (the longest text it can have) and it keeps that box, cutting a longer text with an ellipsis
     * and its `title`. A count has a minimum width and tabular figures for the same reason.
     */
    interface Props {
        kind?: 'status' | 'tag' | 'count';
        /** The colour of a `status` or `count`; a `tag` is always grey. */
        tone?: 'neutral' | 'info' | 'ok' | 'attention' | 'error' | undefined;
        /** The text; or `children`. */
        label?: string | number | undefined;
        children?: Snippet | undefined;
        /** A fixed box, as CSS (`6rem`, `80px`): the badge keeps it whatever it says. */
        width?: string | undefined;
        /** The tooltip; the label by default when the label is cut. */
        title?: string | undefined;
        testId?: string | undefined;
    }

    let {
        kind = 'tag',
        tone = undefined,
        label = undefined,
        children = undefined,
        width = undefined,
        title = undefined,
        testId = undefined,
    }: Props = $props();

    /** A count is in the accent unless told otherwise, a status grey. */
    const shade = $derived(tone ?? (kind === 'count' ? 'info' : 'neutral'));
    const tooltip = $derived(title ?? (width !== undefined && label !== undefined ? String(label) : undefined));
</script>

<span
    class={['hmm-badge', `hmm-badge-${kind}`, kind !== 'tag' && `hmm-badge-tone-${shade}`]}
    style:width
    title={tooltip}
    data-testid={testId}
    data-kind={kind}
    data-tone={kind === 'tag' ? undefined : shade}
    >{#if children}{@render children()}{:else}{label}{/if}</span
>

<style>
    .hmm-badge {
        display: inline-block;
        box-sizing: border-box;
        max-width: 100%;
        height: 18px;
        padding: 0 6px;
        overflow: hidden;
        border-radius: 9px;
        font-size: var(--hmm-font-size-small);
        font-weight: 600;
        line-height: 18px;
        text-align: center;
        text-overflow: ellipsis;
        vertical-align: middle;
        white-space: nowrap;
    }

    .hmm-badge-tag {
        border-radius: var(--hmm-radius);
        background: var(--hmm-tag-bg);
        color: var(--hmm-tag-fg);
        font-weight: 400;
    }

    .hmm-badge-count {
        min-width: 18px;
        padding: 0 5px;
        font-variant-numeric: tabular-nums;
    }

    .hmm-badge-status.hmm-badge-tone-neutral {
        background: var(--hmm-tag-bg);
        color: var(--hmm-tag-fg);
    }

    .hmm-badge-status.hmm-badge-tone-info {
        background: var(--hmm-info-bg);
        color: var(--hmm-info-ink);
    }

    .hmm-badge-status.hmm-badge-tone-ok {
        background: var(--hmm-ok-bg);
        color: var(--hmm-ok-ink);
    }

    .hmm-badge-status.hmm-badge-tone-attention {
        background: var(--hmm-warn-bg);
        color: var(--hmm-warn-ink);
    }

    .hmm-badge-status.hmm-badge-tone-error {
        background: var(--hmm-error-bg);
        color: var(--hmm-error-ink);
    }

    .hmm-badge-count.hmm-badge-tone-neutral {
        background: var(--hmm-tag-bg);
        color: var(--hmm-tag-fg);
    }

    .hmm-badge-count.hmm-badge-tone-info {
        background: var(--hmm-accent);
        color: var(--hmm-accent-fg);
    }

    .hmm-badge-count.hmm-badge-tone-ok {
        background: var(--hmm-ok-bg);
        color: var(--hmm-ok-ink);
    }

    .hmm-badge-count.hmm-badge-tone-attention {
        background: var(--hmm-warn-bg);
        color: var(--hmm-warn-ink);
    }

    .hmm-badge-count.hmm-badge-tone-error {
        background: var(--hmm-danger-bg);
        color: var(--hmm-danger-fg);
    }
</style>

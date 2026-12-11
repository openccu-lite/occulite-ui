<script lang="ts">
    import type {Snippet} from 'svelte';

    import {isIconData} from '../icons/index.js';
    import Icon from './Icon.svelte';
    import {activeNavId, navActionKind, navItem, type NavAction, type NavItem} from './navigation.js';
    import Tabs from './Tabs.svelte';
    import Tooltip from './Tooltip.svelte';

    /**
     * The bar on top of an app: its name, its navigation as tabs, and a group of the page's own
     * items at the right - homematic-manager's bar, measured: one flat line of the header height
     * (`--hmm-header-height`, 36 px) on the header ground with a hairline under it, 10 px at the
     * sides, the tabs as tall as the bar and lying on the hairline, everything else in the middle
     * of the line. Nothing wraps inside the line: the tabs give way and scroll in their own strip.
     *
     * Below 64rem (1024 px) the bar is two such lines - the name and the page's items, then the
     * tabs over the whole width; `narrow={false}` keeps the one line, for an app with a minimum
     * width of its own.
     *
     * The navigation is data (`NavItem`), so an app can hand the same items, the same `active`
     * and the same `onnavigate` to another navigation component - `Sidebar` - and with
     * `actionItems` the group at the right as well.
     */
    interface Props {
        /** The app's name, drawn as the page's `h1`. */
        title?: string | undefined;
        /** Replaces the name: a logo, a control of the app's own. As tall as it likes up to the bar. */
        brand?: Snippet | undefined;
        /** The places of the app. With none the bar has no tabs. */
        items?: readonly NavItem[];
        /** The id of the open place. */
        active?: string;
        /** The user chose a place. Without `bind:active` the app sets `active` itself - after asking, say. */
        onnavigate?: ((id: string, item: NavItem) => void) | undefined;
        /** The accessible name of the navigation; the kit's "Tabs" by default. */
        navLabel?: string | undefined;
        /**
         * The group at the right as data, drawn before `actions`: a link or a button as a control
         * of the bar's 24 px that shows its icon - or, without one, its label - with the count
         * after it, and a text as the bar's small muted text. The same entries are a sidebar's foot.
         */
        actionItems?: readonly NavAction[];
        /**
         * The group at the right: a count, the version, a help link, the theme switch. Controls
         * keep their box; an element with the class `hmm-header-text` is muted, small text that is
         * cut when the line is short (give it a `title`).
         */
        actions?: Snippet | undefined;
        /** Two lines below 64rem. */
        narrow?: boolean;
        testId?: string | undefined;
    }

    let {
        title = undefined,
        brand = undefined,
        items = [],
        active = $bindable(''),
        onnavigate = undefined,
        navLabel = undefined,
        actionItems = [],
        actions = undefined,
        narrow = true,
        testId = undefined,
    }: Props = $props();

    let root = $state<HTMLElement | undefined>(undefined);
    const shown = $derived(activeNavId(items, active));

    function select(id: string): void {
        const item = navItem(items, id);
        if (item !== undefined) {
            onnavigate?.(id, item);
        }
    }

    /** The tabs are cut at the start or the end of their strip: a fade says there is more. */
    let cutStart = $state(false);
    let cutEnd = $state(false);

    $effect(() => {
        // the strip comes and goes with the items, and a new tab changes what fits
        void items.length;
        const strip = root?.querySelector<HTMLElement>('.hmm-tabs');
        if (!strip) {
            return;
        }
        const follow = (): void => {
            const rest = strip.scrollWidth - strip.clientWidth - strip.scrollLeft;
            cutStart = strip.scrollLeft > 1;
            cutEnd = rest > 1;
        };
        follow();
        strip.addEventListener('scroll', follow, {passive: true});
        const observer = new ResizeObserver(follow);
        observer.observe(strip);
        for (const tab of strip.children) {
            observer.observe(tab);
        }
        return () => {
            strip.removeEventListener('scroll', follow);
            observer.disconnect();
        };
    });

    // where the tabs scroll in their strip (a narrow window), the open one is brought into it
    $effect(() => {
        const tab = root?.querySelector(`[role="tab"][aria-selected="true"]`);
        void shown;
        tab?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    });
</script>

<header
    class="hmm-header"
    class:hmm-header-narrow={narrow}
    class:hmm-header-cut-start={cutStart}
    class:hmm-header-cut-end={cutEnd}
    data-testid={testId}
    bind:this={root}
>
    {#if brand}
        <div class="hmm-header-brand">{@render brand()}</div>
    {:else if title !== undefined}
        <h1 class="hmm-header-title">{title}</h1>
    {/if}
    {#if items.length > 0}
        <!--
            The tabs take the choice and hand it on: with `bind:active` on the header the bar
            follows at once, without it the app decides (a page with unsaved changes asks first).
        -->
        <Tabs
            tabs={[...items]}
            bind:active={() => shown, (id) => (active = id)}
            onselect={select}
            label={navLabel}
            testId={testId === undefined ? undefined : `${testId}-nav`}
        />
    {/if}
    {#if actions || actionItems.length > 0}
        <div class="hmm-header-actions" data-testid={testId === undefined ? undefined : `${testId}-actions`}>
            {#each actionItems as action (action.id)}
                {@const kind = navActionKind(action)}
                {@const badge = action.badge === undefined || action.badge === '' ? '' : String(action.badge)}
                {#if kind === 'text'}
                    <span class="hmm-header-text" title={action.title ?? action.label} data-action={action.id}
                        >{action.label}{badge === '' ? '' : ` (${badge})`}</span
                    >
                {:else}
                    <Tooltip text={action.title ?? (action.icon === undefined ? '' : action.label)}>
                        <!-- svelte-ignore a11y_no_static_element_interactions (a link or a button) -->
                        <svelte:element
                            this={kind === 'link' ? 'a' : 'button'}
                            class="hmm-button hmm-header-action"
                            class:hmm-header-danger={action.tone === 'danger'}
                            type={kind === 'link' ? undefined : 'button'}
                            href={action.href}
                            target={action.target}
                            rel={action.target === '_blank' ? 'noopener' : undefined}
                            aria-label={action.icon === undefined
                                ? undefined
                                : badge === ''
                                  ? action.label
                                  : `${action.label} (${badge})`}
                            data-action={action.id}
                            onclick={kind === 'link' ? undefined : action.onclick}
                        >
                            {#if isIconData(action.icon)}<Icon icon={action.icon} />{:else}{action.icon ??
                                    action.label}{/if}
                            {#if badge !== ''}<span class="hmm-header-count">{badge}</span>{/if}
                        </svelte:element>
                    </Tooltip>
                {/if}
            {/each}
            {#if actions}{@render actions()}{/if}
        </div>
    {/if}
</header>

<style>
    .hmm-header {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        height: var(--hmm-header-height);
        padding: 0 10px;
        background: var(--hmm-header-bg);
        border-bottom: 1px solid var(--hmm-border);
        flex: 0 0 auto;
    }

    .hmm-header-title {
        flex: none;
        font-size: 1.05rem;
        font-weight: 600;
        line-height: 1;
        margin: 0 4px 0 0;
    }

    .hmm-header-brand {
        display: flex;
        align-items: center;
        flex: none;
    }

    /* The tabs give way before the bar grows, and scroll: a scroll bar would take its height from them. */
    .hmm-header > :global(.hmm-tabs) {
        flex: 0 1 auto;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
    }

    .hmm-header > :global(.hmm-tabs > .hmm-tab) {
        flex: none;
    }

    /*
     * Tabs cut at an edge of their strip fade out there, so a cut tab reads as "there is more,
     * swipe" rather than as a word broken off. A mask, not a colour: it works on any ground.
     */
    .hmm-header-cut-end > :global(.hmm-tabs) {
        mask-image: linear-gradient(to left, transparent, black 32px);
    }

    .hmm-header-cut-start > :global(.hmm-tabs) {
        mask-image: linear-gradient(to right, transparent, black 32px);
    }

    .hmm-header-cut-start.hmm-header-cut-end > :global(.hmm-tabs) {
        mask-image: linear-gradient(to right, transparent, black 32px, black calc(100% - 32px), transparent);
    }

    .hmm-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        /* gives way before the bar grows: a text is cut (its tooltip says it), a control keeps its box */
        flex: 0 1 auto;
        min-width: 0;
        margin-left: auto;
    }

    .hmm-header-actions > :global(:not(.hmm-header-text)) {
        flex: none;
    }

    /* an entry of `actionItems`: a control of the bar's 24 px, whatever element it is */
    .hmm-header-action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        box-sizing: border-box;
        min-width: var(--hmm-control-height);
        height: var(--hmm-control-height);
        min-height: 0;
        padding: 0 6px;
        color: var(--hmm-fg);
        font-size: var(--hmm-font-size-small);
        line-height: 1;
        text-decoration: none;
        white-space: nowrap;
    }

    .hmm-header-danger {
        border-color: var(--hmm-danger-bg);
        background: var(--hmm-danger-bg);
        color: var(--hmm-danger-fg);
        font-weight: 600;
    }

    .hmm-header-danger:hover:not(:disabled) {
        background: var(--hmm-danger-bg);
        filter: brightness(1.08);
    }

    .hmm-header-actions > :global(.hmm-header-text) {
        flex: 0 1 auto;
        min-width: 0;
        max-width: 11rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--hmm-fg-muted);
        font-size: var(--hmm-font-size-small);
    }

    /* Two lines of the bar's height: the name and the page's items, then the tabs over the whole width. */
    @media (max-width: 64rem) {
        .hmm-header-narrow {
            flex-wrap: wrap;
            height: auto;
            row-gap: 0;
        }

        .hmm-header-narrow > .hmm-header-title,
        .hmm-header-narrow > .hmm-header-brand,
        .hmm-header-narrow > .hmm-header-actions {
            display: flex;
            align-items: center;
            height: calc(var(--hmm-header-height) - 1px);
        }

        /* the group takes what the name leaves and never a line of its own: its texts are cut first */
        .hmm-header-narrow > .hmm-header-actions {
            flex: 1 1 0;
            justify-content: flex-end;
        }

        .hmm-header-narrow > :global(.hmm-tabs) {
            order: 3;
            flex: 0 0 100%;
            /* the hairline between the two lines, then tabs as tall as the bar's */
            height: calc(var(--hmm-header-height) + 1px);
            box-sizing: border-box;
            border-top: 1px solid var(--hmm-border);
        }
    }
</style>

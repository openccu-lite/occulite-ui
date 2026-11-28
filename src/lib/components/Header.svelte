<script lang="ts">
    import type {Snippet} from 'svelte';

    import {activeNavId, navItem, type NavItem} from './navigation.js';
    import Tabs from './Tabs.svelte';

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
     * and the same `onnavigate` to another navigation component.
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

    // where the tabs scroll in their strip (a narrow window), the open one is brought into it
    $effect(() => {
        const tab = root?.querySelector(`[role="tab"][aria-selected="true"]`);
        void shown;
        tab?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    });
</script>

<header class="hmm-header" class:hmm-header-narrow={narrow} data-testid={testId} bind:this={root}>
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
    {#if actions}
        <div class="hmm-header-actions" data-testid={testId === undefined ? undefined : `${testId}-actions`}>
            {@render actions()}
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

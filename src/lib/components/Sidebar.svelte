<script lang="ts">
    import type {Snippet} from 'svelte';

    import {t as kitT} from '../i18n/i18n.svelte.js';
    import {iconMenu, isIconData} from '../icons/index.js';
    import Icon from './Icon.svelte';
    import {activeNavId, navActionKind, navItem, navMark, type NavAction, type NavItem} from './navigation.js';
    import Tooltip from './Tooltip.svelte';

    /**
     * An app's navigation as a panel at the side, in place of the bar on top (`Header`): the
     * name, the places one under the other with an icon each, and at the foot the group that
     * goes with the navigation. It takes the header's navigation props - `items`, `active`,
     * `onnavigate` - so an app swaps one for the other without touching its routes.
     *
     * - **Folded** (`bind:folded`) the panel is a rail of icons (`--hmm-sidebar-rail`, 44 px):
     *   every entry keeps its place and its height, the labels become tooltips and accessible
     *   names, a badge sits on its icon.
     * - **Below 48rem** (768 px) the rail is all that takes room; the button on top opens the
     *   whole panel over the page, as a drawer, and a choice, Escape or a click beside it closes
     *   it again. `narrow={false}` keeps the desktop's panel at every width.
     *
     * The panel has no line across the page: inside openccu-lite's shell, whose own bar is on
     * top, the app adds no second one. Put it beside the page in a row
     * (`display: flex; height: 100%`), not above it.
     */
    interface Props {
        /** The app's name, drawn as the page's `h1` beside the fold button; hidden while folded. */
        title?: string | undefined;
        /** Replaces the name: a logo. Hidden while folded. */
        brand?: Snippet | undefined;
        /** The places of the app. */
        items?: readonly NavItem[];
        /** The id of the open place. */
        active?: string;
        /** The user chose a place. Without `bind:active` the app sets `active` itself - after asking, say. */
        onnavigate?: ((id: string, item: NavItem) => void) | undefined;
        /** The accessible name of the navigation; the kit's "Navigation" by default. */
        navLabel?: string | undefined;
        /**
         * The group at the foot, as data: a count that leads somewhere, the version, a help
         * link. A folded panel shows each entry's icon; a text without one is left out there.
         * The group stands on the panel's lower edge, so an entry that comes and goes belongs
         * first: the ones after it keep their place.
         */
        actionItems?: readonly NavAction[];
        /** Below the group, what data cannot say: a control of the app's own. It is told whether the panel is folded. */
        foot?: Snippet<[{folded: boolean}]> | undefined;
        /** The panel is a rail of icons. The app keeps the choice (in its storage, say). */
        folded?: boolean;
        onfoldchange?: ((folded: boolean) => void) | undefined;
        /** Below 48rem the rail, and the panel as a drawer over the page. */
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
        foot = undefined,
        folded = $bindable(false),
        onfoldchange = undefined,
        narrow = true,
        testId = undefined,
    }: Props = $props();

    /** The width below which the panel is a drawer. */
    const NARROW = '(max-width: 48rem)';

    let small = $state(false);
    let drawer = $state(false);
    let toggle = $state<HTMLButtonElement | undefined>(undefined);

    const shown = $derived(activeNavId(items, active));
    const compact = $derived(narrow && small);
    /** What is drawn now: the rail, or the whole panel. */
    const rail = $derived(compact ? !drawer : folded);
    const label = $derived(navLabel ?? kitT('Navigation'));
    const toggleText = $derived(rail ? kitT('Expand navigation') : kitT('Collapse navigation'));
    const part = (name: string): string | undefined => (testId === undefined ? undefined : `${testId}-${name}`);

    $effect(() => {
        const query = window.matchMedia(NARROW);
        const follow = (): void => {
            small = query.matches;
            if (!query.matches) {
                drawer = false;
            }
        };
        follow();
        query.addEventListener('change', follow);
        return () => {
            query.removeEventListener('change', follow);
        };
    });

    function fold(): void {
        if (compact) {
            drawer = !drawer;
            return;
        }
        folded = !folded;
        onfoldchange?.(folded);
    }

    function close(): void {
        if (drawer) {
            drawer = false;
            toggle?.focus();
        }
    }

    function select(id: string): void {
        const item = navItem(items, id);
        if (item === undefined) {
            return;
        }
        drawer = false;
        active = id;
        onnavigate?.(id, item);
    }

    /**
     * A plain click is the app's (it may ask before it leaves a place); a click that asks the
     * browser for a new tab or window is the link's own.
     */
    function choose(event: MouseEvent, id: string): void {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }
        event.preventDefault();
        select(id);
    }

    function act(action: NavAction): void {
        drawer = false;
        action.onclick?.();
    }

    /** Up and down walk the entries, as the arrow keys walk the header's tabs. */
    function onKeyDown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            close();
            return;
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
            return;
        }
        const entries = [
            ...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
                'a.hmm-sidebar-item, button.hmm-sidebar-item',
            ),
        ];
        const index = entries.indexOf(document.activeElement as HTMLElement);
        if (index < 0) {
            return;
        }
        event.preventDefault();
        entries[(index + (event.key === 'ArrowDown' ? 1 : -1) + entries.length) % entries.length]?.focus();
    }

    const withBadge = (text: string, badge: string | number | undefined): string =>
        badge === undefined || badge === '' ? text : `${text} (${String(badge)})`;
</script>

{#snippet mark(
    icon: NavItem['icon'],
    text: string,
    badge: string | number | undefined,
    tone: NavItem['badgeTone'] = undefined,
)}
    <span class="hmm-sidebar-icon" aria-hidden="true">
        {#if isIconData(icon)}<Icon {icon} size={18} />{:else}{icon ?? navMark(text)}{/if}
        {#if rail && badge !== undefined && badge !== ''}<span
                class="hmm-sidebar-dot"
                class:hmm-sidebar-dot-danger={tone === 'danger'}
                class:hmm-sidebar-dot-attention={tone === 'attention'}>{badge}</span
            >{/if}
    </span>
{/snippet}

{#snippet words(text: string, badge: string | number | undefined, tone: NavItem['badgeTone'] = undefined)}
    <span class="hmm-sidebar-label">{text}</span>
    {#if badge !== undefined && badge !== ''}<span
            class="hmm-sidebar-badge"
            class:hmm-sidebar-badge-danger={tone === 'danger'}
            class:hmm-sidebar-badge-attention={tone === 'attention'}>{badge}</span
        >{/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions (the keys of the entries inside: arrows, Escape) -->
<div
    class="hmm-sidebar"
    class:hmm-sidebar-rail={rail}
    class:hmm-sidebar-compact={compact}
    class:hmm-sidebar-drawer={compact && drawer}
    data-testid={testId}
    onkeydown={onKeyDown}
>
    {#if compact && drawer}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div class="hmm-sidebar-scrim" data-testid={part('scrim')} onclick={close}></div>
    {/if}
    <div class="hmm-sidebar-panel" data-testid={part('panel')}>
        <div class="hmm-sidebar-head">
            <Tooltip text={toggleText} side="beside">
                <button
                    type="button"
                    class="hmm-sidebar-toggle"
                    aria-label={toggleText}
                    aria-expanded={!rail}
                    data-testid={part('toggle')}
                    bind:this={toggle}
                    onclick={fold}
                >
                    <Icon icon={iconMenu} size={18} />
                </button>
            </Tooltip>
            {#if !rail}
                {#if brand}
                    <div class="hmm-sidebar-brand">{@render brand()}</div>
                {:else if title !== undefined}
                    <h1 class="hmm-sidebar-title" {title}>{title}</h1>
                {/if}
            {/if}
        </div>
        <nav class="hmm-sidebar-nav" aria-label={label} data-testid={part('nav')}>
            <ul>
                {#each items as item, index (item.id)}
                    <li class:hmm-sidebar-separated={item.separated === true && index > 0}>
                        <Tooltip text={rail ? withBadge(item.label, item.badge) : ''} side="beside">
                            <svelte:element
                                this={item.href === undefined ? 'button' : 'a'}
                                class="hmm-sidebar-item"
                                class:hmm-sidebar-active={item.id === shown}
                                type={item.href === undefined ? 'button' : undefined}
                                href={item.href}
                                aria-current={item.id === shown ? 'page' : undefined}
                                aria-label={rail ? withBadge(item.label, item.badge) : undefined}
                                data-nav={item.id}
                                onclick={(event: MouseEvent) => {
                                    choose(event, item.id);
                                }}
                            >
                                {@render mark(item.icon, item.label, item.badge, item.badgeTone)}
                                {#if !rail}{@render words(item.label, item.badge, item.badgeTone)}{/if}
                            </svelte:element>
                        </Tooltip>
                    </li>
                {/each}
            </ul>
        </nav>
        {#if actionItems.length > 0 || foot}
            <div class="hmm-sidebar-foot" data-testid={part('actions')}>
                {#each actionItems as action (action.id)}
                    {@const kind = navActionKind(action)}
                    {#if kind === 'text'}
                        {#if !rail}
                            <span
                                class="hmm-sidebar-item hmm-sidebar-text"
                                title={action.title ?? action.label}
                                data-action={action.id}
                            >
                                {#if action.icon !== undefined}{@render mark(
                                        action.icon,
                                        action.label,
                                        action.badge,
                                    )}{/if}
                                {@render words(action.label, action.badge)}
                            </span>
                        {:else if action.icon !== undefined}
                            <Tooltip text={action.title ?? withBadge(action.label, action.badge)} side="beside">
                                <span
                                    class="hmm-sidebar-item hmm-sidebar-text"
                                    role="img"
                                    aria-label={withBadge(action.label, action.badge)}
                                    data-action={action.id}
                                >
                                    {@render mark(action.icon, action.label, action.badge)}
                                </span>
                            </Tooltip>
                        {/if}
                    {:else}
                        <Tooltip
                            text={rail ? (action.title ?? withBadge(action.label, action.badge)) : (action.title ?? '')}
                            side="beside"
                        >
                            <svelte:element
                                this={kind === 'link' ? 'a' : 'button'}
                                class="hmm-sidebar-item"
                                class:hmm-sidebar-danger={action.tone === 'danger'}
                                type={kind === 'link' ? undefined : 'button'}
                                href={action.href}
                                target={action.target}
                                rel={action.target === '_blank' ? 'noopener' : undefined}
                                aria-label={rail ? withBadge(action.label, action.badge) : undefined}
                                data-action={action.id}
                                onclick={kind === 'link'
                                    ? undefined
                                    : () => {
                                          act(action);
                                      }}
                            >
                                {@render mark(action.icon, action.label, action.badge)}
                                {#if !rail}{@render words(action.label, action.badge)}{/if}
                            </svelte:element>
                        </Tooltip>
                    {/if}
                {/each}
                {#if foot}
                    <div class="hmm-sidebar-own" data-testid={part('foot')}>{@render foot({folded: rail})}</div>
                {/if}
            </div>
        {/if}
    </div>
</div>

<style>
    /*
        The box in the page's row: as wide as the panel, or as the rail. Below 48rem it is the
        rail whatever the panel does - the drawer lies over the page and moves nothing.
    */
    .hmm-sidebar {
        --hmm-sidebar-item: 32px;
        position: relative;
        flex: none;
        align-self: stretch;
        box-sizing: border-box;
        width: var(--hmm-sidebar-width, 13rem);
        height: 100%;
    }

    .hmm-sidebar-rail,
    .hmm-sidebar-compact {
        width: var(--hmm-sidebar-rail, 44px);
    }

    /* a finger needs more than a pointer - in the drawer of a narrow window, and on every touch screen */
    .hmm-sidebar-compact {
        --hmm-sidebar-item: 40px;
    }

    @media (pointer: coarse) {
        .hmm-sidebar {
            --hmm-sidebar-item: 40px;
        }

        /* as tall as the head allows: the head is the header height, 36 px */
        .hmm-sidebar .hmm-sidebar-toggle {
            height: var(--hmm-control-height);
        }
    }

    .hmm-sidebar-panel {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        background: var(--hmm-header-bg);
        border-right: 1px solid var(--hmm-border);
        overflow: hidden;
    }

    .hmm-sidebar-drawer > .hmm-sidebar-panel {
        position: fixed;
        z-index: 41;
        top: 0;
        bottom: 0;
        left: 0;
        width: min(var(--hmm-sidebar-width, 13rem), 85vw);
        height: auto;
        box-shadow: var(--hmm-shadow-menu);
        animation: hmm-sidebar-in 140ms ease-out;
    }

    .hmm-sidebar-scrim {
        position: fixed;
        z-index: 40;
        inset: 0;
        background: var(--hmm-backdrop);
    }

    @keyframes hmm-sidebar-in {
        from {
            transform: translateX(-100%);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .hmm-sidebar-drawer > .hmm-sidebar-panel {
            animation: none;
        }
    }

    /* The head is as tall as a bar would be, so the name stands where an app's name stands - without the bar's line. */
    .hmm-sidebar-head {
        display: flex;
        align-items: center;
        flex: none;
        gap: 6px;
        height: var(--hmm-header-height);
        padding: 0 6px;
    }

    .hmm-sidebar-toggle {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 31px;
        height: 28px;
        padding: 0;
        border: none;
        border-radius: var(--hmm-radius);
        background: none;
        color: var(--hmm-fg-muted);
        cursor: pointer;
    }

    .hmm-sidebar-toggle:hover {
        background: var(--hmm-control-bg-hover);
        color: var(--hmm-fg);
    }

    .hmm-sidebar-title {
        flex: 1 1 auto;
        min-width: 0;
        margin: 0;
        overflow: hidden;
        font-size: 1.05rem;
        font-weight: 600;
        line-height: 1.2;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .hmm-sidebar-brand {
        display: flex;
        align-items: center;
        flex: 1 1 auto;
        min-width: 0;
    }

    .hmm-sidebar-nav {
        flex: 1 1 auto;
        min-height: 0;
        padding: 4px 0;
        overflow: hidden auto;
        scrollbar-width: thin;
    }

    .hmm-sidebar-nav > ul {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .hmm-sidebar-nav li,
    .hmm-sidebar-foot {
        display: flex;
        flex-direction: column;
    }

    .hmm-sidebar-foot {
        flex: none;
        gap: 2px;
        padding: 4px 0 6px;
        border-top: 1px solid var(--hmm-border-muted);
    }

    .hmm-sidebar :global(.hmm-tooltip-anchor) {
        display: flex;
    }

    /*
        One entry: the icon in the rail's width, then the label and the count. Its box is the
        same whether it is the open place or not, and as tall folded as unfolded.
    */
    /* a place that begins a group of places: a line and a little air above it, folded too */
    .hmm-sidebar-separated {
        margin-top: 6px;
        padding-top: 6px;
        border-top: 1px solid var(--hmm-border-muted);
    }

    .hmm-sidebar-item {
        display: flex;
        align-items: center;
        flex: 1 1 auto;
        box-sizing: border-box;
        min-width: 0;
        height: var(--hmm-sidebar-item);
        margin: 0;
        padding: 0 10px 0 0;
        border: none;
        border-radius: 0;
        background: none;
        color: var(--hmm-fg-muted);
        font: inherit;
        font-weight: 500;
        text-align: left;
        text-decoration: none;
        white-space: nowrap;
    }

    a.hmm-sidebar-item,
    button.hmm-sidebar-item {
        cursor: pointer;
    }

    a.hmm-sidebar-item:hover:not(.hmm-sidebar-active),
    button.hmm-sidebar-item:hover:not(.hmm-sidebar-active) {
        background: var(--hmm-control-bg-hover);
        color: var(--hmm-fg);
    }

    .hmm-sidebar-active {
        background: var(--hmm-accent-bg);
        color: var(--hmm-fg);
        /* an inset shadow, not a border: the entry keeps its box, as the header's open tab does */
        box-shadow: inset 2px 0 0 var(--hmm-accent);
    }

    .hmm-sidebar-danger {
        color: var(--hmm-error);
        font-weight: 600;
    }

    .hmm-sidebar-text {
        color: var(--hmm-fg-muted);
        font-size: var(--hmm-font-size-small);
        font-weight: 400;
    }

    /* a text without an icon starts where the labels start */
    .hmm-sidebar-text > .hmm-sidebar-label:first-child {
        padding-left: 14px;
    }

    .hmm-sidebar-icon {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
        /* the rail's width less the panel's line */
        width: calc(var(--hmm-sidebar-rail, 44px) - 1px);
        font-size: 14px;
        font-weight: 600;
        line-height: 1;
    }

    .hmm-sidebar-label {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .hmm-sidebar-badge {
        flex: none;
        margin-left: 6px;
        color: var(--hmm-fg-muted);
        font-size: var(--hmm-font-size-small);
        font-weight: 400;
    }

    .hmm-sidebar-danger .hmm-sidebar-badge {
        color: inherit;
    }

    /* colour only: a weight would change the entry's width when the tone comes and goes */
    .hmm-sidebar-badge-danger {
        color: var(--hmm-error);
    }

    .hmm-sidebar-badge-attention {
        color: var(--hmm-warn);
    }

    /* the count of a folded entry, on its icon's shoulder */
    .hmm-sidebar-dot {
        position: absolute;
        top: -7px;
        left: calc(50% + 4px);
        box-sizing: border-box;
        min-width: 14px;
        height: 14px;
        padding: 0 3px;
        border-radius: 7px;
        background: var(--hmm-accent);
        color: var(--hmm-accent-fg);
        font-size: var(--hmm-font-size-tiny);
        font-weight: 600;
        line-height: 14px;
        text-align: center;
    }

    .hmm-sidebar-danger .hmm-sidebar-dot,
    .hmm-sidebar-dot-danger {
        background: var(--hmm-danger-bg);
        color: var(--hmm-danger-fg);
    }

    .hmm-sidebar-dot-attention {
        background: var(--hmm-warn);
        color: var(--hmm-bg);
    }

    .hmm-sidebar-own {
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: var(--hmm-sidebar-item);
        padding: 0 10px;
        overflow: hidden;
    }

    .hmm-sidebar-rail .hmm-sidebar-own {
        justify-content: center;
        padding: 0;
    }
</style>

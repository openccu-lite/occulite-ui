<script lang="ts">
    // A page with the panel at its side the way an app lays it out - a row as tall as the
    // window, the panel, then the page - and a foot the way an app fills it, for Sidebar.test.ts.
    import type {NavAction, NavItem} from './navigation.js';
    import Sidebar from './Sidebar.svelte';

    interface Props {
        items: readonly NavItem[];
        active: string;
        actionItems?: readonly NavAction[];
        folded?: boolean;
        narrow?: boolean;
        navLabel?: string | undefined;
        onnavigate?: ((id: string, item: NavItem) => void) | undefined;
        onfoldchange?: ((folded: boolean) => void) | undefined;
    }

    let {
        items,
        active,
        actionItems = [],
        folded = false,
        narrow = true,
        navLabel = undefined,
        onnavigate = undefined,
        onfoldchange = undefined,
    }: Props = $props();
</script>

<div style="display: flex; height: 100vh">
    <Sidebar
        title="Alarm"
        {items}
        {active}
        {actionItems}
        {folded}
        {narrow}
        {navLabel}
        {onnavigate}
        {onfoldchange}
        testId="side"
    >
        {#snippet foot({folded: isFolded})}
            <button class="hmm-button" data-testid="own" style="width: 26px; height: 24px; padding: 0">◐</button>
            {#if !isFolded}<span data-testid="own-text">Theme</span>{/if}
        {/snippet}
    </Sidebar>
    <main data-testid="page" style="flex: 1 1 auto; min-width: 0; overflow: auto">
        <p style="margin: 0; padding: 12px">The page.</p>
    </main>
</div>

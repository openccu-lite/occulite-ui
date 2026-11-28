<script lang="ts">
    // A bar with a group at the right the way an app fills it, for Header.test.ts: a snippet made
    // in a test has one root element, and the group's items have to be its direct children.
    import Header from './Header.svelte';
    import type {NavItem} from './navigation.js';

    interface Props {
        items: readonly NavItem[];
        active: string;
        narrow?: boolean;
        navLabel?: string | undefined;
        onnavigate?: ((id: string, item: NavItem) => void) | undefined;
    }

    let {items, active, narrow = true, navLabel = undefined, onnavigate = undefined}: Props = $props();
</script>

<Header title="Logic" {items} {active} {narrow} {navLabel} {onnavigate} testId="bar">
    {#snippet actions()}
        <button class="hmm-button" data-testid="count" style="height: 24px; min-width: 6.5rem">3 alarms</button>
        <span class="hmm-header-text" data-testid="version" title="Version 1.0.0-beta.4+00a2eb0"
            >Version 1.0.0-beta.4+00a2eb0</span
        >
        <a href="#help" data-testid="help" style="display: inline-flex; width: 24px; height: 24px">?</a>
        <button class="hmm-button" data-testid="theme" style="width: 26px; height: 24px; padding: 0">◐</button>
    {/snippet}
</Header>

<script lang="ts">
    // A page with the panel beside it the way an app lays it out - a row as tall as the window,
    // the page, then the panel - with a button in the page that opens it, for SidePanel.test.ts.
    import SidePanel from './SidePanel.svelte';

    interface Props {
        open?: boolean;
        width?: number;
        side?: 'left' | 'right';
        narrow?: boolean;
        resizable?: boolean;
        closable?: boolean;
        withFooter?: boolean;
        long?: boolean;
        onclose?: (() => void) | undefined;
        onresize?: ((width: number) => void) | undefined;
    }

    let {
        open = $bindable(false),
        width = $bindable(360),
        side = 'right',
        narrow = true,
        resizable = true,
        closable = true,
        withFooter = true,
        long = false,
        onclose = undefined,
        onresize = undefined,
    }: Props = $props();
</script>

<div style="display: flex; height: 100vh" data-testid="row">
    <main data-testid="page" style="flex: 1 1 auto; min-width: 0; overflow: auto">
        <button
            data-testid="opener"
            onclick={() => {
                open = true;
            }}>Open</button
        >
        <span data-testid="width">{width}</span>
    </main>
    <SidePanel
        title="Assistant"
        bind:open
        bind:width
        {side}
        {narrow}
        {resizable}
        {closable}
        {onclose}
        {onresize}
        testId="sp"
    >
        {#snippet actions()}
            <button class="hmm-button" data-testid="new" style="height: 24px">New</button>
        {/snippet}
        {#if long}
            {#each Array.from({length: 200}, (_, i) => i) as i (i)}<p>Line {i}</p>{/each}
        {:else}
            <p data-testid="content">Hello</p>
        {/if}
        {#snippet footer()}
            {#if withFooter}<textarea data-testid="input" rows="2"></textarea>{/if}
        {/snippet}
    </SidePanel>
</div>

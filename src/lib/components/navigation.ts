/**
 * An app's navigation as data: the places it has, and which one is open.
 *
 * The model is not the bar's. `Header` draws the items as the tabs of the bar on top; another
 * navigation - a sidebar, a drawer - draws the same items its own way. An app that keeps its
 * items, its `active` id and its `onnavigate` in one place swaps one for the other without
 * touching its routes.
 */
export interface NavItem {
    /** Names the place; what `active` holds and `onnavigate` reports - an app's route id. */
    readonly id: string;
    readonly label: string;
    /** Drawn after the label: "Service messages (9)". */
    readonly badge?: string | number;
    /**
     * A glyph or a short text mark for a navigation that has room for one beside the label, or
     * that shows nothing else when it is folded. The header's tabs show the label alone.
     */
    readonly icon?: string;
    /**
     * The address of the place (`#/programs`), for a navigation that draws links: a link can be
     * opened in a new tab and copied. The header's tabs are buttons and only report the item.
     */
    readonly href?: string;
}

/** The item an id names, or `undefined` for an id the navigation does not have. */
export function navItem(items: readonly NavItem[], id: string): NavItem | undefined {
    return items.find((item) => item.id === id);
}

/**
 * The id that is open: `active` when the navigation has it, otherwise the first item's - an app
 * whose address names a place that is gone still shows one.
 */
export function activeNavId(items: readonly NavItem[], active: string): string {
    return navItem(items, active)?.id ?? items[0]?.id ?? '';
}

/** The item `delta` places after the open one, around the ends - what an arrow key or a swipe moves to. */
export function neighbourNavItem(items: readonly NavItem[], active: string, delta: number): NavItem | undefined {
    if (items.length === 0) {
        return undefined;
    }
    const index = Math.max(
        0,
        items.findIndex((item) => item.id === active),
    );
    return items[(((index + delta) % items.length) + items.length) % items.length];
}

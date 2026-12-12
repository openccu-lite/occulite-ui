/**
 * An app's navigation as data: the places it has, and which one is open.
 *
 * The model is not the bar's. `Header` draws the items as the tabs of the bar on top; another
 * navigation - a sidebar, a drawer - draws the same items its own way. An app that keeps its
 * items, its `active` id and its `onnavigate` in one place swaps one for the other without
 * touching its routes.
 */
import type {IconData} from '../icons/index.js';

export interface NavItem {
    /** Names the place; what `active` holds and `onnavigate` reports - an app's route id. */
    readonly id: string;
    readonly label: string;
    /** Drawn after the label: "Service messages (9)". */
    readonly badge?: string | number;
    /**
     * What the badge means where it is drawn as a count on the icon (a folded sidebar): `danger`
     * paints it in the danger colour (an alarm), `attention` in the warning colour; absent, the
     * accent. The header's tabs draw the badge as text and ignore it.
     */
    readonly badgeTone?: 'attention' | 'danger' | undefined;
    /**
     * Icon data (`occulite-ui/icons`, or an app's own drawing), or a glyph or short text mark, for
     * a navigation that has room for one beside the label, or that shows nothing else when it is
     * folded - the sidebar. The header's tabs show the label alone.
     */
    readonly icon?: string | IconData;
    /**
     * The address of the place (`#/programs`), for a navigation that draws links: a link can be
     * opened in a new tab and copied. The header's tabs are buttons and only report the item.
     */
    readonly href?: string;
    /**
     * The place begins a group of places: the sidebar draws a line above it (not above the first
     * place). The header's tabs ignore it.
     */
    readonly separated?: boolean;
}

/**
 * One entry of the group that goes with a navigation - the header's right-hand end, the sidebar's
 * foot: a count that leads somewhere, the version, a help link. As data, so that a navigation
 * which folds to icons has a folded form of it, which a snippet cannot give.
 *
 * What it is follows from what it has: with `href` a link, with `onclick` a button, with neither
 * a text (the version).
 */
export interface NavAction {
    readonly id: string;
    /** The entry's text: beside its icon where there is room, its tooltip and accessible name where there is not. */
    readonly label: string;
    /** As a `NavItem`'s. A folded navigation shows the icon alone; an entry without one is left out there when it is a text. */
    readonly icon?: string | IconData;
    /** A count on the entry: "3". */
    readonly badge?: string | number;
    readonly href?: string;
    /** Where a link opens (`_blank` gets `rel="noopener"`). */
    readonly target?: string;
    readonly onclick?: (() => void) | undefined;
    /** A longer text for the tooltip than the label. */
    readonly title?: string;
    /** `danger`: an entry that wants to be seen - an alarm that is not acknowledged. */
    readonly tone?: 'danger' | undefined;
}

/** What an entry of the group is drawn as. */
export function navActionKind(action: NavAction): 'link' | 'button' | 'text' {
    if (action.href !== undefined) {
        return 'link';
    }
    return action.onclick === undefined ? 'text' : 'button';
}

/**
 * The mark of an item that has no icon, for a navigation that shows nothing else: the first
 * letter of its label, upper case ("Areas" is "A"), "•" for a label without one.
 */
export function navMark(label: string): string {
    // by code point, so a letter beyond the basic plane is not cut in two
    const first = String.fromCodePoint(label.trim().codePointAt(0) ?? 0x2022);
    return first.toLocaleUpperCase();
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

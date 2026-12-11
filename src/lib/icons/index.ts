/**
 * Icons as data: each icon is one export, so an app that draws five icons ships five. `<Icon
 * icon={iconGithub} />` draws one; a toolbar button's `icon` takes either a character or icon data.
 */
export interface IconData {
    /** The `viewBox` of the drawing, `0 0 24 24` when absent. */
    readonly viewBox?: string;
    /** The path data, drawn in `currentColor`. */
    readonly paths: readonly string[];
    /** `fill` (the default) or `stroke`: a line drawing is stroked with `strokeWidth`. */
    readonly mode?: 'fill' | 'stroke';
    readonly strokeWidth?: number;
}

/** Is this icon data rather than a character? */
export function isIconData(icon: unknown): icon is IconData {
    return typeof icon === 'object' && icon !== null && Array.isArray((icon as {paths?: unknown}).paths);
}

/** The GitHub mark, monochrome. */
export const iconGithub: IconData = {
    viewBox: '0 0 16 16',
    paths: [
        'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z',
    ],
};

/** Three lines: the button that folds a navigation, or opens it. */
export const iconMenu: IconData = {
    paths: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
    mode: 'stroke',
};

/*
 * The small glyphs of lists and editors, as drawings rather than font characters (⚡ ⠿ ▲ ▼ ✕ ⋯ ←
 * differ per platform and do not sit on the text's line). Line drawings on the 24 px grid, stroked
 * in `currentColor`, so they take the colour and the disabled state of the control they are in.
 */

/** A lightning bolt: this starts something - a trigger. */
export const iconTrigger: IconData = {
    paths: ['M13 2 4 14h7l-1 8 9-12h-7l1-8Z'],
    mode: 'stroke',
};

/** A ring with a tick: this is only checked when something else starts it, it starts nothing itself. */
export const iconCheckOnly: IconData = {
    paths: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'm8 12 3 3 5-6'],
    mode: 'stroke',
};

/** Six dots: a handle to drag an entry to another place in its list. */
export const iconDrag: IconData = {
    paths: ['M9 5h.01', 'M15 5h.01', 'M9 12h.01', 'M15 12h.01', 'M9 19h.01', 'M15 19h.01'],
    mode: 'stroke',
    strokeWidth: 3,
};

/** A chevron up: move an entry up, or fold. */
export const iconUp: IconData = {
    paths: ['m6 15 6-6 6 6'],
    mode: 'stroke',
};

/** A chevron down: move an entry down, or unfold. */
export const iconDown: IconData = {
    paths: ['m6 9 6 6 6-6'],
    mode: 'stroke',
};

/** A cross: remove this entry. */
export const iconRemove: IconData = {
    paths: ['M6 6l12 12', 'M18 6 6 18'],
    mode: 'stroke',
};

/** Three dots: more actions, in a menu. */
export const iconMore: IconData = {
    paths: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    mode: 'stroke',
    strokeWidth: 3,
};

/** An arrow to the left: back to the list this page was opened from ("← Programs"). */
export const iconBack: IconData = {
    paths: ['M19 12H5', 'm11 6-6 6 6 6'],
    mode: 'stroke',
};

/** A question mark in a ring: help on what is next to it (`HelpLink`). */
export const iconHelp: IconData = {
    paths: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.4', 'M12 17h.01'],
    mode: 'stroke',
};

/** An "i" in a ring: a note (`InlineNotice`, kind `info`). */
export const iconInfo: IconData = {
    paths: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 11v6', 'M12 7.5h.01'],
    mode: 'stroke',
};

/** An exclamation mark in a triangle: look here (`InlineNotice`, kind `attention`). */
export const iconAttention: IconData = {
    paths: ['M12 3 2 20h20L12 3Z', 'M12 10v4', 'M12 17h.01'],
    mode: 'stroke',
};

/** A cross in a ring: something failed (`InlineNotice`, kind `error`). */
export const iconError: IconData = {
    paths: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'm9 9 6 6', 'm15 9-6 6'],
    mode: 'stroke',
};

/** A funnel: the filters of a table (`DataTable`'s `filterToggle`). */
export const iconFilter: IconData = {
    paths: ['M4 5h16l-6 7.5V18l-4 2v-7.5L4 5Z'],
    mode: 'stroke',
};

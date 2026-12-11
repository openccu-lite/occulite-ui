/**
 * The row height of every table, as a number as well as a token.
 *
 * `tokens.css` declares `--hmm-row-height`, and everything CSS can do reads it from there. The
 * table virtualiser cannot: it computes a scroll offset from the row height, so the value is
 * mirrored here and `metrics.test.ts` fails when the two drift. An app that sets the token to
 * another height (a denser 26 px, say) passes the same number to `DataTable`'s `rowHeight`.
 */

/** `--hmm-row-height`. One row of every table; the virtualiser needs it to be uniform. */
export const ROW_HEIGHT = 30;

/**
 * The row height of a table under a coarse pointer - a finger. `DataTable` draws its rows at least
 * this tall there (`touchRowHeight`); 40 px is a thumb's target.
 */
export const TOUCH_ROW_HEIGHT = 40;

/**
 * The height of a row in the card form of a narrow table (`DataTable`'s `card`): two lines of
 * text and their padding.
 */
export const CARD_ROW_HEIGHT = 56;

/** The table width below which a table with a `card` draws its rows as cards: 40rem. */
export const CARD_BREAKPOINT = 640;

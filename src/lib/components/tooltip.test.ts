import {describe, expect, it} from 'vitest';

import {TOOLTIP_MAX_WIDTH, placeTooltip} from './tooltip.js';

/** The placement the toolbar's tooltip and the grid's cut-off cells share. */
describe('placeTooltip', () => {
    it('stands beside the anchor when asked to: at its right, in the middle of its height, inside the window', () => {
        const window = {width: 1280, height: 800};
        const anchor = {left: 0, top: 100, bottom: 132, right: 44};
        expect(placeTooltip(anchor, window, 22, 'beside')).toEqual({left: 48, top: 105});
        // near the edges it stays inside
        expect(placeTooltip({left: 0, top: 0, bottom: 10, right: 44}, window, 22, 'beside').top).toBe(4);
        expect(placeTooltip({left: 0, top: 780, bottom: 800, right: 44}, window, 22, 'beside').top).toBe(774);
        // an anchor whose right edge is not known gets the bubble below it, as ever
        expect(placeTooltip({left: 10, top: 100, bottom: 132}, window, 22, 'beside')).toEqual({left: 10, top: 136});
    });

    const viewport = {width: 1280, height: 800};

    it('puts the bubble under the anchor, left-aligned with it', () => {
        expect(placeTooltip({left: 100, top: 200, bottom: 230}, viewport)).toEqual({left: 100, top: 234});
    });

    it('keeps a bubble at the right edge inside the window', () => {
        expect(placeTooltip({left: 1250, top: 200, bottom: 230}, viewport).left).toBe(1280 - TOOLTIP_MAX_WIDTH - 4);
        expect(placeTooltip({left: -20, top: 200, bottom: 230}, viewport).left).toBe(4);
    });

    it('goes above an anchor at the bottom of the window once its height is known', () => {
        expect(placeTooltip({left: 100, top: 770, bottom: 800}, viewport, 40)).toEqual({left: 100, top: 726});
        // no room above either: below, where it was
        expect(placeTooltip({left: 100, top: 20, bottom: 790}, viewport, 40).top).toBe(794);
    });
});

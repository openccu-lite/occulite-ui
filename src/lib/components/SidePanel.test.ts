import {fireEvent, render, screen} from '@testing-library/svelte';
import {flushSync} from 'svelte';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {page} from 'vitest/browser';

import '../css/app.css';
import {i18n} from '../i18n/i18n.svelte.js';
import Harness from './SidePanelHarness.test.svelte';

/**
 * The panel in numbers: beside the page it is as wide as `width` (360 px by default, between 280
 * and 720), its head as tall as a bar (36 px) whatever it holds; below 768 px it covers the window.
 */
const HEAD = 36;

const hasLayout = document.body.getBoundingClientRect().width > 0;

interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

function box(element: Element): Box {
    const r = element.getBoundingClientRect();
    return {x: r.x, y: r.y, w: r.width, h: r.height};
}

const panel = (): HTMLElement => screen.getByTestId('sp');
const handle = (): HTMLElement => screen.getByTestId('sp-handle');
const close = (): HTMLElement => screen.getByTestId('sp-close');

afterEach(async () => {
    i18n.language = 'en';
    if (hasLayout) {
        await page.viewport(1280, 800);
    }
});

describe('SidePanel', () => {
    it('is not there while closed, and opens with its parts', async () => {
        const {component} = render(Harness, {open: false});
        expect(screen.queryByTestId('sp')).toBeNull();
        await fireEvent.click(screen.getByTestId('opener'));
        flushSync();
        expect(panel().getAttribute('role')).toBe('complementary');
        expect(panel().getAttribute('aria-label')).toBe('Assistant');
        expect(panel().getAttribute('aria-modal')).toBeNull();
        expect(screen.getByRole('heading', {name: 'Assistant'})).toBeTruthy();
        expect(screen.getByTestId('content').textContent).toBe('Hello');
        expect(screen.getByTestId('sp-actions')).toBeTruthy();
        expect(screen.getByTestId('sp-footer')).toBeTruthy();
        expect(close().getAttribute('aria-label')).toBe('Close panel');
        expect(handle().getAttribute('aria-label')).toBe('Resize panel');
        expect(handle().getAttribute('aria-valuenow')).toBe('360');
        expect(handle().getAttribute('aria-valuemin')).toBe('280');
        expect(handle().getAttribute('aria-valuemax')).toBe('720');
        expect(component).toBeTruthy();
    });

    it('speaks German when the page does', () => {
        i18n.language = 'de';
        render(Harness, {open: true});
        expect(close().getAttribute('aria-label')).toBe('Seitenleiste schließen');
        expect(handle().getAttribute('aria-label')).toBe('Breite der Seitenleiste ändern');
    });

    it('closes with its button and with Escape inside it, and tells the app', async () => {
        const onclose = vi.fn<() => void>();
        render(Harness, {open: true, onclose});
        await fireEvent.click(close());
        expect(onclose).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('sp')).toBeNull();

        await fireEvent.click(screen.getByTestId('opener'));
        const input = screen.getByTestId('input');
        input.focus();
        await fireEvent.keyDown(input, {key: 'Escape'});
        expect(onclose).toHaveBeenCalledTimes(2);
        expect(screen.queryByTestId('sp')).toBeNull();
    });

    it('without a close button and without onclose, Escape leaves it open', async () => {
        render(Harness, {open: true, closable: false});
        expect(screen.queryByTestId('sp-close')).toBeNull();
        await fireEvent.keyDown(panel(), {key: 'Escape'});
        expect(screen.getByTestId('sp')).toBeTruthy();
        // other keys are not its business
        await fireEvent.keyDown(panel(), {key: 'a'});
        await fireEvent.keyDown(panel(), {key: 'Tab'});
        expect(screen.getByTestId('sp')).toBeTruthy();
    });

    it('without a close button but with onclose, Escape closes it', async () => {
        const onclose = vi.fn<() => void>();
        render(Harness, {open: true, closable: false, onclose});
        await fireEvent.keyDown(panel(), {key: 'Escape'});
        expect(onclose).toHaveBeenCalledTimes(1);
    });

    it('changes its width with the keys on the handle, within its limits', async () => {
        const onresize = vi.fn<(width: number) => void>();
        render(Harness, {open: true, onresize});
        // on the right, the edge moves left to grow
        await fireEvent.keyDown(handle(), {key: 'ArrowLeft'});
        expect(onresize).toHaveBeenLastCalledWith(376);
        expect(screen.getByTestId('width').textContent).toBe('376');
        await fireEvent.keyDown(handle(), {key: 'ArrowRight', shiftKey: true});
        expect(onresize).toHaveBeenLastCalledWith(280);
        // at the limit nothing changes and nothing is reported
        await fireEvent.keyDown(handle(), {key: 'ArrowRight'});
        expect(onresize).toHaveBeenCalledTimes(2);
        await fireEvent.keyDown(handle(), {key: 'End'});
        expect(onresize).toHaveBeenLastCalledWith(720);
        await fireEvent.keyDown(handle(), {key: 'Home'});
        expect(onresize).toHaveBeenLastCalledWith(280);
        await fireEvent.keyDown(handle(), {key: 'Enter'});
        expect(onresize).toHaveBeenCalledTimes(4);
        expect(handle().getAttribute('aria-valuenow')).toBe('280');
    });

    it('on the left, the edge moves right to grow', async () => {
        const onresize = vi.fn<(width: number) => void>();
        render(Harness, {open: true, side: 'left', onresize});
        expect(panel().classList.contains('hmm-sidepanel-left')).toBe(true);
        await fireEvent.keyDown(handle(), {key: 'ArrowRight'});
        expect(onresize).toHaveBeenLastCalledWith(376);
        await fireEvent.keyDown(handle(), {key: 'ArrowLeft'});
        expect(onresize).toHaveBeenLastCalledWith(360);
    });

    it('keeps a width the app gives it within the limits', () => {
        render(Harness, {open: true, width: 5000});
        expect(handle().getAttribute('aria-valuenow')).toBe('720');
    });

    it('treats a width that is no number as the narrowest', () => {
        render(Harness, {open: true, width: Number.NaN});
        expect(handle().getAttribute('aria-valuenow')).toBe('280');
    });

    it('has no handle when its width is fixed', () => {
        render(Harness, {open: true, resizable: false});
        expect(screen.queryByTestId('sp-handle')).toBeNull();
    });

    it('follows a drag of its edge and reports the width once at the end', async () => {
        const onresize = vi.fn<(width: number) => void>();
        render(Harness, {open: true, onresize});
        // only the main button drags
        await fireEvent.pointerDown(handle(), {button: 2, clientX: 900, pointerId: 1});
        expect(panel().classList.contains('hmm-sidepanel-dragging')).toBe(false);
        await fireEvent.pointerDown(handle(), {button: 0, clientX: 900, pointerId: 1});
        expect(panel().classList.contains('hmm-sidepanel-dragging')).toBe(true);
        await fireEvent.pointerMove(handle(), {clientX: 850, pointerId: 1});
        await fireEvent.pointerMove(handle(), {clientX: 800, pointerId: 1});
        expect(screen.getByTestId('width').textContent).toBe('460');
        expect(onresize).not.toHaveBeenCalled();
        await fireEvent.pointerUp(handle(), {clientX: 800, pointerId: 1});
        expect(onresize).toHaveBeenCalledTimes(1);
        expect(onresize).toHaveBeenLastCalledWith(460);
        expect(panel().classList.contains('hmm-sidepanel-dragging')).toBe(false);
        // a later move is not followed
        await fireEvent.pointerMove(handle(), {clientX: 100, pointerId: 1});
        expect(screen.getByTestId('width').textContent).toBe('460');
        // a drag that ends where it began reports nothing; a cancel ends it too
        await fireEvent.pointerDown(handle(), {button: 0, clientX: 800, pointerId: 2});
        await fireEvent.pointerCancel(handle(), {pointerId: 2});
        expect(onresize).toHaveBeenCalledTimes(1);
    });

    it.skipIf(!hasLayout)('stands beside the page and takes its width from it', async () => {
        render(Harness, {open: false, width: 400});
        const pageBox = (): Box => box(screen.getByTestId('page'));
        const full = document.documentElement.clientWidth;
        expect(pageBox().w).toBe(full);
        screen.getByTestId('opener').focus();
        await fireEvent.click(screen.getByTestId('opener'));
        flushSync();
        expect(box(panel())).toMatchObject({x: full - 400, y: 0, w: 400});
        expect(pageBox()).toMatchObject({x: 0, w: full - 400});
        // beside the page the focus stays where the user put it
        expect(document.activeElement).toBe(screen.getByTestId('opener'));
        // the head is as tall as a bar
        expect(box(panel().querySelector('.hmm-sidepanel-head')!).h).toBe(HEAD);
    });

    it.skipIf(!hasLayout)('keeps its head and footer when the content grows', async () => {
        render(Harness, {open: true});
        const head = box(panel().querySelector('.hmm-sidepanel-head')!);
        const footer = box(screen.getByTestId('sp-footer'));
        const pageBox = box(screen.getByTestId('page'));
        // the same panel with a long content
        document.body.innerHTML = '';
        render(Harness, {open: true, long: true});
        flushSync();
        expect(box(panel().querySelector('.hmm-sidepanel-head')!)).toEqual(head);
        expect(box(screen.getByTestId('sp-footer'))).toEqual(footer);
        expect(box(screen.getByTestId('page'))).toEqual(pageBox);
        const body = screen.getByTestId('sp-body');
        expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
        expect(document.documentElement.scrollHeight).toBe(document.documentElement.clientHeight);
    });

    it.skipIf(!hasLayout)('follows a real drag of the handle', async () => {
        const onresize = vi.fn<(width: number) => void>();
        render(Harness, {open: true, onresize});
        const edge = box(handle());
        const x = edge.x + edge.w / 2;
        const y = edge.y + 100;
        handle().dispatchEvent(new PointerEvent('pointerdown', {button: 0, clientX: x, clientY: y, bubbles: true}));
        handle().dispatchEvent(new PointerEvent('pointermove', {clientX: x - 100, clientY: y, bubbles: true}));
        handle().dispatchEvent(new PointerEvent('pointerup', {clientX: x - 100, clientY: y, bubbles: true}));
        flushSync();
        expect(onresize).toHaveBeenLastCalledWith(460);
        expect(box(panel()).w).toBe(460);
    });

    it.skipIf(!hasLayout)("covers the window at a phone's width and keeps the focus inside", async () => {
        await page.viewport(390, 844);
        const onclose = vi.fn<() => void>();
        render(Harness, {open: false, onclose});
        const opener = screen.getByTestId('opener');
        opener.focus();
        await fireEvent.click(opener);
        flushSync();
        await vi.waitFor(() => {
            expect(panel().getAttribute('role')).toBe('dialog');
        });
        expect(panel().getAttribute('aria-modal')).toBe('true');
        expect(box(panel())).toEqual({
            x: 0,
            y: 0,
            w: document.documentElement.clientWidth,
            h: document.documentElement.clientHeight,
        });
        expect(screen.queryByTestId('sp-handle')).toBeNull();
        // the focus went in: to the first control, the app's action
        await vi.waitFor(() => {
            expect(document.activeElement).toBe(screen.getByTestId('new'));
        });
        // Tab walks round inside
        const input = screen.getByTestId('input');
        input.focus();
        await fireEvent.keyDown(input, {key: 'Tab'});
        expect(document.activeElement).toBe(screen.getByTestId('new'));
        await fireEvent.keyDown(screen.getByTestId('new'), {key: 'Tab', shiftKey: true});
        expect(document.activeElement).toBe(input);
        // from the panel itself Shift+Tab goes to the last control as well
        panel().focus();
        await fireEvent.keyDown(panel(), {key: 'Tab', shiftKey: true});
        expect(document.activeElement).toBe(input);
        // a Tab in the middle is the browser's
        close().focus();
        await fireEvent.keyDown(close(), {key: 'Tab'});
        expect(document.activeElement).toBe(close());
        // closing hands the focus back
        await fireEvent.click(close());
        expect(onclose).toHaveBeenCalledTimes(1);
        await vi.waitFor(() => {
            expect(document.activeElement).toBe(opener);
        });
    });

    it.skipIf(!hasLayout)("with nothing to focus at a phone's width the panel holds the focus", async () => {
        await page.viewport(390, 844);
        render(Harness, {open: true, closable: false, withFooter: false});
        // the action button is the only control; take it away
        screen.getByTestId('new').remove();
        panel().focus();
        await fireEvent.keyDown(panel(), {key: 'Tab'});
        expect(document.activeElement).toBe(panel());
    });

    it.skipIf(!hasLayout)("stays beside the page at a phone's width when told to", async () => {
        await page.viewport(390, 844);
        render(Harness, {open: true, narrow: false, width: 300});
        flushSync();
        expect(panel().getAttribute('role')).toBe('complementary');
        expect(box(panel()).w).toBe(300);
    });

    it.skipIf(!hasLayout)('turns from the column into the cover when the window narrows', async () => {
        render(Harness, {open: true});
        expect(panel().getAttribute('role')).toBe('complementary');
        await page.viewport(390, 844);
        await vi.waitFor(() => {
            expect(panel().getAttribute('role')).toBe('dialog');
        });
        await page.viewport(1280, 800);
        await vi.waitFor(() => {
            expect(panel().getAttribute('role')).toBe('complementary');
        });
    });
});

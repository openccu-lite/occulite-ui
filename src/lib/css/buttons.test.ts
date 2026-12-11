import {render, screen} from '@testing-library/svelte';
import {afterEach, describe, expect, it} from 'vitest';
import {cdp} from 'vitest/browser';

import './app.css';
import PrimaryToolbarButton from '../components/PrimaryToolbarButton.svelte';
import ToolbarButton from '../components/ToolbarButton.svelte';

/**
 * The buttons as they are drawn: a destructive one legible in both themes, a disabled one at
 * 3 : 1 or better, and under a finger every control as tall as `--hmm-control-height` says.
 */

const hasLayout = document.body.getBoundingClientRect().width > 0;

afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.body.replaceChildren();
});

function luminance(rgb: string): number {
    const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
        const c = Number(v) / 255;
        return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first: string, second: string): number {
    const [a, b] = [luminance(first), luminance(second)].sort((x, y) => y - x) as [number, number];
    return (a + 0.05) / (b + 0.05);
}

function button(classes: string, disabled = false): HTMLButtonElement {
    const element = document.createElement('button');
    element.className = classes;
    element.textContent = 'Delete';
    element.disabled = disabled;
    document.body.append(element);
    return element;
}

const pageBackground = (): string => getComputedStyle(document.body).backgroundColor;

describe.skipIf(!hasLayout)('the buttons', () => {
    for (const theme of ['light', 'dark'] as const) {
        it(`draws the danger and the primary button legibly in ${theme}`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            for (const kind of ['hmm-button hmm-button-danger', 'hmm-button hmm-button-primary']) {
                const style = getComputedStyle(button(kind));
                expect(contrast(style.color, style.backgroundColor), `${theme} ${kind}`).toBeGreaterThanOrEqual(4.5);
            }
        });

        it(`keeps a disabled button's text at 3 : 1 on its face and on the page in ${theme}`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            for (const kind of ['hmm-button', 'hmm-button hmm-button-danger', 'hmm-button hmm-button-primary']) {
                const element = button(kind, true);
                const style = getComputedStyle(element);
                expect(style.opacity).toBe('1');
                expect(style.pointerEvents).toBe('none');
                expect(contrast(style.color, style.backgroundColor), `${theme} ${kind}`).toBeGreaterThanOrEqual(3);
                expect(contrast(style.color, pageBackground()), `${theme} ${kind} on the page`).toBeGreaterThanOrEqual(
                    3,
                );
            }
        });

        it(`keeps a disabled toolbar button's icon at 3 : 1 in ${theme}`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            render(ToolbarButton, {props: {title: 'Delete', icon: '✕', disabled: true, testId: 'tb'}});
            render(PrimaryToolbarButton, {props: {caption: 'New', disabled: true, compact: false, testId: 'pb'}});
            const toolbar = getComputedStyle(screen.getByTestId('tb'));
            expect(toolbar.opacity).toBe('1');
            expect(contrast(toolbar.color, pageBackground())).toBeGreaterThanOrEqual(3);
            const primary = getComputedStyle(screen.getByTestId('pb'));
            expect(primary.opacity).toBe('1');
            expect(contrast(primary.color, primary.backgroundColor)).toBeGreaterThanOrEqual(3);
        });
    }

    it('keeps the desktop sizes with a mouse', () => {
        const input = document.createElement('input');
        input.className = 'hmm-input';
        document.body.append(input);
        const check = document.createElement('input');
        check.type = 'checkbox';
        document.body.append(check);
        expect(matchMedia('(pointer: coarse)').matches).toBe(false);
        expect(button('hmm-button').getBoundingClientRect().height).toBe(24);
        expect(input.getBoundingClientRect().height).toBe(24);
        expect(check.getBoundingClientRect().height).toBe(13);
        render(ToolbarButton, {props: {title: 'Refresh', testId: 'tb'}});
        expect(screen.getByTestId('tb').getBoundingClientRect().height).toBe(26);
    });

    it('grows every control to a finger under a coarse pointer', async () => {
        const session = cdp();
        await session.send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 1});
        try {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            expect(matchMedia('(pointer: coarse)').matches).toBe(true);
            const input = document.createElement('input');
            input.className = 'hmm-input';
            const select = document.createElement('select');
            select.className = 'hmm-select';
            const check = document.createElement('input');
            check.type = 'checkbox';
            document.body.append(input, select, check);
            expect(button('hmm-button').getBoundingClientRect().height).toBe(36);
            expect(input.getBoundingClientRect().height).toBe(36);
            expect(select.getBoundingClientRect().height).toBe(36);
            expect(check.getBoundingClientRect().height).toBe(20);
            render(ToolbarButton, {props: {title: 'Refresh', testId: 'tb'}});
            render(PrimaryToolbarButton, {props: {caption: 'New', compact: false, testId: 'pb'}});
            expect(screen.getByTestId('tb').getBoundingClientRect().height).toBe(36);
            expect(screen.getByTestId('pb').getBoundingClientRect().height).toBe(36);
        } finally {
            await session.send('Emulation.setTouchEmulationEnabled', {enabled: false});
        }
    });
});

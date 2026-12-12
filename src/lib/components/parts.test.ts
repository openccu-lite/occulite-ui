import {fireEvent, render, screen} from '@testing-library/svelte';
import {createRawSnippet, flushSync} from 'svelte';
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../css/app.css';
import {i18n} from '../i18n/i18n.svelte.js';
import * as icons from '../icons/index.js';
import Badge from './Badge.svelte';
import HelpLink from './HelpLink.svelte';
import InlineNotice from './InlineNotice.svelte';
import LineArtImage from './LineArtImage.svelte';
import TimeStamp from './TimeStamp.svelte';

/**
 * The small parts a page is made of: the help link after a heading, the badge on a row, the
 * notice in the page, a time stamp. Each keeps its box whatever it says, in both themes.
 */

const hasLayout = document.body.getBoundingClientRect().width > 0;

afterEach(() => {
    i18n.language = 'en';
    document.documentElement.removeAttribute('data-theme');
});

function size(element: Element): {w: number; h: number} {
    const r = element.getBoundingClientRect();
    return {w: r.width, h: r.height};
}

/** WCAG contrast of two computed `rgb()` colours. */
function contrast(first: string, second: string): number {
    const lum = (rgb: string): number => {
        const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
            const c = Number(v) / 255;
            return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        }) as [number, number, number];
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [a, b] = [lum(first), lum(second)].sort((x, y) => y - x) as [number, number];
    return (a + 0.05) / (b + 0.05);
}

describe('HelpLink', () => {
    it('is a link to the help, named in the page language, opening a new tab', () => {
        render(HelpLink, {props: {href: 'https://example.org/doc#conditions', testId: 'help'}});
        const link = screen.getByRole('link', {name: 'Help'});
        expect(link.getAttribute('href')).toBe('https://example.org/doc#conditions');
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noopener');
        i18n.language = 'de';
        flushSync();
        expect(screen.getByRole('link', {name: 'Hilfe'})).toBe(link);
    });

    it('is a button without href, and takes a label of its own', async () => {
        const onclick = vi.fn();
        render(HelpLink, {props: {onclick, label: 'Help: Conditions'}});
        await fireEvent.click(screen.getByRole('button', {name: 'Help: Conditions'}));
        expect(onclick).toHaveBeenCalledOnce();
    });

    it.skipIf(!hasLayout)('is one size in any text and is hit 2 px around its drawing', () => {
        for (const fontSize of ['9px', '13px', '17px']) {
            const heading = document.createElement('h3');
            heading.style.fontSize = fontSize;
            heading.style.margin = '20px';
            heading.textContent = 'Condition ';
            document.body.append(heading);
            const view = render(HelpLink, {target: heading, props: {href: '#x', testId: 'sized'}});
            const link = screen.getByTestId('sized');
            expect(size(link), fontSize).toEqual({w: 20, h: 20});
            expect(link.querySelector('svg')?.getAttribute('width')).toBe('20');
            const r = link.getBoundingClientRect();
            const middle = r.top + r.height / 2;
            // 24 px across: 2 px either side of the drawing still land on the link
            expect(document.elementFromPoint(r.left - 1.5, middle)).toBe(link);
            expect(document.elementFromPoint(r.right + 1.5, middle)).toBe(link);
            expect(document.elementFromPoint(r.right + 3, middle)).not.toBe(link);
            view.unmount();
            heading.remove();
        }
    });
});

describe('Badge', () => {
    it('draws a status, a tag and a count with their kind and tone', () => {
        render(Badge, {props: {kind: 'status', tone: 'ok', label: 'active', testId: 's'}});
        render(Badge, {props: {kind: 'tag', label: 'Boolean', testId: 't'}});
        render(Badge, {props: {kind: 'count', label: 3, testId: 'c'}});
        expect(screen.getByTestId('s').dataset['tone']).toBe('ok');
        expect(screen.getByTestId('t').dataset['tone']).toBeUndefined();
        expect(screen.getByTestId('c').dataset['tone']).toBe('info');
        expect(screen.getByTestId('c').textContent).toBe('3');
    });

    it('renders children instead of a label', () => {
        const children = createRawSnippet(() => ({render: () => '<b>A</b>'}));
        render(Badge, {props: {children, testId: 'b'}});
        expect(screen.getByTestId('b').innerHTML).toContain('<b>A</b>');
    });

    it.skipIf(!hasLayout)('keeps its box when a fixed-width status changes its text and tone', async () => {
        const view = render(Badge, {props: {kind: 'status', tone: 'ok', label: 'active', width: '6rem', testId: 'b'}});
        const before = size(screen.getByTestId('b'));
        await view.rerender({
            kind: 'status',
            tone: 'error',
            label: 'faulty since yesterday',
            width: '6rem',
            testId: 'b',
        });
        expect(size(screen.getByTestId('b'))).toEqual(before);
        expect(screen.getByTestId('b').getAttribute('title')).toBe('faulty since yesterday');
    });

    for (const theme of ['light', 'dark'] as const) {
        it.skipIf(!hasLayout)(`keeps the text of every tone at 4.5 : 1 in ${theme}`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            for (const kind of ['status', 'count', 'tag'] as const) {
                for (const tone of ['neutral', 'info', 'ok', 'attention', 'error'] as const) {
                    const view = render(Badge, {props: {kind, tone, label: 'x', testId: 'probe'}});
                    const style = getComputedStyle(screen.getByTestId('probe'));
                    expect(
                        contrast(style.color, style.backgroundColor),
                        `${theme} ${kind} ${tone}: ${style.color} on ${style.backgroundColor}`,
                    ).toBeGreaterThanOrEqual(4.5);
                    view.unmount();
                }
            }
        });
    }
});

describe('InlineNotice', () => {
    it('says its kind to a screen reader and announces an error at once', () => {
        render(InlineNotice, {props: {kind: 'error', message: 'The addon does not answer.', testId: 'n'}});
        const notice = screen.getByRole('alert');
        expect(notice.textContent).toContain('The addon does not answer.');
        expect(screen.getByRole('img', {name: 'Error'})).toBeTruthy();
    });

    it('is a polite status for a note and for attention, in the page language', () => {
        render(InlineNotice, {props: {kind: 'attention', title: 'Not there', message: 'This link is gone.'}});
        expect(screen.getByRole('status').textContent).toContain('Not there');
        expect(screen.getByRole('img', {name: 'Attention'})).toBeTruthy();
        i18n.language = 'de';
        flushSync();
        expect(screen.getByRole('img', {name: 'Achtung'})).toBeTruthy();
    });

    it('offers its action and its close button', async () => {
        const onaction = vi.fn();
        const ondismiss = vi.fn();
        render(InlineNotice, {
            props: {message: 'Pending', actionLabel: 'Back to the list', onaction, ondismiss, testId: 'n'},
        });
        expect(screen.getByRole('img', {name: 'Note'})).toBeTruthy();
        await fireEvent.click(screen.getByRole('button', {name: 'Back to the list'}));
        await fireEvent.click(screen.getByRole('button', {name: 'Dismiss'}));
        expect(onaction).toHaveBeenCalledOnce();
        expect(ondismiss).toHaveBeenCalledOnce();
    });

    it('draws no action without a handler', () => {
        render(InlineNotice, {props: {message: 'x', actionLabel: 'Retry'}});
        expect(screen.queryByRole('button')).toBeNull();
    });

    for (const theme of ['light', 'dark'] as const) {
        it.skipIf(!hasLayout)(`keeps its text legible on every kind's ground in ${theme}`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            for (const kind of ['info', 'attention', 'error'] as const) {
                const view = render(InlineNotice, {props: {kind, message: 'x', testId: 'n'}});
                const style = getComputedStyle(screen.getByTestId('n'));
                expect(contrast(style.color, style.backgroundColor), `${theme} ${kind}`).toBeGreaterThanOrEqual(4.5);
                view.unmount();
            }
        });
    }
});

describe('TimeStamp', () => {
    it('shows the time alone today and the full stamp in its title', () => {
        const now = new Date(2026, 11, 11, 16, 0, 0);
        const value = new Date(2026, 11, 11, 15, 15, 54);
        render(TimeStamp, {props: {value, now, locale: 'de', testId: 'ts'}});
        const element = screen.getByTestId('ts');
        expect(element.tagName).toBe('TIME');
        expect(element.textContent).toBe('15:15:54');
        expect(element.getAttribute('title')).toBe('11.12.2026, 15:15:54');
        expect(element.getAttribute('datetime')).toBe(value.toISOString());
    });

    it('speaks the page language without a locale', () => {
        const now = new Date(2026, 11, 11, 16, 0, 0).getTime();
        const value = new Date(2026, 11, 12, 8, 17, 0).getTime();
        render(TimeStamp, {props: {value, now, testId: 'ts'}});
        expect(screen.getByTestId('ts').textContent).toBe('tomorrow 08:17');
        i18n.language = 'de';
        flushSync();
        expect(screen.getByTestId('ts').textContent).toBe('morgen 08:17');
    });
});

describe('the icons', () => {
    const names = [
        'iconTrigger',
        'iconCheckOnly',
        'iconDrag',
        'iconUp',
        'iconDown',
        'iconRemove',
        'iconMore',
        'iconBack',
        'iconHelp',
        'iconInfo',
        'iconAttention',
        'iconError',
        'iconFilter',
    ] as const;

    it('are icon data, line drawings on the 24 px grid', () => {
        for (const name of names) {
            const icon = icons[name];
            expect(icons.isIconData(icon), name).toBe(true);
            expect(icon.viewBox, name).toBeUndefined();
            expect(icon.mode, name).toBe('stroke');
            expect(icon.paths.length, name).toBeGreaterThan(0);
            for (const d of icon.paths) {
                expect(d, name).toMatch(/^[Mm]/);
            }
        }
    });
});

describe('LineArtImage', () => {
    // a 2x2 opaque white picture, as a vendor's device pictures often are
    const WHITE =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP8////fwYGBgAT+AP9fmTFNQAAAABJRU5ErkJggg==';

    it('keeps its square box with a picture, without one and with one that fails', async () => {
        const {rerender} = render(LineArtImage, {props: {src: WHITE, size: 40, label: 'HmIP-BSM', testId: 'pic'}});
        const box = screen.getByTestId('pic');
        expect(box.dataset['state']).toBe('picture');
        expect(box.getAttribute('title')).toBe('HmIP-BSM');
        const img = box.querySelector('img')!;
        expect(img.getAttribute('alt')).toBe('');
        expect(img.getAttribute('loading')).toBe('lazy');
        if (hasLayout) expect(size(box)).toEqual({w: 40, h: 40});
        // it cannot be loaded: the two letters, in the same box
        await fireEvent.error(img);
        expect(box.dataset['state']).toBe('fallback');
        expect(box.textContent).toBe('HM');
        if (hasLayout) expect(size(box)).toEqual({w: 40, h: 40});
        // another address is tried again
        await rerender({src: WHITE + '#2', size: 40, label: 'HmIP-BSM', testId: 'pic'});
        expect(box.dataset['state']).toBe('picture');
        await rerender({src: '', size: 40, label: '', testId: 'pic'});
        expect(box.dataset['state']).toBe('fallback');
        expect(box.textContent).toBe('');
        expect(box.hasAttribute('title')).toBe(false);
    });

    it('draws the fallback snippet instead of the letters', () => {
        const fallback = createRawSnippet(() => ({render: () => '<svg data-testid="glyph"></svg>'}));
        render(LineArtImage, {props: {label: 'Thing', fallback, testId: 'pic'}});
        expect(screen.getByTestId('pic').querySelector('[data-testid=glyph]')).not.toBeNull();
        expect(screen.getByTestId('pic').textContent).toBe('');
    });

    it('is turned round in dark and blended into what is behind it in both themes', () => {
        render(LineArtImage, {props: {src: WHITE, testId: 'pic'}});
        const img = screen.getByTestId('pic').querySelector('img')!;
        document.documentElement.setAttribute('data-theme', 'light');
        expect(getComputedStyle(img).filter).toBe('none');
        expect(getComputedStyle(img).mixBlendMode).toBe('multiply');
        document.documentElement.setAttribute('data-theme', 'dark');
        expect(getComputedStyle(img).filter).toContain('invert(1)');
        expect(getComputedStyle(img).filter).toContain('hue-rotate(180deg)');
        expect(getComputedStyle(img).mixBlendMode).toBe('screen');
    });
});

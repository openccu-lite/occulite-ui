import {fireEvent, render, screen} from '@testing-library/svelte';
import {createRawSnippet, flushSync} from 'svelte';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {page} from 'vitest/browser';

import '../css/app.css';
import {i18n} from '../i18n/i18n.svelte.js';
import Header from './Header.svelte';
import Harness from './HeaderHarness.test.svelte';
import {iconGithub} from '../icons/index.js';
import type {NavAction, NavItem} from './navigation.js';

/**
 * The bar is homematic-manager's, in numbers (measured there and on the first page that took it
 * over): 36 px with the hairline, the header ground, 10 px at the sides, the tabs as tall as the
 * bar and on the hairline, everything else in the middle of the line above it (17.5 px), controls
 * 24 px tall. Below 1024 px two such lines.
 */
const BAR = 36;

const items: NavItem[] = [
    {id: 'programs', label: 'Programs'},
    {id: 'variables', label: 'System variables', badge: 3},
    {id: 'schedule', label: 'Schedule'},
    {id: 'triggers', label: 'Triggers'},
    {id: 'history', label: 'History'},
    {id: 'import', label: 'Import'},
    {id: 'settings', label: 'Settings'},
];

const hasLayout = document.body.getBoundingClientRect().width > 0;

interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
    mid: number;
}

function box(element: Element): Box {
    const r = element.getBoundingClientRect();
    return {x: r.x, y: r.y, w: r.width, h: r.height, mid: r.y + r.height / 2};
}

function computed(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
}

function measure(): {
    header: Box;
    background: string;
    border: string;
    borderColour: string;
    padding: string[];
    title: Box;
    strip: Box;
    tabs: Box[];
    items: Box[];
} {
    const header = screen.getByTestId('bar');
    const style = getComputedStyle(header);
    return {
        header: box(header),
        background: style.backgroundColor,
        border: style.borderBottomWidth,
        borderColour: style.borderBottomColor,
        padding: [style.paddingLeft, style.paddingRight],
        title: box(header.querySelector('h1')!),
        strip: box(header.querySelector('[role=tablist]')!),
        tabs: [...header.querySelectorAll('[role=tab]')].map(box),
        items: ['count', 'version', 'help', 'theme'].map((id) => box(screen.getByTestId(id))),
    };
}

function near(got: number, want: number, what: string): void {
    expect(Math.abs(got - want), `${what}: ${String(got)}, wanted ${String(want)}`).toBeLessThanOrEqual(0.51);
}

afterEach(async () => {
    i18n.language = 'en';
    document.body.style.margin = '';
    document.documentElement.removeAttribute('data-theme');
    if (hasLayout) {
        await page.viewport(1280, 800);
    }
});

function renderBar(props: Record<string, unknown> = {}): ReturnType<typeof render> {
    document.body.style.margin = '0';
    return render(Harness, {props: {items, active: 'programs', ...props}});
}

describe('Header', () => {
    it('draws the name, the places as tabs and the group at the right', () => {
        renderBar();
        expect(screen.getByRole('heading', {level: 1, name: 'Logic'})).toBeTruthy();
        expect(screen.getByRole('tablist', {name: 'Tabs'})).toBeTruthy();
        expect(screen.getAllByRole('tab').map((tab) => tab.textContent.trim())).toEqual([
            'Programs',
            'System variables (3)',
            'Schedule',
            'Triggers',
            'History',
            'Import',
            'Settings',
        ]);
        expect(screen.getByRole('tab', {name: 'Programs'}).getAttribute('aria-selected')).toBe('true');
        expect(screen.getByTestId('bar-actions').contains(screen.getByTestId('theme'))).toBe(true);
        expect(screen.getByTestId('bar-nav')).toBe(screen.getByRole('tablist'));
    });

    it('names its navigation in the page language, or as the caller says', () => {
        const view = renderBar();
        i18n.language = 'de';
        flushSync();
        expect(screen.getByRole('tablist', {name: 'Reiter'})).toBeTruthy();
        void view.rerender({navLabel: 'Logic'});
        flushSync();
        expect(screen.getByRole('tablist', {name: 'Logic'})).toBeTruthy();
    });

    it('reports the place the user chose, by click and by arrow key, and shows it', async () => {
        const onnavigate = vi.fn<(id: string, item: NavItem) => void>();
        renderBar({onnavigate});
        await fireEvent.click(screen.getByRole('tab', {name: 'Settings'}));
        expect(onnavigate).toHaveBeenLastCalledWith('settings', items[6]);
        expect(screen.getByRole('tab', {name: 'Settings'}).getAttribute('aria-selected')).toBe('true');
        await fireEvent.keyDown(screen.getByRole('tab', {name: 'Settings'}), {key: 'ArrowRight'});
        expect(onnavigate).toHaveBeenLastCalledWith('programs', items[0]);
    });

    it('follows the place it is given, and shows the first for one it does not have', async () => {
        const view = renderBar({active: 'history'});
        expect(screen.getByRole('tab', {name: 'History'}).getAttribute('aria-selected')).toBe('true');
        await view.rerender({active: 'import'});
        expect(screen.getByRole('tab', {name: 'Import'}).getAttribute('aria-selected')).toBe('true');
        await view.rerender({active: 'gone'});
        expect(screen.getByRole('tab', {name: 'Programs'}).getAttribute('aria-selected')).toBe('true');
    });

    it('takes a brand in place of the name, and stands without places or a group', () => {
        const brand = createRawSnippet(() => ({render: () => '<img alt="Logo" width="20" height="20" />'}));
        render(Header, {props: {brand, title: 'ignored', testId: 'bar'}});
        expect(screen.getByAltText('Logo')).toBeTruthy();
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.queryByTestId('bar-actions')).toBeNull();
    });

    it("draws the group from data: a text, a link, a button - before the page's own items", async () => {
        const onclick = vi.fn<() => void>();
        const actionItems: NavAction[] = [
            {id: 'alarms', label: '2 alarms', tone: 'danger', onclick},
            {id: 'code', label: 'Source', icon: iconGithub, badge: 4, href: 'https://example.org/', target: '_blank'},
            {id: 'help', label: 'Help', icon: '?', href: '#help', title: 'How it works'},
            {id: 'version', label: 'Version 1.0.0', badge: 'dev'},
            {id: 'plain', label: 'Plain'},
        ];
        const own = createRawSnippet(() => ({render: () => '<button data-testid="own">own</button>'}));
        document.body.style.margin = '0';
        render(Header, {props: {title: 'Logic', items, active: 'programs', actionItems, actions: own, testId: 'bar'}});
        const group = screen.getByTestId('bar-actions');
        const at = (id: string): HTMLElement => group.querySelector<HTMLElement>(`[data-action="${id}"]`)!;
        // a button with its label; the tone is a class, nothing else
        expect(at('alarms').tagName).toBe('BUTTON');
        expect(at('alarms').textContent.trim()).toBe('2 alarms');
        expect(at('alarms').classList.contains('hmm-header-danger')).toBe(true);
        expect(at('alarms').getAttribute('aria-label')).toBeNull();
        await fireEvent.click(at('alarms'));
        expect(onclick).toHaveBeenCalledTimes(1);
        // a link with an icon: the label is its name and its tooltip, the count stands after the icon
        expect(at('code').tagName).toBe('A');
        expect(at('code').getAttribute('rel')).toBe('noopener');
        expect(at('code').getAttribute('aria-label')).toBe('Source (4)');
        expect(at('code').querySelector('svg')).toBeTruthy();
        expect(at('code').textContent.trim()).toBe('4');
        expect(at('code').closest('[data-tooltip]')?.getAttribute('data-tooltip')).toBe('Source');
        expect(at('help').textContent.trim()).toBe('?');
        expect(at('help').getAttribute('aria-label')).toBe('Help');
        expect(at('help').getAttribute('rel')).toBeNull();
        expect(at('help').closest('[data-tooltip]')?.getAttribute('data-tooltip')).toBe('How it works');
        // a text is the bar's small text, cut when the line is short
        expect(at('version').className).toContain('hmm-header-text');
        expect(at('version').textContent).toBe('Version 1.0.0 (dev)');
        expect(at('version').getAttribute('title')).toBe('Version 1.0.0');
        expect(at('plain').textContent).toBe('Plain');
        // the order: the data, then the snippet
        expect([...group.children].at(-1)).toBe(screen.getByTestId('own'));
        if (hasLayout) {
            const middle = (BAR - 1) / 2;
            for (const id of ['alarms', 'code', 'help']) {
                expect(at(id).getBoundingClientRect().height, id).toBe(24);
                near(box(at(id)).mid, middle, `the middle of ${id}`);
            }
            expect(screen.getByTestId('bar').getBoundingClientRect().height).toBe(BAR);
        }
    });

    for (const theme of ['light', 'dark'] as const) {
        it.skipIf(!hasLayout)(`is one line of 36 px with everything in line (${theme})`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            renderBar();
            const root = getComputedStyle(document.documentElement);
            const m = measure();
            const width = document.documentElement.clientWidth;

            // the token is the height, and it is 36 px
            expect(root.getPropertyValue('--hmm-header-height').trim()).toBe(`${String(BAR)}px`);
            expect(m.header.h).toBe(BAR);
            // the header ground, a hairline under it, 10 px at the sides
            expect(m.background).toBe(computed(root.getPropertyValue('--hmm-header-bg')));
            expect(m.border).toBe('1px');
            expect(m.borderColour).toBe(computed(root.getPropertyValue('--hmm-border')));
            expect(m.padding).toEqual(['10px', '10px']);

            // the tabs are as tall as the bar and end on its lower edge (on the hairline)
            expect(m.tabs).toHaveLength(7);
            for (const [index, tab] of m.tabs.entries()) {
                near(tab.h, BAR, `the height of tab ${String(index)}`);
                near(tab.y, m.header.y, `the top of tab ${String(index)}`);
            }

            // the name and the items: the middle of the line above the hairline, the controls 24 px
            const middle = m.header.y + (BAR - 1) / 2;
            near(m.title.mid, middle, 'the middle of the name');
            for (const [index, item] of m.items.entries()) {
                near(item.mid, middle, `the middle of item ${String(index)}`);
            }
            for (const index of [0, 2, 3]) {
                expect(m.items[index]?.h).toBe(24);
            }
            // the last one 10 px from the right edge, the name 10 px from the left, 8 px between the items
            const last = m.items[3]!;
            near(last.x + last.w, width - 10, 'the right edge of the last item');
            near(m.title.x, 10, 'the left edge of the name');
            near(last.x - (m.items[2]!.x + m.items[2]!.w), 8, 'the gap between two items');
            expect(m.strip.x + m.strip.w).toBeLessThan(m.items[0]!.x);
            expect(document.documentElement.scrollWidth).toBe(width);
        });
    }

    it.skipIf(!hasLayout)('changes no box when another place is opened', async () => {
        const view = renderBar();
        const before = measure();
        await view.rerender({active: 'settings'});
        const after = measure();
        expect(after).toEqual(before);
    });

    it.skipIf(!hasLayout)("is two lines of 36 px at a phone's width, the tabs scrolling in theirs", async () => {
        await page.viewport(390, 844);
        const view = renderBar({active: 'settings'});
        const m = measure();
        const width = document.documentElement.clientWidth;
        expect(m.header.h).toBe(2 * BAR);
        for (const [index, tab] of m.tabs.entries()) {
            near(tab.h, BAR, `the height of tab ${String(index)}`);
            near(tab.y, m.header.y + BAR, `the top of tab ${String(index)}`);
        }
        const middle = m.header.y + (BAR - 1) / 2;
        near(m.title.mid, middle, 'the middle of the name');
        for (const [index, item] of m.items.entries()) {
            near(item.mid, middle, `the middle of item ${String(index)}`);
        }
        // the strip is as wide as the bar inside its 10 px, and nothing reaches out of the window
        near(m.strip.x, 10, "the strip's left edge");
        near(m.strip.w, width - 20, "the strip's width");
        expect(document.documentElement.scrollWidth).toBe(width);
        // the version is cut, the controls keep their boxes
        expect(screen.getByTestId('version').scrollWidth).toBeGreaterThan(screen.getByTestId('version').clientWidth);
        expect(m.items[3]?.w).toBe(26);
        // the open place is in the strip - the last one here, then the first again
        const strip = screen.getByRole('tablist').getBoundingClientRect();
        const inStrip = (name: string): boolean => {
            const tab = screen.getByRole('tab', {name}).getBoundingClientRect();
            return tab.left >= strip.left - 0.5 && tab.right <= strip.right + 0.5;
        };
        expect(inStrip('Settings')).toBe(true);
        expect(inStrip('Programs')).toBe(false);
        await view.rerender({active: 'programs'});
        expect(inStrip('Programs')).toBe(true);
    });

    it.skipIf(!hasLayout)('fades the tabs out at an edge where they are cut, and only there', async () => {
        await page.viewport(390, 844);
        renderBar({active: 'programs'});
        const header = screen.getByTestId('bar');
        const strip = screen.getByRole('tablist');
        const settle = (): Promise<void> =>
            new Promise((resolve) => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        resolve();
                    });
                });
            });
        await settle();
        expect(header.classList.contains('hmm-header-cut-end')).toBe(true);
        expect(header.classList.contains('hmm-header-cut-start')).toBe(false);
        expect(getComputedStyle(strip).maskImage).toContain('gradient');

        strip.scrollLeft = 40;
        strip.dispatchEvent(new Event('scroll'));
        await settle();
        expect(header.classList.contains('hmm-header-cut-start')).toBe(true);
        expect(header.classList.contains('hmm-header-cut-end')).toBe(true);

        strip.scrollLeft = strip.scrollWidth;
        strip.dispatchEvent(new Event('scroll'));
        await settle();
        expect(header.classList.contains('hmm-header-cut-end')).toBe(false);

        await page.viewport(1280, 800);
        await settle();
        expect(header.classList.contains('hmm-header-cut-start')).toBe(false);
        expect(header.classList.contains('hmm-header-cut-end')).toBe(false);
        expect(getComputedStyle(strip).maskImage).toBe('none');
    });

    it.skipIf(!hasLayout)("stays one line at a phone's width when told to", async () => {
        await page.viewport(390, 844);
        renderBar({narrow: false});
        expect(measure().header.h).toBe(BAR);
    });
});

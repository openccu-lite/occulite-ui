import {fireEvent, render, screen} from '@testing-library/svelte';
import {createRawSnippet, flushSync} from 'svelte';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cdp, page} from 'vitest/browser';

import '../css/app.css';
import {i18n} from '../i18n/i18n.svelte.js';
import {iconGithub, iconMenu} from '../icons/index.js';
import type {NavAction, NavItem} from './navigation.js';
import Sidebar from './Sidebar.svelte';
import Harness from './SidebarHarness.test.svelte';

/**
 * The panel in numbers: 13rem (208 px) wide, folded a rail of 44 px; a head as tall as a bar
 * (36 px) without a bar's line; entries of 32 px (40 px at a phone's width) that keep their
 * place and their height whatever is open and whether the panel is folded. Below 768 px the
 * rail is all that takes room and the panel opens over the page.
 */
const PANEL = 208;
const RAIL = 44;
const HEAD = 36;
const ENTRY = 32;

const items: NavItem[] = [
    {id: 'dashboard', label: 'Dashboard', icon: iconMenu, href: '#/dashboard'},
    {id: 'areas', label: 'Areas', icon: iconGithub, href: '#/areas'},
    {id: 'sensors', label: 'Sensors', badge: 3, href: '#/sensors'},
    {id: 'outputs', label: 'Outputs', icon: '♪'},
    {id: 'log', label: 'Alarm log', href: '#/log'},
];

const onalarm = vi.fn<() => void>();
const actionItems: NavAction[] = [
    {id: 'alarms', label: '2 alarms', icon: '!', badge: 2, tone: 'danger', onclick: onalarm},
    {id: 'help', label: 'Help', icon: '?', href: 'https://example.org/help', target: '_blank'},
    {id: 'version', label: 'Version 1.0.0-beta.4+00a2eb0'},
    {id: 'state', label: 'Connected', icon: '●'},
];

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

function computed(value: string): string {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
}

const entry = (id: string): HTMLElement => document.querySelector<HTMLElement>(`[data-nav="${id}"]`)!;
const action = (id: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-action="${id}"]`);
const toggle = (): HTMLElement => screen.getByTestId('side-toggle');
const entries = (): Box[] => items.map((item) => box(entry(item.id)));

/** The drawer slides in: its box is where it belongs once the animation is over. */
async function settled(): Promise<void> {
    await Promise.all(document.getAnimations().map((animation) => animation.finished));
}

afterEach(async () => {
    i18n.language = 'en';
    document.body.style.margin = '';
    document.documentElement.removeAttribute('data-theme');
    onalarm.mockClear();
    if (hasLayout) {
        await page.viewport(1280, 800);
    }
});

function renderPanel(props: Record<string, unknown> = {}): ReturnType<typeof render> {
    document.body.style.margin = '0';
    return render(Harness, {props: {items, active: 'dashboard', actionItems, ...props}});
}

describe('Sidebar', () => {
    it('draws the name, the places as a list of links and buttons, and the group at the foot', () => {
        renderPanel();
        expect(screen.getByRole('heading', {level: 1, name: 'Alarm'})).toBeTruthy();
        const nav = screen.getByRole('navigation', {name: 'Navigation'});
        expect(screen.getByTestId('side-nav')).toBe(nav);
        expect([...nav.querySelectorAll('li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim())).toEqual([
            'Dashboard',
            'Areas',
            'S Sensors 3',
            '♪ Outputs',
            'A Alarm log',
        ]);
        // a place with an address is a link (a new tab, a copied address), one without is a button
        expect(entry('areas').tagName).toBe('A');
        expect(entry('areas').getAttribute('href')).toBe('#/areas');
        expect(entry('outputs').tagName).toBe('BUTTON');
        expect(entry('dashboard').getAttribute('aria-current')).toBe('page');
        expect(entry('areas').getAttribute('aria-current')).toBeNull();
        // the group: a button, a link that opens elsewhere, a text
        expect(action('alarms')?.tagName).toBe('BUTTON');
        expect(action('help')?.getAttribute('target')).toBe('_blank');
        expect(action('help')?.getAttribute('rel')).toBe('noopener');
        expect(action('version')?.tagName).toBe('SPAN');
        expect(action('version')?.getAttribute('title')).toBe('Version 1.0.0-beta.4+00a2eb0');
        expect(screen.getByTestId('side-actions').contains(screen.getByTestId('own'))).toBe(true);
        expect(screen.getByTestId('own-text')).toBeTruthy();
    });

    it('names itself and its fold button in the page language, or as the caller says', () => {
        const view = renderPanel();
        expect(toggle().getAttribute('aria-label')).toBe('Collapse navigation');
        expect(toggle().getAttribute('aria-expanded')).toBe('true');
        i18n.language = 'de';
        flushSync();
        expect(screen.getByRole('navigation', {name: 'Navigation'})).toBeTruthy();
        expect(toggle().getAttribute('aria-label')).toBe('Navigation einklappen');
        void view.rerender({folded: true});
        flushSync();
        expect(toggle().getAttribute('aria-label')).toBe('Navigation ausklappen');
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        void view.rerender({navLabel: 'Alarm'});
        flushSync();
        expect(screen.getByRole('navigation', {name: 'Alarm'})).toBeTruthy();
    });

    it("reports the place the user chose and shows it; a click for a new tab is the link's own", async () => {
        const onnavigate = vi.fn<(id: string, item: NavItem) => void>();
        renderPanel({onnavigate});
        const before = location.hash;
        await fireEvent.click(entry('log'));
        expect(onnavigate).toHaveBeenLastCalledWith('log', items[4]);
        expect(entry('log').getAttribute('aria-current')).toBe('page');
        expect(entry('dashboard').getAttribute('aria-current')).toBeNull();
        // the app navigates, not the link: the address is as it was
        expect(location.hash).toBe(before);
        await fireEvent.click(entry('outputs'));
        expect(onnavigate).toHaveBeenLastCalledWith('outputs', items[3]);
        // with a modifier the browser opens the link; the panel reports nothing and stays
        const event = new MouseEvent('click', {bubbles: true, cancelable: true, ctrlKey: true});
        entry('areas').addEventListener(
            'click',
            (e) => {
                e.preventDefault();
            },
            {once: true},
        );
        entry('areas').dispatchEvent(event);
        expect(onnavigate).toHaveBeenCalledTimes(2);
        expect(entry('outputs').getAttribute('aria-current')).toBe('page');
    });

    it('follows the place it is given, and shows the first for one it does not have', async () => {
        const view = renderPanel({active: 'sensors'});
        expect(entry('sensors').getAttribute('aria-current')).toBe('page');
        await view.rerender({active: 'log'});
        expect(entry('log').getAttribute('aria-current')).toBe('page');
        await view.rerender({active: 'gone'});
        expect(entry('dashboard').getAttribute('aria-current')).toBe('page');
    });

    it('walks its entries with the arrow keys, the group included, around the ends', async () => {
        renderPanel();
        entry('dashboard').focus();
        await fireEvent.keyDown(entry('dashboard'), {key: 'ArrowDown'});
        expect(document.activeElement).toBe(entry('areas'));
        await fireEvent.keyDown(entry('areas'), {key: 'ArrowUp'});
        await fireEvent.keyDown(entry('dashboard'), {key: 'ArrowUp'});
        expect(document.activeElement).toBe(action('help'));
        await fireEvent.keyDown(action('help')!, {key: 'ArrowDown'});
        expect(document.activeElement).toBe(entry('dashboard'));
        // a key that is none of them, and a key on what is no entry, move nothing
        await fireEvent.keyDown(entry('dashboard'), {key: 'x'});
        toggle().focus();
        await fireEvent.keyDown(toggle(), {key: 'ArrowDown'});
        expect(document.activeElement).toBe(toggle());
    });

    it('runs an entry of the group, and stands without a group, a name or places', async () => {
        renderPanel();
        await fireEvent.click(action('alarms')!);
        expect(onalarm).toHaveBeenCalledTimes(1);
        document.body.innerHTML = '';
        const brand = createRawSnippet(() => ({render: () => '<img alt="Logo" width="20" height="20" />'}));
        render(Sidebar, {props: {brand, title: 'ignored', testId: 'bare'}});
        expect(screen.getByAltText('Logo')).toBeTruthy();
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.queryByTestId('bare-actions')).toBeNull();
        expect(screen.getByTestId('bare-nav').querySelectorAll('li')).toHaveLength(0);
        document.body.innerHTML = '';
        render(Sidebar, {props: {}});
        expect(screen.getByRole('navigation').getAttribute('data-testid')).toBeNull();
    });

    it('folds to icons: labels become names, counts sit on the icons, a text without an icon goes', async () => {
        const onfoldchange = vi.fn<(folded: boolean) => void>();
        renderPanel({onfoldchange});
        await fireEvent.click(toggle());
        expect(onfoldchange).toHaveBeenLastCalledWith(true);
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('heading')).toBeNull();
        // every place is still there, named, with its mark; the count is part of the name
        expect(entry('areas').getAttribute('aria-label')).toBe('Areas');
        expect(entry('sensors').getAttribute('aria-label')).toBe('Sensors (3)');
        expect(entry('sensors').textContent.replace(/\s+/g, '')).toBe('S3');
        expect(entry('log').textContent.trim()).toBe('A');
        expect(entry('sensors').closest('[data-tooltip]')?.getAttribute('data-tooltip')).toBe('Sensors (3)');
        // the group: the button and the link stay, the text with an icon is a named mark, the one without is gone
        expect(action('alarms')?.getAttribute('aria-label')).toBe('2 alarms (2)');
        expect(action('help')?.getAttribute('aria-label')).toBe('Help');
        expect(action('version')).toBeNull();
        expect(action('state')?.getAttribute('role')).toBe('img');
        expect(action('state')?.getAttribute('aria-label')).toBe('Connected');
        // the app's own foot is told
        expect(screen.queryByTestId('own-text')).toBeNull();
        expect(screen.getByTestId('own')).toBeTruthy();
        await fireEvent.click(toggle());
        expect(onfoldchange).toHaveBeenLastCalledWith(false);
        expect(screen.getByRole('heading', {name: 'Alarm'})).toBeTruthy();
        expect(entry('areas').getAttribute('aria-label')).toBeNull();
        expect(entry('areas').closest('[data-tooltip]')).toBeNull();
    });

    for (const theme of ['light', 'dark'] as const) {
        it.skipIf(!hasLayout)(`is a panel of 208 px beside the page, without a line across it (${theme})`, () => {
            document.documentElement.setAttribute('data-theme', theme);
            renderPanel();
            const root = getComputedStyle(document.documentElement);
            const side = box(screen.getByTestId('side'));
            const panel = screen.getByTestId('side-panel');
            const style = getComputedStyle(panel);
            const height = document.documentElement.clientHeight;
            const width = document.documentElement.clientWidth;
            // at the left, as tall as the window, the page beside it
            expect(side).toEqual({x: 0, y: 0, w: PANEL, h: height});
            expect(box(panel)).toEqual(side);
            expect(box(screen.getByTestId('page'))).toEqual({x: PANEL, y: 0, w: width - PANEL, h: height});
            // the header ground with a hairline at the page's side - and none under the name
            expect(style.backgroundColor).toBe(computed(root.getPropertyValue('--hmm-header-bg')));
            expect(style.borderRightWidth).toBe('1px');
            expect(style.borderRightColor).toBe(computed(root.getPropertyValue('--hmm-border')));
            const head = panel.querySelector('.hmm-sidebar-head')!;
            expect(box(head).h).toBe(HEAD);
            expect(getComputedStyle(head).borderBottomWidth).toBe('0px');
            // the entries: 32 px each, over the panel's width less its line, one under the other
            const list = entries();
            for (const [index, item] of list.entries()) {
                expect(item.h, `the height of entry ${String(index)}`).toBe(ENTRY);
                expect(item.x).toBe(0);
                expect(item.w).toBe(PANEL - 1);
                if (index > 0) {
                    expect(item.y - list[index - 1]!.y).toBe(ENTRY + 2);
                }
            }
            // the group stands on the lower edge
            const own = box(screen.getByTestId('side-foot'));
            expect(own.y + own.h).toBe(height - 6);
            expect(document.documentElement.scrollWidth).toBe(width);
            expect(document.documentElement.scrollHeight).toBe(height);
        });
    }

    it.skipIf(!hasLayout)('changes no box when another place is opened', async () => {
        const view = renderPanel();
        const before = {side: box(screen.getByTestId('side')), entries: entries(), help: box(action('help')!)};
        await view.rerender({active: 'log'});
        expect({side: box(screen.getByTestId('side')), entries: entries(), help: box(action('help')!)}).toEqual(before);
    });

    it.skipIf(!hasLayout)('folded is a rail of 44 px whose entries stand where they stood', async () => {
        renderPanel();
        const before = entries();
        const help = box(action('help')!);
        await fireEvent.click(toggle());
        const width = document.documentElement.clientWidth;
        expect(box(screen.getByTestId('side')).w).toBe(RAIL);
        expect(box(screen.getByTestId('page')).x).toBe(RAIL);
        expect(box(screen.getByTestId('page')).w).toBe(width - RAIL);
        for (const [index, item] of entries().entries()) {
            expect(item.y, `the top of entry ${String(index)}`).toBe(before[index]!.y);
            expect(item.h).toBe(ENTRY);
            expect(item.w).toBe(RAIL - 1);
        }
        // the icons are in the middle of the rail, where they were in the panel
        const icon = box(entry('areas').querySelector('.hmm-sidebar-icon')!);
        expect(icon.x + icon.w / 2).toBe((RAIL - 1) / 2);
        // a count lies on its icon and adds nothing to the entry
        const dot = box(entry('sensors').querySelector('.hmm-sidebar-dot')!);
        expect(dot.x + dot.w).toBeLessThanOrEqual(RAIL - 1);
        expect(dot.h).toBe(14);
        expect(box(action('help')!).h).toBe(help.h);
        expect(document.documentElement.scrollWidth).toBe(width);
        // an entry's name appears beside it, not on the entry below
        entry('areas').focus();
        flushSync();
        const bubble = box(screen.getByRole('tooltip'));
        expect(screen.getByRole('tooltip').textContent).toBe('Areas');
        // (4 px from the entry, which ends at the panel's line)
        expect(bubble.x).toBe(RAIL - 1 + 4);
        const areas = box(entry('areas'));
        expect(bubble.y).toBeGreaterThanOrEqual(areas.y);
        expect(bubble.y + bubble.h).toBeLessThanOrEqual(areas.y + areas.h);
    });

    it.skipIf(!hasLayout)("at a phone's width is the rail, and the panel a drawer over the page", async () => {
        await page.viewport(390, 844);
        const onnavigate = vi.fn<(id: string, item: NavItem) => void>();
        const onfoldchange = vi.fn<(folded: boolean) => void>();
        renderPanel({onnavigate, onfoldchange});
        flushSync();
        const width = document.documentElement.clientWidth;
        const side = (): Box => box(screen.getByTestId('side'));
        const pageBox = (): Box => box(screen.getByTestId('page'));
        // the rail, although the app did not fold it; entries a finger hits
        expect(side().w).toBe(RAIL);
        expect(pageBox()).toMatchObject({x: RAIL, w: width - RAIL});
        expect(entries()[0]?.h).toBe(40);
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByTestId('side-scrim')).toBeNull();
        const rail = pageBox();

        // the button opens the panel over the page: the page keeps its box, the app's fold is not touched
        await fireEvent.click(toggle());
        await settled();
        expect(onfoldchange).not.toHaveBeenCalled();
        expect(toggle().getAttribute('aria-expanded')).toBe('true');
        expect(pageBox()).toEqual(rail);
        expect(side().w).toBe(RAIL);
        const panel = screen.getByTestId('side-panel');
        expect(getComputedStyle(panel).position).toBe('fixed');
        expect(box(panel)).toEqual({x: 0, y: 0, w: PANEL, h: document.documentElement.clientHeight});
        expect(screen.getByRole('heading', {name: 'Alarm'})).toBeTruthy();
        expect(entry('areas').textContent).toContain('Areas');
        expect(box(screen.getByTestId('side-scrim'))).toEqual({
            x: 0,
            y: 0,
            w: width,
            h: document.documentElement.clientHeight,
        });
        expect(document.documentElement.scrollWidth).toBe(width);

        // a choice closes it
        await fireEvent.click(entry('areas'));
        expect(onnavigate).toHaveBeenLastCalledWith('areas', items[1]);
        expect(screen.queryByTestId('side-scrim')).toBeNull();
        expect(getComputedStyle(panel).position).not.toBe('fixed');
        expect(entry('areas').getAttribute('aria-current')).toBe('page');
        // so does a click beside it, and Escape - which hands the focus back to the button
        await fireEvent.click(toggle());
        await fireEvent.click(screen.getByTestId('side-scrim'));
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        await fireEvent.click(toggle());
        entry('log').focus();
        await fireEvent.keyDown(entry('log'), {key: 'Escape'});
        expect(screen.queryByTestId('side-scrim')).toBeNull();
        expect(document.activeElement).toBe(toggle());
        // Escape with nothing open does nothing
        await fireEvent.keyDown(toggle(), {key: 'Escape'});
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        // an entry of the group closes it too
        await fireEvent.click(toggle());
        await fireEvent.click(action('alarms')!);
        expect(onalarm).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('side-scrim')).toBeNull();

        // a wider window: the panel again, as the app has it, and an open drawer is gone
        await fireEvent.click(toggle());
        await page.viewport(1280, 800);
        await vi.waitFor(() => {
            expect(side().w).toBe(PANEL);
        });
        expect(screen.queryByTestId('side-scrim')).toBeNull();
        expect(entries()[0]?.h).toBe(ENTRY);
        await fireEvent.click(toggle());
        expect(onfoldchange).toHaveBeenLastCalledWith(true);
    });

    it.skipIf(!hasLayout)("keeps the desktop's panel at a phone's width when told to", async () => {
        await page.viewport(390, 844);
        renderPanel({narrow: false});
        flushSync();
        expect(box(screen.getByTestId('side')).w).toBe(PANEL);
        expect(entries()[0]?.h).toBe(ENTRY);
    });
});

describe('Sidebar groups of places', () => {
    it('draws a line above a place that begins a group, never above the first', () => {
        renderPanel({items: items.map((item, i) => (i === 0 || i === 2 ? {...item, separated: true} : item))});
        const lis = [...screen.getByTestId('side-nav').querySelectorAll('li')];
        expect(lis.map((li) => li.classList.contains('hmm-sidebar-separated'))).toEqual([
            false,
            false,
            true,
            false,
            false,
        ]);
        expect(getComputedStyle(lis[2]!).borderTopStyle).toBe('solid');
        expect(getComputedStyle(lis[1]!).borderTopStyle).toBe('none');
    });
});

describe('Sidebar with the parts of 0.6.0', () => {
    it('paints a folded count by its tone, and colours an unfolded one alike', async () => {
        const toned: NavItem[] = [
            {id: 'alarms', label: 'Alarms', icon: '!', badge: 2, badgeTone: 'danger'},
            {id: 'runs', label: 'Runs', icon: 'R', badge: 1, badgeTone: 'attention'},
            {id: 'plain', label: 'Plain', icon: 'P', badge: 5},
        ];
        const view = render(Sidebar, {props: {items: toned, folded: true, narrow: false, testId: 'side'}});
        const dot = (id: string): HTMLElement => entry(id).querySelector<HTMLElement>('.hmm-sidebar-dot')!;
        expect(dot('alarms').classList.contains('hmm-sidebar-dot-danger')).toBe(true);
        expect(dot('runs').classList.contains('hmm-sidebar-dot-attention')).toBe(true);
        expect(dot('plain').className).not.toContain('hmm-sidebar-dot-');
        if (hasLayout) {
            expect(getComputedStyle(dot('alarms')).backgroundColor).toBe(computed('var(--hmm-danger-bg)'));
            expect(getComputedStyle(dot('plain')).backgroundColor).toBe(computed('var(--hmm-accent)'));
        }
        await view.rerender({items: toned, folded: false, narrow: false, testId: 'side'});
        const badge = entry('alarms').querySelector<HTMLElement>('.hmm-sidebar-badge')!;
        expect(badge.classList.contains('hmm-sidebar-badge-danger')).toBe(true);
    });

    it.skipIf(!hasLayout)('makes every entry 40 px tall under a finger, at any width', async () => {
        await page.viewport(1280, 800);
        const session = cdp();
        await session.send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 1});
        try {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            render(Sidebar, {props: {items, actionItems, narrow: true, testId: 'side'}});
            for (const item of items) {
                expect(entry(item.id).getBoundingClientRect().height, item.id).toBe(40);
            }
            expect(toggle().getBoundingClientRect().height).toBe(36);
        } finally {
            await session.send('Emulation.setTouchEmulationEnabled', {enabled: false});
        }
    });
});

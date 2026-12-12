import {fireEvent, render, screen} from '@testing-library/svelte';
import {createRawSnippet, flushSync, type Component} from 'svelte';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {cdp} from 'vitest/browser';

import '../css/app.css';
import {i18n} from '../i18n/i18n.svelte.js';
import type {DataTableColumn, FlatRow} from '../table/tableModel.js';
import DataTableComponent from './DataTable.svelte';

/**
 * The table in a narrow window and under a finger: columns that give way by priority, rows
 * as cards below 40rem, the filter row behind a button, the whole row as a target, and rows a
 * thumb can hit.
 */
const DataTable = DataTableComponent as unknown as Component<Record<string, unknown>>;

const hasLayout = document.body.getBoundingClientRect().width > 0;

interface Program {
    id: string;
    name: string;
    description: string;
    next: string;
}

const rows: Program[] = Array.from({length: 5}, (_, index) => ({
    id: `p${String(index)}`,
    name: `Program ${String(index)}`,
    description: `Switches light ${String(index)} when somebody arrives`,
    next: `16:1${String(index)}`,
}));

const columns: DataTableColumn<Program>[] = [
    {key: 'name', label: 'Name', width: 200, minWidth: 120},
    {key: 'description', label: 'Description', width: 300, minWidth: 200, priority: 2},
    {key: 'next', label: 'Next time', width: 120, minWidth: 100, priority: 1},
];

const base = {rows, columns, getId: (row: Program) => row.id, height: 200, testId: 'table'};

let hosts: HTMLElement[] = [];

function host(width: number): HTMLElement {
    const element = document.createElement('div');
    element.style.width = `${String(width)}px`;
    element.style.height = '300px';
    document.body.append(element);
    hosts.push(element);
    return element;
}

afterEach(() => {
    i18n.language = 'en';
    for (const element of hosts) {
        element.remove();
    }
    hosts = [];
});

const frame = (): Promise<void> =>
    new Promise((resolve) => {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                resolve();
            });
        });
    });

const headLabels = (): string[] =>
    [...screen.getByTestId('table').querySelectorAll('.hmm-table-head [role=columnheader]')].map(
        (cell) => cell.getAttribute('aria-label') ?? '',
    );

describe.skipIf(!hasLayout)('DataTable in a narrow table', () => {
    it('leaves out the columns with the highest priority instead of scrolling sideways', async () => {
        const target = host(1000);
        render(DataTable, {target, props: base});
        await frame();
        expect(headLabels()).toEqual(['Name', 'Description', 'Next time']);

        target.style.width = '400px';
        await frame();
        flushSync();
        expect(headLabels()).toEqual(['Name', 'Next time']);
        const body = screen.getByTestId('table').querySelector('.hmm-table-body')!;
        expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth);

        target.style.width = '200px';
        await frame();
        flushSync();
        expect(headLabels()).toEqual(['Name']);
    });

    it('still finds a row by the text of a column it left out', async () => {
        const target = host(300);
        render(DataTable, {target, props: {...base, filter: 'light 3'}});
        await frame();
        flushSync();
        expect(headLabels()).toEqual(['Name', 'Next time']);
        expect(screen.getByTestId('table').querySelectorAll('.hmm-tr')).toHaveLength(1);
    });

    it('draws the rows as cards below 40rem, and as cells above', async () => {
        const card = createRawSnippet((row: () => Program, flat: () => FlatRow<Program>) => ({
            render: () =>
                `<div><strong>${row().name}</strong><span data-depth="${String(flat().depth)}">${row().next}</span></div>`,
        }));
        const target = host(500);
        render(DataTable, {target, props: {...base, card}});
        await frame();
        flushSync();
        const table = screen.getByTestId('table');
        const first = table.querySelector<HTMLElement>('.hmm-tr')!;
        expect(first.classList.contains('hmm-tr-card')).toBe(true);
        expect(first.getBoundingClientRect().height).toBe(56);
        expect(first.textContent).toContain('Program 0');
        expect(table.querySelector<HTMLElement>('.hmm-table-head')!.hidden).toBe(true);
        // (hidden for real: the head's own display must not bring the labels back)
        expect(getComputedStyle(table.querySelector<HTMLElement>('.hmm-table-head')!).display).toBe('none');
        expect(table.querySelector('.hmm-table-filters')).toBeNull();

        target.style.width = '800px';
        await frame();
        flushSync();
        const row = table.querySelector<HTMLElement>('.hmm-tr')!;
        expect(row.classList.contains('hmm-tr-card')).toBe(false);
        expect(row.getBoundingClientRect().height).toBe(30);
        expect(table.querySelector<HTMLElement>('.hmm-table-head')!.hidden).toBe(false);
    });

    it('takes a breakpoint and a card height of its own', async () => {
        const card = createRawSnippet((row: () => Program) => ({render: () => `<div>${row().name}</div>`}));
        const target = host(700);
        render(DataTable, {target, props: {...base, card, cardBelow: 800, cardHeight: 64}});
        await frame();
        flushSync();
        const first = screen.getByTestId('table').querySelector<HTMLElement>('.hmm-tr')!;
        expect(first.getBoundingClientRect().height).toBe(64);
    });
});

describe('DataTable filter row behind a button', () => {
    it('opens and closes the filter row, and marks a filter that is set while it is closed', async () => {
        render(DataTable, {props: {...base, filterToggle: true}});
        const table = screen.getByTestId('table');
        expect(table.querySelector('.hmm-table-filters')).toBeNull();
        const toggle = screen.getByRole('button', {name: 'Column filters'});
        expect(toggle.getAttribute('aria-pressed')).toBe('false');

        await fireEvent.click(toggle);
        expect(toggle.getAttribute('aria-pressed')).toBe('true');
        await fireEvent.input(screen.getByLabelText('Filter: Name'), {target: {value: 'Program 2'}});
        expect(table.querySelectorAll('.hmm-tr')).toHaveLength(1);
        expect(table.querySelector('.hmm-table-filter-set')).toBeNull();

        await fireEvent.click(toggle);
        expect(table.querySelector('.hmm-table-filters')).toBeNull();
        // the filter still applies, and the button says so
        expect(table.querySelectorAll('.hmm-tr')).toHaveLength(1);
        expect(table.querySelector('.hmm-table-filter-set')).not.toBeNull();

        i18n.language = 'de';
        flushSync();
        expect(screen.getByRole('button', {name: 'Spaltenfilter'})).toBe(toggle);
    });

    it('can be opened from outside, and has no button without a filter row', () => {
        render(DataTable, {props: {...base, filterToggle: true, filtersOpen: true}});
        expect(screen.getByTestId('table').querySelector('.hmm-table-filters')).not.toBeNull();
        render(DataTable, {props: {...base, testId: 'other', filterToggle: true, columnFilterRow: false}});
        expect(screen.getAllByRole('button', {name: 'Column filters'})).toHaveLength(1);
    });

    it('keeps the always-open filter row by default', () => {
        render(DataTable, {props: base});
        expect(screen.getByTestId('table').querySelector('.hmm-table-filters')).not.toBeNull();
        expect(screen.queryByRole('button', {name: 'Column filters'})).toBeNull();
    });
});

describe('DataTable row click', () => {
    function withButton(): ReturnType<typeof createRawSnippet> {
        return createRawSnippet((row: () => Program, column: () => DataTableColumn<Program>) => ({
            render: () =>
                column().key === 'next'
                    ? `<span><button type="button" data-testid="switch-${row().id}">on</button></span>`
                    : `<span>${row()[column().key as keyof Program]}</span>`,
        }));
    }

    it('opens the row from a click anywhere on it, but not from a control in it', async () => {
        const onrowclick = vi.fn();
        render(DataTable, {props: {...base, onrowclick, cell: withButton()}});
        const table = screen.getByTestId('table');
        expect(table.querySelector('.hmm-table-clickable')).not.toBeNull();
        const cell = table.querySelector<HTMLElement>('[data-row-id="p1"] [data-column-key="description"]')!;
        await fireEvent.click(cell);
        expect(onrowclick).toHaveBeenCalledOnce();
        expect(onrowclick.mock.calls[0]![0]).toBe(rows[1]);
        expect(table.querySelector('[data-row-id="p1"]')!.getAttribute('aria-selected')).toBe('true');

        await fireEvent.click(screen.getByTestId('switch-p2'));
        expect(onrowclick).toHaveBeenCalledOnce();
        await fireEvent.click(cell, {ctrlKey: true});
        await fireEvent.click(cell, {shiftKey: true});
        expect(onrowclick).toHaveBeenCalledOnce();
    });

    it('opens the focused row with Enter when the table has no onactivate', async () => {
        const onrowclick = vi.fn();
        render(DataTable, {props: {...base, onrowclick}});
        const grid = screen.getByRole('grid');
        await fireEvent.keyDown(grid, {key: 'ArrowDown'});
        await fireEvent.keyDown(grid, {key: 'Enter'});
        expect(onrowclick).toHaveBeenCalledOnce();
        expect(onrowclick.mock.calls[0]![0]).toBe(rows[1]);
    });

    it('leaves Enter to onactivate where there is one, and the cursor alone without a handler', async () => {
        const onrowclick = vi.fn();
        const onactivate = vi.fn();
        render(DataTable, {props: {...base, onrowclick, onactivate}});
        await fireEvent.keyDown(screen.getByRole('grid'), {key: 'Enter'});
        expect(onactivate).toHaveBeenCalledOnce();
        expect(onrowclick).not.toHaveBeenCalled();
    });
});

describe.skipIf(!hasLayout)('DataTable under a finger', () => {
    it('draws its rows 40 px tall under a coarse pointer, or as told', async () => {
        const session = cdp();
        await session.send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 1});
        try {
            await frame();
            expect(matchMedia('(pointer: coarse)').matches).toBe(true);
            render(DataTable, {props: base});
            render(DataTable, {props: {...base, testId: 'mouse', touchRowHeight: false}});
            render(DataTable, {props: {...base, testId: 'tall', touchRowHeight: 48}});
            flushSync();
            const height = (id: string): number =>
                screen.getByTestId(id).querySelector('.hmm-tr')!.getBoundingClientRect().height;
            expect(height('table')).toBe(40);
            expect(height('mouse')).toBe(30);
            expect(height('tall')).toBe(48);
            const input = screen.getByTestId('table').querySelector('.hmm-tf-input')!;
            expect(input.getBoundingClientRect().height).toBe(36);
        } finally {
            await session.send('Emulation.setTouchEmulationEnabled', {enabled: false});
        }
    });

    it('keeps 30 px rows with a mouse', () => {
        render(DataTable, {props: base});
        expect(screen.getByTestId('table').querySelector('.hmm-tr')!.getBoundingClientRect().height).toBe(30);
    });
});

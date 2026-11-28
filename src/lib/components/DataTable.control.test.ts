import {fireEvent, render, screen, within} from '@testing-library/svelte';
import type {Component} from 'svelte';
import {describe, expect, it, vi} from 'vitest';

import '../css/app.css';
import type {DataTableColumn, SortState} from '../table/tableModel.js';
import DataTableComponent from './DataTable.svelte';

/**
 * The table's state from outside: an app keeps the sorting, the search and the fields of the filter
 * row in its address, sets them when the address changes and hears when the user changes them.
 */
const DataTable = DataTableComponent as unknown as Component<Record<string, unknown>>;

interface Row {
    id: string;
    name: string;
    kind: 'bool' | 'number' | 'text';
    stamp?: number;
}

const kinds = {bool: 'Logikwert', number: 'Zahl', text: 'Zeichenkette'} as const;

const columns: DataTableColumn<Row>[] = [
    {key: 'name', label: 'Name', width: 200},
    {
        key: 'kind',
        label: 'Typ',
        width: 120,
        value: (row) => kinds[row.kind],
        filterValue: (row) => row.kind,
        filterOptions: Object.entries(kinds).map(([value, label]) => ({value, label})),
    },
    {
        key: 'stamp',
        label: 'Zuletzt',
        width: 120,
        align: 'right',
        value: (row) => (row.stamp === undefined ? '' : `vor ${String(row.stamp)} min`),
        sortValue: (row) => (row.stamp === undefined ? undefined : -row.stamp),
        emptyLast: true,
    },
];

const rows: Row[] = [
    {id: 'a', name: 'Öl 10', kind: 'number', stamp: 5},
    {id: 'b', name: 'Zeit', kind: 'text'},
    {id: 'c', name: 'äpfel', kind: 'number', stamp: 120},
    {id: 'd', name: 'Öl 9', kind: 'bool', stamp: 30},
    {id: 'e', name: 'Apfel', kind: 'bool', stamp: 30},
];

const base = {columns, rows, getId: (row: Row) => row.id, height: 300, testId: 'grid'};

const hasLayout = document.body.getBoundingClientRect().width > 0;

function order(): string {
    return screen
        .getAllByRole('row')
        .filter((element) => element.dataset['rowId'] !== undefined)
        .map((element) => element.dataset['rowId'])
        .join('');
}

function sortButton(name: string): HTMLElement {
    return within(screen.getByRole('columnheader', {name})).getByRole('button');
}

describe('DataTable, its state from outside', () => {
    it('shows the sorting it is given and follows when it changes', async () => {
        const view = render(DataTable, {props: {...base, sort: {key: 'name', direction: 'desc'}}});
        expect(order()).toBe('badce');
        expect(screen.getByRole('columnheader', {name: 'Name'}).getAttribute('aria-sort')).toBe('descending');
        expect(screen.getByRole('columnheader', {name: 'Name'}).textContent).toContain('▼');

        await view.rerender({sort: {key: 'stamp', direction: 'asc'}});
        // by the stamp, not by the text ("vor 120 min" before "vor 30 min"); none: last
        expect(order()).toBe('cdeab');
        await view.rerender({sort: {key: 'stamp', direction: 'desc'}});
        expect(order()).toBe('adecb');
        await view.rerender({sort: undefined});
        expect(order()).toBe('abcde');
        expect(screen.getByRole('columnheader', {name: 'Zuletzt'}).getAttribute('aria-sort')).toBe('none');
    });

    it('reports every click on a column label: ascending, descending, as the rows came', async () => {
        const onsortchange = vi.fn<(sort: SortState | undefined) => void>();
        render(DataTable, {props: {...base, onsortchange}});
        await fireEvent.click(sortButton('Name'));
        // the German order: äpfel and Apfel (the same but for the accent: as they came), Öl 9, Öl 10, Zeit
        expect(order()).toBe('cedab');
        await fireEvent.click(sortButton('Name'));
        await fireEvent.click(sortButton('Name'));
        await fireEvent.click(sortButton('Typ'));
        expect(onsortchange.mock.calls.map(([sort]) => sort)).toEqual([
            {key: 'name', direction: 'asc'},
            {key: 'name', direction: 'desc'},
            undefined,
            {key: 'kind', direction: 'asc'},
        ]);
        // equal types keep the order the rows came in
        expect(order()).toBe('deacb');
    });

    it('sorts in the locale it is given', () => {
        render(DataTable, {props: {...base, sort: {key: 'name', direction: 'asc'}, locale: 'sv'}});
        // Swedish: ä and ö after z
        expect(order()).toBe('ebcda');
    });

    it('shows the column filters it is given, in the fields and in the rows', async () => {
        const view = render(DataTable, {props: {...base, columnFilters: {name: 'öl'}}});
        expect(order()).toBe('ad');
        expect((screen.getByLabelText('Filter: Name') as HTMLInputElement).value).toBe('öl');

        await view.rerender({columnFilters: {kind: 'number'}});
        expect(order()).toBe('ac');
        expect((screen.getByLabelText('Filter: Name') as HTMLInputElement).value).toBe('');
        expect((screen.getByLabelText('Filter: Typ') as HTMLSelectElement).value).toBe('number');

        await view.rerender({columnFilters: {}});
        expect(order()).toBe('abcde');
        expect((screen.getByLabelText('Filter: Typ') as HTMLSelectElement).value).toBe('');
    });

    it('draws a list of choices for a column that has them, with "all" first, in the page language', async () => {
        const onfilterchange = vi.fn<(filters: {filter: string; columnFilters: Record<string, string>}) => void>();
        render(DataTable, {props: {...base, onfilterchange}});
        const select = screen.getByLabelText('Filter: Typ') as HTMLSelectElement;
        expect(select.tagName).toBe('SELECT');
        expect([...select.options].map((option) => [option.value, option.textContent])).toEqual([
            ['', 'All'],
            ['bool', 'Logikwert'],
            ['number', 'Zahl'],
            ['text', 'Zeichenkette'],
        ]);
        await fireEvent.change(select, {target: {value: 'bool'}});
        expect(order()).toBe('de');
        await fireEvent.input(screen.getByLabelText('Filter: Name'), {target: {value: 'apf'}});
        expect(order()).toBe('e');
        await fireEvent.change(select, {target: {value: ''}});
        expect(order()).toBe('e');
        // an emptied field leaves no entry behind
        expect(onfilterchange.mock.calls.map(([filters]) => filters)).toEqual([
            {filter: '', columnFilters: {kind: 'bool'}},
            {filter: '', columnFilters: {kind: 'bool', name: 'apf'}},
            {filter: '', columnFilters: {name: 'apf'}},
        ]);
    });

    it('names the first choice as the caller says', () => {
        render(DataTable, {props: {...base, allLabel: 'Jeder Typ'}});
        expect((screen.getByLabelText('Filter: Typ') as HTMLSelectElement).options[0]?.textContent).toBe('Jeder Typ');
    });

    it('draws the search over all columns in the band when asked, and clears it with the filters', async () => {
        const onfilterchange = vi.fn<(filters: {filter: string; columnFilters: Record<string, string>}) => void>();
        render(DataTable, {props: {...base, searchBox: true, filter: 'zahl', onfilterchange}});
        const search = screen.getByTestId('grid-search') as HTMLInputElement;
        expect(search.value).toBe('zahl');
        expect(search.getAttribute('aria-label')).toBe('Filter all columns');
        // the text of the cells, in every filterable column
        expect(order()).toBe('ac');

        await fireEvent.input(search, {target: {value: 'nichts davon'}});
        expect(order()).toBe('');
        expect(screen.getByText('No row matches the filter')).toBeTruthy();
        await fireEvent.click(screen.getByTestId('grid-clear-filter'));
        expect(order()).toBe('abcde');
        expect(search.value).toBe('');
        expect(onfilterchange.mock.calls.map(([filters]) => filters)).toEqual([
            {filter: 'nichts davon', columnFilters: {}},
            {filter: '', columnFilters: {}},
        ]);
    });

    it('keeps a needle the page set itself when the filters are cleared', async () => {
        render(DataTable, {props: {...base, filter: 'zahl', columnFilters: {name: 'xyz'}}});
        expect(screen.queryByTestId('grid-search')).toBeNull();
        await fireEvent.click(screen.getByTestId('grid-clear-filter'));
        expect(order()).toBe('ac');
    });

    it('names its search as the caller says', () => {
        render(DataTable, {props: {...base, searchBox: true, searchLabel: 'Suchen…'}});
        expect(screen.getByPlaceholderText('Suchen…')).toBeTruthy();
    });

    it("gives a row the page's test id and classes", () => {
        render(DataTable, {
            props: {
                ...base,
                rowTestId: (row: Row) => `variable-${row.id}`,
                rowClass: (row: Row) => (row.kind === 'text' ? 'is-pale' : undefined),
            },
        });
        const row = screen.getByTestId('variable-b');
        expect(row.dataset['rowId']).toBe('b');
        expect(row.classList.contains('is-pale')).toBe(true);
        expect(row.classList.contains('hmm-tr')).toBe(true);
        expect(screen.getByTestId('variable-a').classList.contains('is-pale')).toBe(false);
    });

    it.skipIf(!hasLayout)('moves no column when it is sorted or filtered', async () => {
        render(DataTable, {props: base});
        const table = document.querySelector<HTMLElement>('.hmm-table')!;
        table.style.width = '900px';
        const boxes = (): number[][] =>
            screen.getAllByRole('columnheader').map((element) => {
                const box = element.getBoundingClientRect();
                return [box.left, box.width];
            });
        const before = boxes();
        await fireEvent.click(sortButton('Name'));
        expect(boxes()).toEqual(before);
        await fireEvent.click(sortButton('Name'));
        expect(boxes()).toEqual(before);
        await fireEvent.input(screen.getByLabelText('Filter: Name'), {target: {value: 'öl'}});
        expect(boxes()).toEqual(before);
        // no row at all: the head stays where it was
        await fireEvent.input(screen.getByLabelText('Filter: Name'), {target: {value: 'nichts'}});
        expect(boxes()).toEqual(before);
    });

    it.skipIf(!hasLayout)('keeps its head while the body scrolls, and its measures', async () => {
        const many = Array.from({length: 200}, (_unused, index): Row => ({
            id: String(index),
            name: `Zeile ${String(index)}`,
            kind: 'text',
        }));
        render(DataTable, {props: {...base, rows: many, countText: '200'}});
        const table = document.querySelector<HTMLElement>('.hmm-table')!;
        table.style.width = '900px';
        const head = table.querySelector<HTMLElement>('.hmm-table-head')!;
        const body = table.querySelector<HTMLElement>('.hmm-table-body')!;
        const top = head.getBoundingClientRect().top;
        body.scrollTop = 3000;
        await fireEvent.scroll(body);
        expect(head.getBoundingClientRect().top).toBe(top);
        expect(screen.getByText('Zeile 100')).toBeTruthy();
        // the measures the apps hold their tables against
        const row = table.querySelector<HTMLElement>('.hmm-tr')!;
        expect(row.getBoundingClientRect().height).toBe(30);
        expect(head.getBoundingClientRect().height).toBe(26);
        expect(table.querySelector<HTMLElement>('.hmm-table-filters')!.getBoundingClientRect().height).toBe(27);
        expect(getComputedStyle(row).fontSize).toBe('12px');
        expect(getComputedStyle(head.querySelector('.hmm-th')!).fontSize).toBe('11px');
    });

    it.skipIf(!hasLayout)("at a phone's width scrolls sideways inside itself and wraps its band", async () => {
        const wide: DataTableColumn<Row>[] = [
            ...columns,
            {key: 'a', label: 'A', width: 120, fixed: true, value: () => 'a'},
            {key: 'b', label: 'B', width: 120, fixed: true, value: () => 'b'},
        ];
        render(DataTable, {
            props: {
                ...base,
                columns: wide,
                searchBox: true,
                countText: '5 Zeilen',
                caption: 'Eine lange Überschrift der Tabelle',
            },
        });
        const table = document.querySelector<HTMLElement>('.hmm-table')!;
        table.style.width = '370px';
        await Promise.resolve();
        const body = table.querySelector<HTMLElement>('.hmm-table-body')!;
        const band = table.querySelector<HTMLElement>('.hmm-table-band')!;
        // the columns need more than the table has: the body scrolls, the table keeps its width
        expect(body.scrollWidth).toBeGreaterThan(body.clientWidth);
        expect(table.getBoundingClientRect().width).toBe(370);
        // nothing of the band reaches out of it
        expect(band.scrollWidth).toBeLessThanOrEqual(band.clientWidth);
        for (const element of band.querySelectorAll<HTMLElement>('input, .hmm-table-count, .hmm-table-caption')) {
            const box = element.getBoundingClientRect();
            expect(box.right).toBeLessThanOrEqual(band.getBoundingClientRect().right);
            expect(box.left).toBeGreaterThanOrEqual(band.getBoundingClientRect().left);
        }
        // the head follows the body sideways
        body.scrollLeft = 30;
        await fireEvent.scroll(body);
        expect(body.scrollLeft).toBe(30);
        expect(table.querySelector<HTMLElement>('.hmm-table-head')!.style.transform).toBe('translateX(-30px)');
    });

    /**
     * Seen on a phone with a table that draws every row (`overscan`): the table was shorter than its
     * rows, the rows squeezed the band, and the band's last line - the search and the count - lay
     * under the column labels.
     */
    it.skipIf(!hasLayout)('keeps every line of its band when the table is shorter than its rows', async () => {
        const many = Array.from({length: 60}, (_unused, index): Row => ({
            id: String(index),
            name: `Zeile ${String(index)}`,
            kind: 'text',
        }));
        render(DataTable, {
            props: {
                columns,
                getId: (row: Row) => row.id,
                rows: many,
                overscan: many.length,
                searchBox: true,
                countText: '60 Zeilen',
                caption: 'Eine lange Überschrift der Tabelle, die eine Zeile für sich braucht',
            },
        });
        const table = document.querySelector<HTMLElement>('.hmm-table')!;
        table.style.width = '300px';
        table.style.height = '320px';
        await Promise.resolve();
        const band = table.querySelector<HTMLElement>('.hmm-table-band')!;
        const head = table.querySelector<HTMLElement>('.hmm-table-head')!;
        // several lines, all of them inside the band, and the labels start under it
        expect(band.getBoundingClientRect().height).toBeGreaterThan(50);
        expect(band.scrollHeight).toBeLessThanOrEqual(band.clientHeight);
        for (const element of band.querySelectorAll<HTMLElement>('input, .hmm-table-count, .hmm-table-caption')) {
            expect(element.getBoundingClientRect().bottom).toBeLessThanOrEqual(band.getBoundingClientRect().bottom);
        }
        expect(head.getBoundingClientRect().top).toBeGreaterThanOrEqual(band.getBoundingClientRect().bottom);
        // the rows scroll in what is left
        const body = table.querySelector<HTMLElement>('.hmm-table-body')!;
        expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
        expect(body.getBoundingClientRect().bottom).toBeLessThanOrEqual(table.getBoundingClientRect().bottom);
    });
});

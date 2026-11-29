import {describe, expect, it} from 'vitest';

import {iconGithub} from '../icons/index.js';
import {activeNavId, navActionKind, navItem, navMark, neighbourNavItem, type NavItem} from './navigation.js';

const items: NavItem[] = [
    {id: 'programs', label: 'Programs', href: '#/programs'},
    {id: 'variables', label: 'Variables', badge: 2, icon: 'x'},
    {id: 'settings', label: 'Settings'},
];

describe('the navigation model', () => {
    it('finds an item by its id', () => {
        expect(navItem(items, 'variables')?.label).toBe('Variables');
        expect(navItem(items, 'gone')).toBeUndefined();
    });

    it('opens the first item when the id names none', () => {
        expect(activeNavId(items, 'settings')).toBe('settings');
        expect(activeNavId(items, 'gone')).toBe('programs');
        expect(activeNavId([], 'gone')).toBe('');
    });

    it('walks to the neighbours around the ends', () => {
        expect(neighbourNavItem(items, 'programs', 1)?.id).toBe('variables');
        expect(neighbourNavItem(items, 'settings', 1)?.id).toBe('programs');
        expect(neighbourNavItem(items, 'programs', -1)?.id).toBe('settings');
        expect(neighbourNavItem(items, 'gone', 1)?.id).toBe('variables');
        expect(neighbourNavItem([], 'gone', 1)).toBeUndefined();
    });

    it('takes an icon as data or as a mark, and makes a mark of a label that has none', () => {
        const withIcon: NavItem = {id: 'code', label: 'Code', icon: iconGithub};
        expect(typeof withIcon.icon).toBe('object');
        expect(navMark('Areas')).toBe('A');
        expect(navMark('  übersicht')).toBe('Ü');
        expect(navMark('🔔 Alarm')).toBe('🔔');
        expect(navMark('')).toBe('•');
    });

    it('draws an entry of the group as what it has: a link, a button, a text', () => {
        expect(navActionKind({id: 'help', label: 'Help', href: '#help'})).toBe('link');
        expect(navActionKind({id: 'help', label: 'Help', href: '#help', onclick: () => undefined})).toBe('link');
        expect(navActionKind({id: 'alarms', label: '2 alarms', onclick: () => undefined})).toBe('button');
        expect(navActionKind({id: 'version', label: 'Version 1.0'})).toBe('text');
    });
});

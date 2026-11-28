import {describe, expect, it} from 'vitest';

import {activeNavId, navItem, neighbourNavItem, type NavItem} from './navigation.js';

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
});

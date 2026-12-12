# occulite-ui

openccu-lite's look for apps and addons: a Svelte 5 UI kit with the design tokens, a light and a
blue-grey dark theme, German and English strings, a virtualised `DataTable`, dialogs, menus,
tooltips, toasts, toolbars and the theme and language handling - and the frame side of
openccu-lite's embedding contract, so a page inside the system's shell follows the shell's theme
and language.

Its consumers are [homematic-manager](https://github.com/hobbyquaker/homematic-manager), the
system's own web interface ([occulited](https://github.com/openccu-lite/occulited)) and the addons
for openccu-lite and the classic CCU.

**Status: 0.x.** The API is settling; in 0.x a minor version may break (the
[CHANGELOG](CHANGELOG.md) says what and how to migrate), a patch never does. The CSS prefixes
`--hmm-*`, `hmm-*` and `ol-*` stay through 0.x and are renamed before 1.0.

## Install

```sh
npm install occulite-ui
```

`svelte` (^5.40) is a peer dependency; the package has no runtime dependencies. It is a source
package: the `.svelte` files are compiled by your app's Svelte, so there is one Svelte runtime and
your compiler options apply.

## Vite setup

Vite with `@sveltejs/vite-plugin-svelte` is all it needs - the package carries the `svelte` export
condition. TypeScript consumers need `"moduleResolution": "bundler"` (or `node16`/`nodenext`).

When you link a local checkout of the kit (`npm link`, a workspace), keep a single Svelte:

```ts
// vite.config.ts
export default defineConfig({
  plugins: [svelte()],
  resolve: {dedupe: ['svelte']},
});
```

## Usage

```ts
// main.ts
import 'occulite-ui/app.css';
import {mount} from 'svelte';
import {addMessages, initI18n} from 'occulite-ui/i18n';
import {initTheme} from 'occulite-ui/theme';

import App from './App.svelte';
import {MESSAGES} from './messages.js';

addMessages(MESSAGES); // your strings, over the kit's; yours win
initI18n({storageKey: 'myapp.language'}); // follows openccu-lite's shell while embedded
initTheme({storageKey: 'myapp.theme'}); // 'system' | 'light' | 'dark'

mount(App, {target: document.getElementById('app')!});
```

```svelte
<script lang="ts">
  import {DataTable, Header, Notices, ThemeSwitch} from 'occulite-ui';
  import {NoticesStore} from 'occulite-ui/notices';
  import {t} from 'occulite-ui/i18n';
  import {cycleTheme, theme} from 'occulite-ui/theme';

  const notices = new NoticesStore();
  let tab = $state('devices');
</script>

{#if !theme.followsShell}
  <ThemeSwitch theme={theme.choice} onclick={cycleTheme} />
{/if}
<Header title="My app" items={[{id: 'devices', label: t('Devices')}]} bind:active={tab} />
<DataTable rows={[]} columns={[{key: 'name', label: t('Name')}]} getId={(row) => row.id} />
<Notices notices={notices.visible} ondismiss={(id) => notices.dismiss(id)} />
```

### What is in it

| Import                                           | What                                                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `occulite-ui`                                    | every component and helper below (tree-shakable)                                                      |
| `occulite-ui/components/<Name>`                  | one component                                                                                         |
| `occulite-ui/app.css`                            | `tokens.css` + `base.css`, import once                                                                |
| `occulite-ui/tokens.css`, `occulite-ui/base.css` | the custom properties alone; the global rules alone                                                   |
| `occulite-ui/i18n`                               | `t`, `has`, `translations`, `addMessages`, `initI18n`, `setLanguage`, `i18n.language`, the translator |
| `occulite-ui/theme`                              | `theme`, `initTheme`, `setTheme`, `cycleTheme`, `isDark`, `resolvedTheme`, `applyTheme`               |
| `occulite-ui/embedding`                          | `ShellEmbedding`, `shellEmbedding()`, the contract's constants                                        |
| `occulite-ui/table`                              | the table model, column widths, `LocalColumnWidths`, `setDataTableEnvironment`, `ROW_HEIGHT`          |
| `occulite-ui/dialog`                             | `Dialog` and its geometry helpers                                                                     |
| `occulite-ui/notices`                            | `NoticesStore`                                                                                        |
| `occulite-ui/icons`                              | icons as data (`IconData`), drawn by `Icon` and the toolbar buttons                                   |
| `occulite-ui/format`, `occulite-ui/clipboard`    | time, stamp and duration formatting (`formatShortStamp`, `formatFullStamp`); copying text             |
| `occulite-ui/qr`                                 | `decodeQrFile`, `decodeQrSource`, `qrCameraAvailable`: reading QR codes from pictures                 |

Every visible text of a component is a prop; when it is absent, the component falls back to the
kit's catalogue in the page's language, and re-renders when the language changes.

A denser app sets `--hmm-row-height` to another height (26 px, say) and passes the same number to
`DataTable`'s `rowHeight`: the virtualiser needs it as a number.

### Under a finger: `pointer: coarse`

With a mouse the controls are the desktop's dense 24 px. Under a coarse pointer - a phone, a
tablet - the kit makes them what a thumb hits, and nothing else changes:

| Token                  | Mouse | Finger | Drawn by                                                                    |
| ---------------------- | ----- | ------ | --------------------------------------------------------------------------- |
| `--hmm-control-height` | 24 px | 36 px  | `.hmm-button`, `.hmm-input`, `.hmm-select`, the toolbar buttons, the header |
| `--hmm-check-size`     | 13 px | 20 px  | every check box and radio button (`base.css`)                               |
| `--hmm-target-size`    | 24 px | 40 px  | the hit area of icon-sized controls: `HelpLink`, a notice's close button    |

`DataTable` draws its rows at least `touchRowHeight` (40 px) tall there and its labels and filter
fields as large as the controls; `Sidebar`'s entries and the menu entries are 40 px. An app's own
controls follow by using the tokens (`min-height: var(--hmm-control-height)`) or the same media
query.

### Buttons

`.hmm-button` is the plain button; `.hmm-button-primary` adds the accent of a page's main action,
`.hmm-button-danger` the red of a destructive one (dark text on a light red in the dark theme, so
it stays legible). A disabled button keeps its box, gets `--hmm-disabled-fg` on
`--hmm-disabled-bg` (at least 3 : 1, in both themes) and leaves the hit test to its parent: wrap it
in a `Tooltip` that says why it is disabled - `ToolbarButton` and `PrimaryToolbarButton` take the
reason as `reason`.

```svelte
<Tooltip text={inUse ? t('Used by {n} programs', {n}) : ''}>
  <button class="hmm-button hmm-button-danger" disabled={inUse} onclick={remove}>{t('Delete')}</button>
</Tooltip>
```

### Small parts: `HelpLink`, `Badge`, `LineArtImage`, `InlineNotice`, `TimeStamp`, icons

- **`HelpLink`** - the "?" after a heading: `<HelpLink href={docs + '#conditions'} label="Help:
Conditions" />`. One size in any text (a 20 px drawing, a 24 px hit area that does not grow the
  line); a link to a new tab, or a button with `onclick` and no `href`. Put it directly after the
  heading it explains, one per section.
- **`Badge`** - `kind="status"` for a state (a tinted ground, coloured text, by `tone`: `neutral`,
  `info`, `ok`, `attention`, `error`), `kind="tag"` for a label (a type, a kind, a channel letter;
  grey, no border), `kind="count"` for a number. A badge whose text changes with a state gets a
  `width` and keeps that box; a longer text is cut and whole in the tooltip.
- **`LineArtImage`** - a product picture that is a line drawing on white, as vendors ship them for
  their devices: `<LineArtImage src={url} size={40} label={type} />`. It looks cut out in both
  themes - dark lines in light, light lines in dark - whether the file has a transparent or an
  opaque white ground, on the page as on a tinted or selected row (`--hmm-lineart-filter`,
  `--hmm-lineart-blend`). The box is `size` pixels square and stays when there is no picture or it
  fails to load: then the `fallback` snippet is drawn, or two letters of `label`.
- **`InlineNotice`** - one notice in the page for every message: `kind` `info`, `attention`
  (nothing failed, but look) or `error` (announced at once), a `title`, the `message` or
  children, an optional action (`actionLabel` + `onaction`: "Retry", "Back to the list") and an
  optional close button (`ondismiss`). Say what happened and what the user can do, never the raw
  exception. The toasts at the window's edge stay `Notices`.
- **`TimeStamp`** - `<TimeStamp value={run.time} />`: as short as the day allows (today the time
  alone, yesterday and tomorrow by name, another day of the year day and month with the time,
  another year the short date), the full stamp in its tooltip. `formatShortStamp` and
  `formatFullStamp` in `occulite-ui/format` are the same without the element.
- **Icons** in `occulite-ui/icons`, line drawings that take the control's colour: `iconTrigger`
  (starts something), `iconCheckOnly` (only checked), `iconDrag`, `iconUp`, `iconDown`,
  `iconRemove`, `iconMore`, `iconBack` ("← Programs"), `iconHelp`, `iconInfo`, `iconAttention`,
  `iconError`, `iconFilter` - instead of font characters, which differ per platform.

### The bar on top: `Header`

`Header` is the bar homematic-manager has on top: the app's name, its places as tabs, and a group
of the page's own items at the right. One flat line of `--hmm-header-height` (36 px) on the header
ground with a hairline under it and 10 px at the sides; the tabs are as tall as the bar and lie
on the hairline, everything else stands in the middle of the line. Below 64rem (1024 px) the bar
is two such lines - the name and the items, then the tabs, which scroll in their strip and keep
the open one in view (`narrow={false}` keeps one line, for an app with a minimum width of its own).

```svelte
<script lang="ts">
  import {Header, ThemeSwitch, type NavItem} from 'occulite-ui';

  const items: NavItem[] = [
    {id: 'programs', label: t('Programs'), href: '#/programs'},
    {id: 'variables', label: t('System variables'), badge: alarms || undefined},
  ];
  let active = $state('programs');
</script>

<Header title="Logic" {items} bind:active onnavigate={(id) => show(id)}>
  {#snippet actions()}
    <span class="hmm-header-text" title={version}>{version}</span>
    <ThemeSwitch theme={theme.choice} onclick={cycleTheme} />
  {/snippet}
</Header>
```

- The navigation is data: `NavItem` is `{id, label, badge?, icon?, href?}`, `active` the open id
  (an id the items do not have shows the first), `onnavigate(id, item)` the user's choice. An app
  that must ask before it leaves a place binds `active` to a getter and a setter
  (`bind:active={() => tab, go}`) and decides in the setter. Nothing of the model is the bar's:
  another navigation component - a sidebar, a drawer - takes the same three props, so an app
  swaps one for the other without touching its routes. The header's tabs are buttons and show
  the label and the badge; `icon` and `href` are for a navigation that has room for a mark or
  draws links.
- `brand` (a snippet) replaces the name: a logo, a control of the app's own.
- `actions` is the group at the right. Controls keep their box (make them 24 px tall, as
  `ThemeSwitch` and the toolbar buttons are); an element with the class `hmm-header-text` is
  small, muted text that is cut when the line is short - give it a `title`.
- `actionItems` is the same group as data (`NavAction`, see the sidebar below), drawn before
  `actions`: a link or a button as a 24 px control that shows its icon - or, without one, its
  label - and its count, a text as `hmm-header-text`. An app that hands the group over as data
  can swap the bar for the sidebar and back.
- When the tabs do not fit, they scroll in their strip, the open one is brought into view, and a
  fade at the cut edge says there is more.
- `activeNavId`, `navItem` and `neighbourNavItem` are the model's helpers.

### The panel at the side: `Sidebar`

`Sidebar` is the same navigation as a panel at the left of the page instead of a bar on top of
it - for an app that is framed under another bar (openccu-lite's shell has its own on top) and
would otherwise put a second one under it. It takes the header's props:

```svelte
<script lang="ts">
  import {Sidebar, type NavAction, type NavItem} from 'occulite-ui';
  import {iconGithub} from 'occulite-ui/icons';

  const items: NavItem[] = [
    {id: 'programs', label: t('Programs'), href: '#/programs', icon: iconPrograms},
    {id: 'variables', label: t('System variables'), href: '#/variables', badge: alarms || undefined},
  ];
  const actionItems: NavAction[] = [
    {id: 'code', label: 'GitHub', icon: iconGithub, href: repository, target: '_blank'},
    {id: 'version', label: version},
  ];
  let active = $state('programs');
  let folded = $state(false);
</script>

<div style="display: flex; height: 100%">
  <Sidebar title="Logic" {items} bind:active onnavigate={(id) => show(id)} {actionItems} bind:folded />
  <main style="flex: 1 1 auto; min-width: 0; overflow: auto">…</main>
</div>
```

- **The panel** is 13rem wide (`--hmm-sidebar-width`) on the header ground with a hairline at the
  page's side and none across it: the head is as tall as a bar (`--hmm-header-height`) and holds
  the fold button and the name (`title`, or a `brand` snippet), the places follow one under the
  other, the group stands on the lower edge. An entry is 32 px tall and keeps its box whether it
  is the open place or not.
- **A place** with an `href` is a link - a click with Ctrl, Cmd, Shift or the middle button opens
  it in a new tab, a plain click is reported like the header's (`active`, `onnavigate`) and the
  app navigates - one without is a button. The open place carries `aria-current="page"`. Up and
  down walk the entries. `icon` is `IconData` (`occulite-ui/icons`, or an app's own
  `{paths, viewBox?, mode?}`), a character, or absent: then the label's first letter is the mark.
- **Folded** (`bind:folded`, `onfoldchange`; the app keeps the choice) the panel is a rail of
  44 px (`--hmm-sidebar-rail`): every entry stands where it stood, the labels become tooltips
  (beside the entry: `Tooltip`'s `side="beside"`) and accessible names, a count sits on its icon -
  in the accent, or by the item's `badgeTone` (`'danger'` for an alarm, `'attention'`).
- **Under a finger** (`pointer: coarse`) every entry is 40 px tall at any width. A help link in
  the foot is an entry like any other: `{id: 'help', label: t('Help'), icon: iconHelp, href,
target: '_blank'}`.
- **Below 48rem** (768 px) only the rail takes room. The button on top opens the whole panel over
  the page as a drawer - the page keeps its box - and a choice, Escape or a click beside it
  closes it. `narrow={false}` keeps the desktop's panel at every width.
- **`actionItems`** is the group as data, because a folded panel needs a folded form of it:
  `NavAction` is `{id, label, icon?, badge?, href?, target?, onclick?, title?, tone?}` - with
  `href` a link, with `onclick` a button, with neither a text (the version). Folded, each entry
  is its icon (a link or button without one gets the label's first letter; a text without one is
  left out). `tone: 'danger'` marks the entry that must be seen. The group grows upwards from the
  lower edge, so an entry that comes and goes belongs first: the others keep their place.
- **`foot`** is a snippet below the group for what data cannot say - a control of the app's own.
  It is told `{folded}`.
- The page beside it is the app's: a row as tall as the window (`display: flex; height: 100%`),
  the panel, then the page with `flex: 1 1 auto; min-width: 0; overflow: auto`.

### A panel beside the page: `SidePanel`

`SidePanel` is a column at the side of the page that stays open while the user works in the page -
an assistant, the details of a selection, a help text. Below 48rem it covers the window.

```svelte
<script lang="ts">
  import {SidePanel} from 'occulite-ui';

  let open = $state(false);
  let width = $state(Number(localStorage.getItem('panel-width')) || 380);
</script>

<div style="display: flex; height: 100%">
  <main style="flex: 1 1 auto; min-width: 0; overflow: auto">…</main>
  <SidePanel
    title={t('Assistant')}
    bind:open
    bind:width
    onresize={(w) => localStorage.setItem('panel-width', String(w))}
  >
    {#snippet actions()}<button class="hmm-button">{t('New')}</button>{/snippet}
    …the content, which scrolls…
    {#snippet footer()}<textarea>…</textarea>{/snippet}
  </SidePanel>
</div>
```

- **Beside the page** it is `width` pixels wide (`minWidth` 280 and `maxWidth` 720 by default) with
  a hairline on the page's side; `side="left"` puts it before the page. The page needs
  `min-width: 0` to give it room. A closed panel takes no room and unmounts its content.
- **`resizable`** (the default) makes the edge towards the page a handle (`role="separator"`): drag
  it, or focus it and press the arrow keys (Shift for bigger steps, Home and End for the limits).
  `bind:width` follows the drag; `onresize` is called once at its end, for the app to store it.
- **Below 48rem** (768 px) it covers the window as a modal dialog: the focus goes into it, Tab
  stays inside, and the focus goes back to where it was when it closes. `narrow={false}` keeps it
  beside the page. Beside the page the focus stays where the user put it.
- **Escape** inside it, or the close button (`closable`, its name `closeLabel`), closes it:
  `open` turns false and `onclose` is called.
- **The head** is as tall as a bar and holds the `title` (cut with a tooltip when it is long), the
  `actions` snippet and the close button; the **`footer`** stays below the scrolling body. Neither
  changes its height with the content, so the page does not move while the panel works.
- The kit's strings "Close panel" and "Resize panel" name the controls; `label` replaces the
  title as the accessible name.

### Reading QR codes: `QrScanner`

`QrScanner` reads QR codes - a sticker, a code on a screen - and hands their text to the app. What
the text is (a device key, a Wi-Fi network) is the app's to decide.

```svelte
<script lang="ts">
  import {QrScanner} from 'occulite-ui';

  function scanned(text: string): boolean {
    if (!text.startsWith('EXAMPLE:')) return false; // not ours: the viewfinder stays open
    add(text);
    return true;
  }
</script>

<QrScanner onresult={scanned} />
<QrScanner continuous onresult={scanned} photoLabel={t('Photo of a sticker')} />
```

- **A photo** always works, over plain HTTP too: the photo button opens the file picker, which on a
  phone offers the camera app; the picture is read in the browser. `capture="environment"` opens the
  phone's camera directly (but then the gallery is out of reach).
- **A live viewfinder** where the page is a secure context (HTTPS or localhost), which the camera
  needs; elsewhere a line says that a photo works. A single-shot viewfinder closes when the app
  takes a code (`onresult` answers anything but `false`); with **`continuous`** it stays open for
  one code after another, and the same code is not reported twice within four seconds.
- The browser's `BarcodeDetector` reads where it exists; elsewhere jsQR (a dependency of the kit),
  loaded on the first read - a page that never scans does not load it (about 54 KB gzipped).
- The camera button keeps its width whether it opens or closes the camera; a note below the buttons
  says when a photo held no code or the camera could not be opened. `photoLabel`, `cameraLabel` and
  `stopLabel` replace the kit's "Photo of the code", "Camera" and "Close the camera"; `disabled`
  disables the buttons; `testId` names the parts (`<testId>-photo`, `-camera`, `-video`, `-note`).
- `occulite-ui/qr` has the reading alone: `decodeQrFile(blob)` for a photo, `decodeQrSource(source,
w, h)` for a canvas or a video frame, `qrCameraAvailable()`.

### Tables: `DataTable`

One table for every app: a header band (actions at the left, a search and a count at the right),
the column labels, a row of filter fields, and rows of `--hmm-row-height` (30 px) in a body that
scrolls under a head that stays. The rows are virtualised, so the table needs a height: it fills
its parent (give that a height, or make it a flex item that has one), or takes `height` in pixels.
A column has its width (`width` as a weight, `fixed: true` for pixels, `minWidth`), so nothing
moves when the table is sorted or filtered; a text that does not fit is cut and whole in its
tooltip. When the columns need more than the table has - a phone - the body scrolls sideways
inside the table and the head follows; the page never does.

```svelte
<script lang="ts">
  import {DataTable} from 'occulite-ui';
  import type {DataTableColumn, SortState} from 'occulite-ui/table';

  const columns: DataTableColumn<Variable>[] = [
    {key: 'name', label: t('Name'), width: 260, minWidth: 150},
    {
      key: 'type',
      label: t('Type'),
      width: 116,
      fixed: true,
      value: (row) => t('type.' + row.type), // what the cell shows and the search reads
      filterValue: (row) => row.type, // what the column's own filter compares
      filterOptions: TYPES.map((id) => ({value: id, label: t('type.' + id)})),
    },
    {
      key: 'time',
      label: t('Last written'),
      width: 150,
      fixed: true,
      value: (row) => formatDate(row.time),
      sortValue: (row) => Date.parse(row.time), // what the column sorts by
      emptyLast: true,
    },
  ];
  let sort = $state<SortState | undefined>();
  let filter = $state('');
  let columnFilters = $state<Record<string, string>>({});
</script>

<DataTable
  {rows}
  {columns}
  getId={(row) => row.id}
  bind:sort
  bind:filter
  bind:columnFilters
  searchBox
  countText={t('{n} variables', {n: rows.length})}
/>
```

- **Sorting.** A click on a column label sorts ascending, the next one descending, the third
  shows the rows as they came. Numbers sort as numbers, text with German collation (`locale`,
  `'de'` by default: umlauts with their base letters, digits as numbers - the same order for
  English text, and the same on every machine), empty cells last (`emptyLast` keeps them last in
  both directions). The sort is stable: rows that compare equal keep the order they came in. A
  column that shows one thing and sorts by another names it as `sortValue`.
- **Filtering.** `searchBox` draws a search field in the band: every word of it has to be
  somewhere in the row's filterable columns. The filter row (`columnFilterRow`, on by default)
  has a field per column - "contains" - or, for a column with `filterOptions`, a list of choices
  that matches exactly; `filterValue` is what the column's own filter compares where that is not
  the text of the cell (an id behind a translated label). When the filters hide every row the
  table says so and offers to clear them.
- **State from outside.** `sort`, `filter` and `columnFilters` are bindable props, and
  `onsortchange` / `onfilterchange` report what the user changed. An app that keeps the three in
  its address sets them from it and writes them back, and a reload, a link and the back button
  show the same rows in the same order.
- **Cells.** Without a `cell` snippet a cell is the column's text; with one the app draws it - a
  pill, a field, buttons - and `value` stays what is sorted, searched and filtered. `rowTestId`
  and `rowClass` put a test id and the app's own classes on a row.
- **Narrow tables.** A column with a `priority` gives way when the columns' minimum widths do not
  fit: the highest number first, a column without one never - instead of the body scrolling
  sideways. Its text still counts for the search. With a `card` snippet the rows are cards below
  `cardBelow` (640 px, 40rem, measured on the table): the snippet draws the row in
  `cardHeight` (56 px), typically two lines; the labels, the filter row and sub-rows go, the
  band stays. `filterToggle` puts the filter row behind a "Column filters" button in the band
  (`bind:filtersOpen`), marked while a filter is set and the row is closed.
- **The row as a target.** `onrowclick` makes a plain click anywhere on a row - outside the
  controls in it - open it, with a pointer cursor; Enter does the same on a table without
  `onactivate`.
- **More.** Sub-rows with columns of their own, selection (click, ctrl, shift), a context menu,
  renaming, a copy button per column, resizable columns kept by `setDataTableEnvironment`, column
  groups: see the props of `DataTable.svelte` and `occulite-ui/table`.

### Inside openccu-lite's shell

The system frames an addon page as a same-origin iframe, puts `theme=` and `lang=` on the frame
URL and posts `{type: 'openccu-lite:theme', theme, lang}` to it on every change. With
`follow: 'shell'` (the default) `initTheme` and `initI18n` follow that, and `theme.followsShell`
tells a page to hide its own theme switch. A page opened on its own (a tab, a classic CCU, a
desktop app) keeps its own choice; `follow: 'none'` ignores the shell altogether. The kit reads the
shell's `ol-lang` cookie but never writes it.

### No browser dialogs

Never `window.confirm`, `prompt` or `alert`: they block the page, cannot be styled or translated
and are suppressed in some frames. Ask through a dialog, tell through a notice. The kit's own
eslint config bans the three; the same two rules in an app's config:

```js
// eslint.config.js, in a config object's `rules`
'no-restricted-globals': ['error', 'confirm', 'prompt', 'alert'],
'no-restricted-properties': [
    'error',
    {object: 'window', property: 'confirm'},
    {object: 'window', property: 'prompt'},
    {object: 'window', property: 'alert'},
],
```

## Support

- Svelte `^5.40` (CI tests the floor and the current version), Node 22 and 24 for the tooling.
- Evergreen browsers (Chromium, Firefox, Safari of the last two years).

## Development

```sh
npm ci
npx playwright install --with-deps chromium   # once: the component tests run in a real chromium
npm run lint && npm run typecheck && npm test
npm run build && npm run publint && npm run pack:check && npm run size
```

`npm run test:jsdom` runs the same tests without a browser, as a fallback; CI reports on the
browser run. `npm run size` builds three typical import sets with Vite and fails when one is more
than 10 % over `size-budget.json` (`node scripts/size-report.mjs --update` rewrites the budget).

## Releasing

The first publish is done by hand, because npm's trusted publishing can only be configured for a
package that exists:

1. On a clean checkout of `main` with green CI: `npm ci && npm test && npm run build && npm run pack:check`.
2. `npm login` (an account with publish rights; two-factor authentication on), then
   `npm publish --access public`. The `prepack` script builds `dist/` again; the tarball is the one
   `npm run pack:check` listed.
3. Tag the commit: `git tag -a v0.1.0 -m v0.1.0 && git push origin v0.1.0`, and create the GitHub
   release with the title `v0.1.0` and the CHANGELOG section as its notes.
4. On npmjs.com, package settings → _Trusted publishing_: add GitHub Actions with the owner
   `openccu-lite`, the repository `occulite-ui` and the workflow `release.yml`. Then, under
   _Publishing access_, require two-factor authentication and disallow tokens.
5. In the GitHub repository, set the Actions variable `NPM_TRUSTED_PUBLISHING` to `true`.

From then on a release is: bump `version` in `package.json`, move the CHANGELOG's section from
"unreleased" to the date, commit, push a `v<version>` tag. `release.yml` tests, checks that the tag
matches the version, publishes with provenance (`next` for a prerelease, `latest` otherwise) and
creates the GitHub release, titled with the tag.

## License

MIT, see [LICENSE](LICENSE). The code was written for homematic-manager and the openccu-lite
web interface by the same author and is relicensed MIT here. The vendored GitHub mark is listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

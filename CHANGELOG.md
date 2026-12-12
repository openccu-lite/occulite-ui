# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/) - in 0.x a minor version may break, and this file says
what and how to migrate; a patch never breaks.

## [Unreleased]

## [0.7.0] - 2026-12-12

### Added

- `LineArtImage`: a product picture that is a line drawing on white, cut out in both themes - dark
  lines in light, light lines in dark, whether the file's ground is transparent or opaque white -
  in a square box that stays when there is no picture (a fallback snippet, or two letters of its
  label). The tokens `--hmm-lineart-filter` and `--hmm-lineart-blend` carry the treatment.
- `NavItem.separated`: a place that begins a group of places; the `Sidebar` draws a line above it.

### Fixed

- `DataTable`: the column labels of a table shown as cards stayed visible (`hidden` lost against
  the head's own `display`).

## [0.6.0] - 2026-12-11

### Added

- Under a coarse pointer (a finger) the controls grow to what a thumb hits, and a mouse sees no
  change: the tokens `--hmm-control-height` (24 px, 36 px under a finger), `--hmm-check-size`
  (13 px, 20 px) and `--hmm-target-size` (24 px, 40 px); `.hmm-button`, `.hmm-input`,
  `.hmm-select`, check boxes and radio buttons, the toolbar buttons, the header's controls, the
  table's labels and filter fields, the sidebar's and the menus' entries follow them.
- `DataTable`: rows at least `touchRowHeight` (40 px) tall under a finger (`false` keeps
  `rowHeight`); a column's `priority`, so a narrow table leaves out its least important columns
  instead of scrolling sideways (`droppedColumns` in `occulite-ui/table`); `card`, `cardBelow` and
  `cardHeight`, the rows as cards below 40rem; `filterToggle` and `bind:filtersOpen`, the filter
  row behind a "Column filters" button; `onrowclick`, the whole row as a target.
- `HelpLink`: the "?" after a heading, one size in any text, with a 24 px hit area.
- `InlineNotice`: a notice in the page - `info`, `attention` or `error` - with an optional action
  and close button.
- `Badge`: a `status` (by `tone`), a `tag` or a `count`, with a fixed `width` that keeps its box.
- `TimeStamp`, `formatShortStamp` and `formatFullStamp`: a time as short as the day allows (today
  the time alone, yesterday and tomorrow by name), the full stamp in the tooltip.
- `.hmm-button-primary` and `.hmm-button-danger`.
- Icons: `iconTrigger`, `iconCheckOnly`, `iconDrag`, `iconUp`, `iconDown`, `iconRemove`,
  `iconMore`, `iconBack`, `iconHelp`, `iconInfo`, `iconAttention`, `iconError`, `iconFilter`.
- Tokens for tinted grounds and their ink (`--hmm-info-bg`/`-ink`, `--hmm-ok-…`, `--hmm-warn-…`,
  `--hmm-error-…`), tags (`--hmm-tag-bg`/`-fg`), the danger button (`--hmm-danger-bg`/`-fg`) and
  disabled controls (`--hmm-disabled-bg`/`-fg`), in both themes.
- `Header`: a fade at the edge where its tabs are cut.
- `NavItem.badgeTone`: a folded `Sidebar` paints the count on an icon in the danger or the
  warning colour.
- `TOUCH_ROW_HEIGHT`, `CARD_ROW_HEIGHT` and `CARD_BREAKPOINT` in `occulite-ui/table`.
- The kit's strings "Help", "Note", "Attention" and "Column filters".

### Changed

- Disabled controls are drawn in their own colours at 3 : 1 or better in both themes instead of
  at 40-45 % opacity, which took their text below 2 : 1: `.hmm-button`, `ToolbarButton`,
  `PrimaryToolbarButton`, menu entries. A disabled `.hmm-button` leaves the hit test to its
  parent (`pointer-events: none`), so a `Tooltip` around it can say why.
- The header's danger entry and the sidebar's danger count use the danger tokens: the same
  colours as before.

## [0.5.0] - 2026-12-11

### Added

- `QrScanner`: reads QR codes from a photo (over plain HTTP too) or a live camera viewfinder (in a
  secure context) and hands their text to the app; single-shot or `continuous`, the app may refuse
  a code to keep the viewfinder open. The browser's `BarcodeDetector` where it exists, jsQR
  otherwise, loaded on the first read. Its strings in German and English.
- `occulite-ui/qr`: `decodeQrFile`, `decodeQrSource` and `qrCameraAvailable`, the reading without
  the component.
- A dependency: `jsqr` (Apache-2.0), loaded only when a code is read.

## [0.4.0] - 2026-12-11

### Added

- `SidePanel`: a panel beside the page that stays open while the user works in the page - an
  assistant, details, help. Fixed or resizable width (a drag handle with keyboard support,
  `bind:width`, `onresize`), left or right, a head with the title, the app's actions and a close
  button, a scrolling body and a fixed footer; Escape closes it. Below 768 px it covers the window
  as a modal dialog with the focus kept inside; `narrow={false}` keeps it beside the page.
- The kit's strings "Close panel" and "Resize panel".

## [0.3.1] - 2026-12-01

### Fixed

- `Dialog`: a dialog reopened before the browser's `close` event of the previous close arrived
  stayed open; the late event closed it again.

## [0.3.0] - 2026-11-29

### Added

- `Sidebar`: an app's navigation as a panel at the side of the page instead of the bar on top -
  for a page that is framed under another bar. It takes the header's navigation props (`items`,
  `active`, `onnavigate`), folds to a rail of icons (`bind:folded`) in which every entry keeps its
  place, and below 768 px takes the rail's room only and opens over the page as a drawer.
- `NavAction` and `actionItems`: the group that goes with a navigation - a count that leads
  somewhere, the version, a help link - as data, so that a folded sidebar has a folded form of
  it. `Sidebar` draws it at its foot, `Header` at its right end before the `actions` snippet.
  `navActionKind` says what an entry is drawn as, `navMark` is the mark of an entry without an
  icon.
- `Tooltip` and `TooltipBubble`: `side="beside"` puts the bubble at the anchor's right instead of
  below it (`placeTooltip` takes the side; a `TooltipAnchor` may carry its `right` edge) - for
  entries that stand one under the other, as a folded sidebar's do.
- `iconMenu` in `occulite-ui/icons`.
- The kit's strings "Navigation", "Collapse navigation" and "Expand navigation".

### Changed

- `NavItem.icon` is `string | IconData` (it was `string`): a navigation that draws icons takes
  the kit's icon data or an app's own. The header's tabs still show the label alone. Nothing to
  migrate for an app that passed a string or nothing.

### Fixed

- `DataTable`: a header band of several lines (a narrow table) kept the height of fewer when the
  table was shorter than its rows and every row was drawn (`overscan`), and its last line - the
  search, the count - lay under the column labels. The band is never squeezed by the rows now.

## [0.2.0] - 2026-11-28

### Added

- `Header`: the bar on top of an app as homematic-manager has it - the name, the places as tabs
  as tall as the bar, a group of the page's own items at the right; 36 px on the header ground
  with a hairline, two such lines below 1024 px with the tabs scrolling in theirs. Its navigation
  is data (`NavItem`, `active`, `onnavigate`, with the helpers `activeNavId`, `navItem`,
  `neighbourNavItem`), so another navigation component can take the same props.
- `DataTable`, its state from outside: `columnFilters` is a bindable prop like `sort` and
  `filter`, and `onsortchange` / `onfilterchange` report what the user changed - an app can keep
  a table's sorting and filters in its address.
- `DataTable`: `searchBox` draws a search over all columns in the header band (`searchLabel`);
  "clear filter" empties it with the column fields.
- `DataTable` columns: `sortValue` (what a column sorts by where that is not what it shows),
  `filterOptions` (a list of choices in the filter row, matched exactly; `allLabel` names its
  first entry) and `filterValue` (what the column's own filter compares).
- `DataTable`: `locale` names the collation text is sorted with; `rowTestId` and `rowClass` put a
  test id and an app's classes on a row.
- `occulite-ui/table`: `tableCollator`, `DEFAULT_COLLATION`, `sortValue`, `filterText`,
  `matchesColumnFilter`, `searchWords`.
- `DataTable`: a column's `emptyLast: true` keeps its empty cells last when it is sorted
  descending too; by default the direction reverses the whole order, empty cells included.

### Changed

- `DataTable` sorts text with German collation (`'de'`) unless `locale` names another, instead of
  the browser's own locale: one order on every machine. For German and English text the order is
  the same as before.
- `DataTable`'s search over all columns (`filter`) matches a row when **every word** of the
  needle is somewhere in its filterable columns, instead of the whole needle in one of them. A
  needle of one word finds what it found before; one with a blank in it may find more rows.
- `DataTable`: an emptied column filter leaves no entry in `columnFilters` (it was an empty
  string); the header band is at least 33 px tall whatever stands in it and wraps in a narrow
  table.

## [0.1.0] - 2026-10-27

The first release: the generic UI of homematic-manager, extracted into a package of its own.

### Added

- Design tokens (`occulite-ui/tokens.css`) with a light theme and a blue-grey dark theme, defined
  for `prefers-color-scheme` and for an explicit `data-theme`; the global base rules
  (`occulite-ui/base.css`); both together as `occulite-ui/app.css`. The row height of every table
  is the token `--hmm-row-height` (30 px).
- Components: `DataTable` (virtualised, column filters, sorting, resizable and fitting columns,
  sub-rows, rename, copy button, context menu), `Dialog` (movable, resizable), `MultiSelect` (also
  single selection), `ContextMenu`, `Tabs`, `Toolbar`, `ToolbarButton`, `PrimaryToolbarButton`,
  `Tooltip`, `TooltipBubble`, `Loader`, `Notices`, `ThemeSwitch`, `LanguageSwitch`, `GithubLink`,
  `Icon`.
- `occulite-ui/i18n`: a translator with plurals and placeholders, the kit's own German and English
  strings, `addMessages()` for an app's catalogue, `initI18n()` (stored choice, the shell's
  language, the `ol-lang` cookie, the browser) and `setLanguage()`. Every text of a component is a
  prop and falls back to the catalogue reactively.
- `occulite-ui/theme`: `initTheme()` with `system`/`light`/`dark` stored under the app's own key,
  following openccu-lite's shell (`follow: 'shell'`) or not (`follow: 'none'`); `setTheme`,
  `cycleTheme`, `isDark`, `resolvedTheme`.
- `occulite-ui/embedding`: `ShellEmbedding`, the frame side of openccu-lite's embedding contract,
  and its constants.
- `occulite-ui/notices` (`NoticesStore`), `occulite-ui/table` (the table model, column widths,
  `LocalColumnWidths`), `occulite-ui/icons`, `occulite-ui/format`, `occulite-ui/clipboard`.
- An eslint rule set that bans `window.confirm`, `prompt` and `alert`.

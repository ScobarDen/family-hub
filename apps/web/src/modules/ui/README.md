# ui

The shared components: shadcn on Base UI, plus the app's own pieces every module builds its screens from. The drawer and dialog parts stay internal; modules reach them only through `Sheet`.

## Shape tokens

A View names the role; `global/styles.css` holds the value on `:root`, with the differences in `[data-platform="android"]` and `.dark`, and maps it to a utility in `@theme inline`. An Appearance overrides the `:root` variable in its own block, `[data-appearance="neo-brutalism"]`, which goes after the Android and dark ones, as they weigh the same.

| Utility                                                                                      | For                                                                                                               |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `rounded-card`, `rounded-hero`, `rounded-sheet`                                              | a section, tile or bar of text; the Pet's large card; a sheet or dialog                                           |
| `rounded-control`, `rounded-pill`                                                            | a button or field; a chip, switch, progress bar, day or round button                                              |
| `rounded-photo`, `rounded-detail`                                                            | a cover or attachment; a small thumb, a skeleton line, a bubble's tail                                            |
| `rounded-badge`, `rounded-bar`, `rounded-nav-item`, `rounded-nav-action`                     | a coloured icon; the tab bar; the sidebar's items and its «Добавить»                                              |
| `border-frame`                                                                               | the outline of a surface that has none in the Telegram look (0px)                                                 |
| `border-control`, `border-t-divider`, `border-bar`                                           | a button or field; a line between rows; the tab bar                                                               |
| `border-edge`                                                                                | the colour of a filled control's border, transparent in the Telegram look                                         |
| `shadow-card`, `-control`, `-chip`, `-tile`, `-action`, `-bar`, `-toast`, `-dialog`, `-knob` | the element of that name; `tile` is quick add's, `action` the «Добавить» buttons                                  |
| `glass`                                                                                      | the background and blur of the tab bar and the sidebar                                                            |
| `photo-edge`                                                                                 | the hairline inside a photo                                                                                       |
| `text-photo-note`                                                                            | why a photo did not upload, inside its own tile                                                                   |
| `font-display` with `text-title`, `text-value` or `text-figure`                              | screen titles and figures; the size token carries the weight, `tracking-display` the spacing                      |
| `press`                                                                                      | the pressed state: `--press-scale`, `--press-shift` and, when set, `--press-shadow` in place of the element's own |

- `font-sheet-title` is the weight of a sheet's or dialog's title beside its `text-headline` size.
- `border-t-row` and `border-t-row-inset` are the two lines between a section's rows, across the card and starting after the icon; an Appearance shows one of them.
- `link` is an action written as text («Вся лента»), `alert-figure` a number that needs attention (Overdue on a tile).
- `check-round` and `check-square` are the two outlines of the `CheckButton`, of which an Appearance shows one; `check-fill` and `check-tick` paint the ticked one.
- `title-done` is the title of a completed Task or Subtask (`SectionItem`'s `isDone`), struck through where an Appearance says so. `CheckIcon` is the checkbox as a plain row icon, for a row that is itself the toggle.
- The calendar's day: `size-day`, `shadow-day-today`, `bg-day-selected` with `text-day-selected-foreground`, `shadow-day-today-selected` for both at once, `size-day-dot` and `bg-day-dot` under a day with Tasks.
- Spacing that differs: `gap-(--switch-gap)` between the chips of one switch, `gap-(--row-actions-gap)` between a row's icon buttons, `max-w-(--marks-width)` with `--marks-wrap` for a Task's marks, which take a second line past that width.
- `press-effect` is `press` without its transition, for an element that lists its own. `press-flat` marks what has no shadow to sink into (a row, a tab, a ghost button), so `--press-shift` skips it. `[--press-scale:none]` marks what does not shrink.
- `--nav-active-weight` is the weight of the sidebar's open item, `--nav-focus-room` the space its scrolling list leaves for a focus ring drawn outside an item.
- `--fact-gap` spaces the figures of a Pet's summary, `--progress-height` is a Goal's bar, `--chart-line-width` and `--chart-label-drop` (the dates' distance from the axis) belong to a chart.
- A person's or a Pet's small avatar stays `rounded-full`. The photo viewer keeps its own black look: `data-appearance="telegram"` on it puts Telegram's values back, so a new token needs no reset there. Any `data-appearance` inside the page starts from Telegram's values and adds its own, whatever the page wears; the previews of «Оформление» stand on that.
- A new token name goes into `cn` in `ui.lib.ts` too, or an override in `className` stops winning.

## Colour tokens

Beyond shadcn's: `bg-page` (behind the cards; `bg-background` is a sheet), `bg-field`, `bg-chip`, `bg-switch`, `bg-checked`, `text-check`, `bg-danger` (the destructive button), `text-badge-foreground` (the icon on a `bg-badge-*`), `text-person-foreground`, `bg-photo-control` (a button over a photo), `--chart-line`, `--chart-grid`, `--chart-label`, `--skeleton`. `bg-photo-scrim` lies under text on a photo; a remove button on a photo sets `[--secondary:var(--photo-action)]`, `[--secondary-foreground:var(--photo-action-foreground)]` and `[--ring:var(--photo-ring)]`, which hold on any picture. `bg-foreground` with focusable things on it sets `[--ring:var(--ring-inverse)]`.

A section's colour comes by name. `data-section` (a `NavigationTab`) on an element sets the tokens under it, and the nearest one wins:

| Utility                                                                                   | For                                        |
| ----------------------------------------------------------------------------------------- | ------------------------------------------ |
| `bg-header`, `text-header-foreground`, `text-header-muted`                                | the screen's header                        |
| `bg-section-fill`, `text-section-foreground`, `text-section-muted`, `bg-section-pressed`  | a tile that stands for a section           |
| `bg-section-badge`, `text-section-icon`                                                   | a section's icon: `SectionBadge` in a row  |
| `bg-nav-active`, `bg-tab-active`, `text-nav-active-foreground`, `text-nav-active-icon`, … | the open item of the sidebar or of the bar |

The shell sets it once for the whole screen, from `navigation.section()`, so `ScreenTitle` and a module's inner screens need nothing.

The bar above the app takes a hex value, not a variable, so `neoBrutalismColors` in `modules/sections/sections.config.ts` repeats Neo-brutalism's `--primary` (Today), `--section-*`, `--card` («Разделы», the Profile) and `--background` (a screen with no section). The head script of `apps/web/index.html` repeats `--background` once more, for the first paint outside Telegram. `apps/web/test/repeated-values.test.ts` fails when one of them parts from `styles.css`.

## Sheets and forms

- `Sheet` / `SheetContent` / `SheetTitle` — the one way to show a sheet. On a wide window (1024px and up) a Base UI dialog centred over an overlay, which holds focus inside while open and returns it to the opener on close. Below that a Base UI drawer: a bottom sheet with a swipe handle below the Telegram header and above the bottom safe area, sliding only under `prefers-reduced-motion: no-preference` and fading otherwise, keeping the focused field above the on-screen keyboard through Base UI's `VirtualKeyboardProvider`. A swipe down, the overlay and Escape all reach the model's `onClose`, which for a form is its module's `back`: one with unsaved input asks «Отменить изменения?» first, as «Отмена» and Telegram Back do.
- `WideWindow` — the React context `App` fills from the shell's `isWide` atom: the only place a `Sheet` learns the width, so no ViewModel changes with it.
- `FormDrawer` — a title, the content and `onClose`. Every create and edit form and every deletion confirmation is one, and the quick-add sheet is a `Sheet` too; each opens over the screen it came from, which the module keeps rendered under it.
- `FormShell` — the shared form shell; it holds Telegram's closing confirmation while the form has unsaved changes (`confirmClosingWhileDirty` from `form`).
- `Button`'s `isPending` — on every form submit: a spinner over the transparent label, which stays the accessible name; the button is blocked but still focusable and `aria-busy`.
- `PickerField` / `PickerInput` — every date and time field: the native picker under an icon and Russian text, «×» on optional ones.

- `RadioGroup` with `RadioCard` — a choice between looks: each option is one radio of a preview, a label and a mark, with arrow keys from Base UI. A short text choice stays a `ChipGroup`.

## Feedback and loading

- `FailureBar` — where every module reports a change the server did not take, with only its text in the live region.
- `LiveRegion` — every polite announcement, mounted empty before its text and never `display: contents`, which older WebKit drops from the accessibility tree.
- `LoadState` — a load failure with «Повторить».
- `Skeleton` — the shimmer, and the shapes each module builds its screen skeleton from: a section of rows, Today tiles, a photo grid, the `SectionLayout` head.
- `Revealed` — a hidden «Загружаем…» for screen readers while the skeleton shows. Content that replaces a skeleton at launch fades in (Today staggers its blocks); after the first slide it shows at once.

## Screens

- `slideScreens` — the transition the navigation runs for a push, a tab switch and Back (not for Back that only closes a drawer, which slides down over a screen that stays), and for a module opening a record from its own list: the new screen renders at once and slides in from the right, from the left on Back, and the old one is gone at once. A switch between sidebar items on a wide window comes as `fade` and plays as a short fade (150ms), while a record opened inside the item and Back still slide. `prefers-reduced-motion` skips both.
- `SectionLayout` — the summary, one primary button and tabs that Pets, Goals, Recipes and Albums share.
- `CheckButton` — the one checkbox that completes a Task Occurrence or a Subtask wherever it is listed.
- `FallbackImage` — every signed photo; it keeps its box with a placeholder when an expired link fails.
- `ModalDialog` — the full-screen photo viewer as a native `<dialog>` opened with `showModal()` from the model's open state, so the page behind is inert, Escape reaches the model's close and focus returns to the opener.

Out of scope: the viewer's behaviour (`photo-viewer`), a form's model (`form`), the failure text (`changes`).

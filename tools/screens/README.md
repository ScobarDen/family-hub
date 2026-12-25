# Screenshot harness for `apps/web`

Shows what the app looks like without a phone or a Worker, and whether a change moved a pixel. Node and the installed Chrome (`CHROME` overrides its path), nothing to download. It builds a worktree's app into `.cache/` (keyed by the content of `apps/web` and `packages`, ~10 s, reused after that), serves it with a fake API and drives headless Chrome. No repo file changes. A build, not `vp dev`: one page loads in ~0.1 s and it is the CSS that ships.

    H=tools/screens/harness.mjs
    node $H list                                   # screen ids, their scenario and limits
    node $H shots <worktree> <out> [filters]       # one PNG per screen and variant
    node $H diff <before> <after> [<images>]       # decoded pixels; exit 1 on any difference; red marks go to <images>
    node $H sheet <dir> <out.png> [--screens …] [--columns 7] [--column 220]   # many shots on one picture
    node $H contrast <worktree> [filters] [--all]  # what is under 4.5:1 (text) or 3:1 (large text, icons, edges)
    node $H state <worktree> <out> --target 'Сохранить;Отмена' [--state rest,hover,focus,pressed] [filters]
    node $H state <worktree> <out> --selector 'main section button' --nth 2

## Filters (comma-separated lists; defaults in brackets)

- `--screens 'today,task-*'` [all]
- `--platform ios,android,installed,installed-android` [ios]. The first two are Telegram; the others have no Telegram and follow `prefers-color-scheme`
- `--scheme light,dark` [light] · `--width 390,320,1440` [390]; from 1024 the sidebar and dialogs show
- `--appearance none,neo-brutalism` [none]: `data-appearance` on `<html>` before the first paint
- `--theme default,custom` [default]: a Telegram theme in colours of nobody's, to spot leaks (Telegram platforms only)
- `--full`: ios, android, installed × light, dark × 390, 320, 1440. About 30 s per combination, so 9 min in all; use `--max-minutes 20` or, better, one platform at a time
- `--dpr 2` (1440 is always 1) · `--tabs 3` · `--rebuild` · `--dist <dir>` (skip the build) · `--tolerance 0` (diff) · `--reduced-motion` · `--max-minutes 10`

`<worktree>` is any checkout with its dependencies installed (`.` for this one); for a baseline add a worktree of `origin/main`. Before/after: shoot the same filters into two folders, then `diff`. Folders under `tools/screens/shots/` are ignored by git. Two runs of one commit are byte-identical. Folders hold `.harness-version`; `diff` warns when it is not the same in both, then shoot both again.

File names: `<screen>__<platform>-<scheme>-<width>-<appearance>[-custom].png`. A shot is as tall as the page or the open sheet needs; `*-fold` screens keep the real window, with content under the tab bar.

## Files

- `screens.mjs`: the screens · `config.mjs`: palettes, custom theme, user agents, `appearanceStorage`
- `lib/fixtures.mjs`: the data (now is 2026-10-14 10:24 Moscow) · `lib/api.mjs`: fake routes and scenario words
- `lib/preload.mjs`: fixed clock, no motion, Telegram stub, page helpers · `lib/driver.mjs`: opening a screen, `page.*` steps

## Add a screen

A line in `screens.mjs`: `{ id, path | start, scenario, steps }`. `path` is under `/family-hub/`, `start` is a deep link (`task_trip`, `goal_blue`, `album_kazan`, `recipe_syrniki`, `entry_e2`). Steps: `p.tap(name)`, `p.fill(label, text)`, `p.pickPhoto()`, `p.scroll(y)`, `p.see(text)`, `p.evaluate(js)`. Names match exactly, then by start, then by part, inside the open sheet first. A failed step prints what was on screen.

Scenario words: `empty`, `hang` (reads never answer: skeletons), `hang-writes`, `load-fails`, `write-fails`, `photo-fails`, `hang-session`, `session-fails`, `session-lost`, `stranger`, `request-pending`, `request-cooldown`, `invite-unavailable`, `hang-invite`, `not-member`, `not-owner`, `no-storage`, `notifications-off`, `many-pets`, `vet-visit`, `slots-goals`, `photos-expired` (every picture is 403), `photos-bright`, `photos-dark` (flat white or black pictures). Add one in `lib/api.mjs`. Answers are parsed with the worktree's `packages/contract`; a bad one prints `FAKE API …`.

## Appearance and the app's own storage

The app reads its Appearance from `localStorage` (`appearanceStorage` in `config.mjs`); an older worktree wears the attribute alone. A screen that switches it itself needs `changesAppearance: true`.

`Telegram.WebApp.setHeaderColor` and other calls are kept in the page: `p.evaluate("__calls")`.

## Known gaps

- The Telegram script is a stub: theme and inset variables, no events (`themeChanged` never fires), popups answer «yes» at once (`popup: "cancel"` for no) and are not drawn, as they are native.
- Not drawn: native date, time and time-zone pickers, the Telegram Login widget (no network), Push being on. Chrome only, no Safari; the font is Windows's Segoe UI.
- Install page: only the state its user agent gives (`installed` iOS steps, `installed-android` unsupported), not the install prompt.
- Animations and transitions are off, so motion is not checked.
- `contrast` looks under the centre of each item and does not read pictures or gradients (marked «over a picture»). Edges count a control's border or fill, whichever is stronger; an unlabelled chart and shadows are not measured.
- Hover styles also match at phone widths; the pointer is moved away after each tap, so shots do not show them, `state … pressed` does.

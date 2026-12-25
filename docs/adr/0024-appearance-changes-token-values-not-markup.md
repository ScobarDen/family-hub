# Appearance changes token values, not markup

Until now the app had one look: Telegram's `themeParams` mapped onto the shadcn variables. A Member can now choose an Appearance, and the second one, Neo-brutalism, brings its own colours, borders, hard shadows, square corners and typefaces. Two looks could easily grow into two apps, so Appearance is only a second set of values for the same tokens, kept where the choice was made.

## Decisions

- **One markup for every Appearance.** Colours, borders, shadows, corners and typefaces are tokens in `global/styles.css`, and `data-appearance` on `<html>` picks their values. Views never read the Appearance to choose what to render; texts, order and layout are shared. A View that needs a difference gets a new token.
- **Neo-brutalism sets the shadcn variables, not `--tg-theme-*`.** Telegram's script writes its variables inline on `<html>`, where they win over any stylesheet.
- **Light or dark stays a separate axis.** It still comes from Telegram, or from the system in the Installed App; each Appearance has both.
- **The choice stays on the device, in `localStorage`.** It is read synchronously before the first paint, so a launch never flashes the other look, and it holds no Family data, which is what ADR 0012 keeps out of `localStorage`. Telegram and the Installed App are chosen separately.
- **Telegram stays the default**, and nothing advertises the choice outside «Оформление» in the Profile.
- **The bar above the screen follows its header.** In Neo-brutalism a screen's header wears its section's colour, on the section's inner screens too, and the app passes that colour to Telegram's header and to the Installed App's system bar where the client allows it.
- **The wide window is dressed too.** The sidebar and the dialogs of [ADR 0023](0023-a-sidebar-replaces-the-tab-bar-on-a-wide-screen.md) take the same tokens as the tab bar and the sheets.
- **Typefaces are self-hosted**: Dela Gothic One and Golos Text, Latin and Cyrillic subsets, loaded only while Neo-brutalism is on.

## Considered Options

- **Keep the choice on the server**, like the tab-bar slots — it would follow the Member to every device, but needs the contract, the API and a migration, and still a local copy to avoid the flash at launch.
- **DeviceStorage**, like the screens' cache — answers asynchronously, after the first paint, and is missing in some clients.
- **Separate components per Appearance** — freer design, but every later change to a screen would be made and tested twice.
- **Google Fonts** — no files in the repo, but one more outside host the app would depend on at launch.

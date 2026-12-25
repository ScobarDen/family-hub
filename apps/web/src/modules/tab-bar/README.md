# tab-bar

The bottom tab bar and «Разделы». The bar is `Сегодня · slot · + · slot · Разделы`: only the two slots are the Member's choice (Дела and Питомцы until they change them), a floating pill on Android, glass on iOS and a framed bar with a hard shadow in Neo-brutalism, with the centre free for the quick-add «+» (`center`). Each tab is its icon over its title; the open one also gets a pill behind the icon and a bolder title, so it does not rely on colour. «Разделы» lists all six modules, the Feed included, the slotted ones in their own group with «Настроить», then «Семья и настройки». «Настроить» opens the slot setup.

## Injected

- `api` — `createTabBarApi(httpClient)`: saves the two slots for the session Member, so they follow them to every device.
- `saved` — the Member's `settings.tabBar` from the session.
- `activeTab`, `onOpen` — from the app's navigation, which owns the routes and each tab's stack; tapping the active tab again returns to its root.
- `onConfigure`, `onOpenSettings` — the app's navigation.

`tab-bar.model.ts` holds the slots: each change shows at once and is saved; a failed save puts back the last saved pair. `reatomTabBar` turns them into the five places of the bar, `reatomTabBarMenu` into the slot setup, where picking a module already in the other slot swaps the two, and `reatomSections` into «Разделы».

Out of scope: the screens the tabs open (their own modules), the quick-add «+» and its sheet (`quick-add`), each section's title and icon (`sections`).

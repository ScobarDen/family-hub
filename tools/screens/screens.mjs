// id, plus: path | start (deep link) | scenario (words read by lib/api.mjs) | steps(page) |
// on: "narrow" | "wide" | shell: "telegram" | "installed" | fold: keep the window height |
// popup: "cancel" | storage | signedOut | see: text to wait for first.
const buick = "pets/buick";
const tab = (name) => (p) => p.tap(name);
const chain =
  (...names) =>
  async (p) => {
    for (const name of names) await p.tap(name);
  };

export const screens = [
  { id: "today" },
  { id: "today-fold", fold: true },
  { id: "today-empty", scenario: "empty" },
  { id: "today-undo", steps: tab("Отметить выполненным: Вынести мусор") },
  { id: "today-undo-pet", steps: tab("Отметить выполненным: Дать Бьюику") },
  {
    id: "today-failure",
    scenario: "write-fails",
    steps: tab("Отметить выполненным: Вынести мусор"),
  },
  { id: "today-notifications-off", scenario: "notifications-off", shell: "telegram" },
  { id: "today-loading", scenario: "hang" },
  { id: "today-load-failure", scenario: "load-fails" },

  { id: "sections", path: "sections", on: "narrow" },
  { id: "tab-bar-setup", path: "sections/tab-bar", on: "narrow" },

  { id: "profile", path: "profile" },
  { id: "profile-not-owner", path: "profile", scenario: "not-owner notifications-off no-storage" },
  { id: "profile-family-delete", path: "profile", steps: tab("Удалить семью") },
  { id: "profile-invite-revoke", path: "profile", steps: tab("Отозвать") },
  { id: "profile-load-failure", path: "profile", scenario: "load-fails" },

  { id: "tasks", path: "tasks" },
  { id: "tasks-fold", path: "tasks", fold: true, steps: (p) => p.scroll(300) },
  { id: "tasks-completed", path: "tasks", steps: tab("Выполненные") },
  { id: "tasks-empty", path: "tasks", scenario: "empty" },
  { id: "tasks-loading", path: "tasks", scenario: "hang" },
  { id: "tasks-load-failure", path: "tasks", scenario: "load-fails" },
  {
    id: "tasks-failure",
    path: "tasks",
    scenario: "write-fails",
    steps: tab("Отметить выполненным: Вынести мусор"),
  },
  { id: "tasks-calendar", path: "tasks", steps: tab("Календарь") },
  { id: "tasks-calendar-selected", path: "tasks", steps: chain("Календарь", "17 октября") },
  { id: "tasks-calendar-selected-free", path: "tasks", steps: chain("Календарь", "22 октября") },
  {
    id: "tasks-undo",
    path: "tasks",
    scenario: "hang-writes",
    steps: tab("Отметить выполненным: Вынести мусор"),
  },
  {
    id: "tasks-undo-pet",
    path: "tasks",
    scenario: "hang-writes",
    steps: tab("Отметить выполненным: Дать Бьюику"),
  },
  {
    id: "tasks-many-assignees",
    path: "tasks",
    steps: (p) =>
      p.evaluate(
        "document.querySelectorAll('[role=img][aria-label*=\"Ася\"]').forEach((group) => { for (let i = 0; i < 5; i++) group.append(group.firstElementChild.cloneNode(true)); })",
      ),
  },
  {
    id: "task-details-completed",
    start: "task_trip",
    scenario: "hang-writes",
    steps: tab("Отметить выполненным"),
  },
  { id: "task-details", start: "task_trip" },
  { id: "task-details-recurring", start: "task_flea" },
  { id: "task-form-new", path: "tasks", steps: tab("Добавить дело") },
  {
    id: "task-form-edit",
    start: "task_flea",
    steps: async (p) => {
      await p.tap("Изменить");
      await p.tap("Ещё").catch(() => {});
    },
  },
  { id: "task-form-invalid", path: "tasks", steps: chain("Добавить дело", "Сохранить") },
  {
    id: "task-form-save-failure",
    path: "tasks",
    scenario: "write-fails",
    steps: async (p) => {
      await p.tap("Добавить дело");
      await p.fill("Название", "Купить пылесос");
      await p.tap("Сохранить");
    },
  },
  {
    id: "task-form-saving",
    path: "tasks",
    scenario: "hang-writes",
    steps: async (p) => {
      await p.tap("Добавить дело");
      await p.fill("Название", "Купить пылесос");
      await p.tap("Сохранить");
    },
  },
  { id: "subtask-form", start: "task_trip", steps: tab("Изменить шаг: Договориться") },

  { id: "feed", path: "feed" },
  { id: "feed-empty", path: "feed", scenario: "empty" },
  { id: "feed-loading", path: "feed", scenario: "hang" },
  { id: "feed-load-failure", path: "feed", scenario: "load-fails" },

  { id: "quick-add", steps: tab("Добавить") },

  { id: "pets", path: "pet", scenario: "many-pets" },
  { id: "pets-empty", path: "pet", scenario: "empty" },
  { id: "pets-loading", path: "pet", scenario: "hang" },
  { id: "pets-load-failure", path: "pet", scenario: "load-fails" },
  { id: "pet-card", path: buick },
  { id: "pet-card-visit", path: buick, scenario: "vet-visit" },
  { id: "pet-card-loading", path: buick, scenario: "hang" },
  { id: "pet-photo-viewer", path: buick, steps: chain("Альбом", "Открыть фото 1") },
  { id: "pet-journal-all", path: buick, steps: tab("Всё") },
  { id: "pet-expenses", path: buick, steps: tab("Траты") },
  { id: "pet-expenses-year", path: buick, steps: chain("Траты", "За год") },
  { id: "pet-album", path: buick, steps: tab("Альбом") },
  { id: "pet-memo", path: buick, steps: tab("Памятка") },
  { id: "pet-memo-form", path: buick, steps: chain("Памятка", "Изменить памятку") },
  { id: "pet-form-new", path: "pet", scenario: "empty", steps: tab("Добавить питомца") },
  { id: "pet-form-edit", path: buick, steps: tab("Изменить") },
  { id: "pet-delete", path: "pets/murka", scenario: "many-pets", steps: tab("Удалить навсегда") },
  { id: "pet-archived", path: "pets/murka", scenario: "many-pets" },
  { id: "care-form-new", path: buick, steps: tab("Добавить запись") },
  { id: "care-form-vet", path: buick, steps: chain("Добавить запись", "Визит к ветеринару") },
  { id: "care-form-edit-photos", start: "entry_e2" },
  {
    id: "care-form-photo-failed",
    path: buick,
    scenario: "photo-fails",
    steps: async (p) => {
      await p.tap("Добавить запись");
      await p.pickPhoto();
    },
  },

  { id: "goals", path: "goals" },
  { id: "goals-achieved", path: "goals", steps: tab("Достигнуты") },
  { id: "goals-closed", path: "goals", steps: tab("Закрытые") },
  { id: "goals-empty", path: "goals", scenario: "empty" },
  { id: "goals-loading", path: "goals", scenario: "hang" },
  { id: "goals-load-failure", path: "goals", scenario: "load-fails" },
  { id: "goal-details", start: "goal_blue" },
  { id: "goal-shares", start: "goal_blue", steps: tab("Участники") },
  {
    id: "goal-celebration",
    start: "goal_violet",
    steps: async (p) => {
      await p.tap("Внести взнос");
      await p.fill("Сумма, ₽", "7000");
      await p.tap("Сохранить");
    },
  },
  {
    id: "goal-failure",
    start: "goal_blue",
    scenario: "write-fails",
    steps: tab("Удалить", { nth: 0 }),
  },
  { id: "goal-form-new", path: "goals", steps: tab("Создать цель") },
  { id: "goal-withdraw-form", start: "goal_blue", steps: tab("Снять с цели") },
  { id: "goal-form-edit", start: "goal_blue", steps: tab("Изменить цель") },
  { id: "movement-form", start: "goal_blue", steps: tab("Внести взнос") },

  { id: "albums", path: "albums" },
  { id: "albums-empty", path: "albums", scenario: "empty" },
  { id: "albums-loading", path: "albums", scenario: "hang" },
  { id: "albums-load-failure", path: "albums", scenario: "load-fails" },
  { id: "albums-all-photos", path: "albums", steps: tab("Все фото") },
  { id: "album-details", start: "album_kazan" },
  { id: "album-no-storage", start: "album_kazan", scenario: "no-storage" },
  {
    id: "album-upload-failed",
    start: "album_kazan",
    scenario: "photo-fails",
    steps: (p) => p.pickPhoto({ count: 2 }),
  },
  { id: "album-form-new", path: "albums", steps: tab("Создать альбом") },
  { id: "album-form-edit", start: "album_kazan", steps: tab("Изменить альбом") },
  { id: "photo-viewer", start: "album_kazan", steps: tab("Открыть фото 2") },

  { id: "recipes", path: "recipes" },
  { id: "recipes-filtered", path: "recipes", steps: tab("Завтрак") },
  { id: "recipes-empty", path: "recipes", scenario: "empty" },
  { id: "recipes-loading", path: "recipes", scenario: "hang" },
  { id: "recipes-load-failure", path: "recipes", scenario: "load-fails" },
  { id: "recipes-tags", path: "recipes", steps: tab("Теги") },
  { id: "recipe-tags-edit", path: "recipes", steps: chain("Теги", "Изменить теги") },
  { id: "recipe-details", start: "recipe_syrniki" },
  { id: "recipe-ingredients-checked", start: "recipe_syrniki", steps: chain("Творог", "Мука") },
  { id: "recipe-method", start: "recipe_syrniki", steps: tab("Как готовить") },
  { id: "recipe-form-new", path: "recipes", steps: tab("Добавить рецепт") },
  { id: "recipe-form-edit-photos", start: "recipe_syrniki", steps: tab("Изменить рецепт") },

  { id: "albums-photos-expired", path: "albums", scenario: "photos-expired" },
  { id: "album-photos-expired", start: "album_kazan", scenario: "photos-expired" },
  { id: "recipe-photos-expired", start: "recipe_syrniki", scenario: "photos-expired" },
  {
    id: "recipe-form-photos-expired",
    start: "recipe_syrniki",
    scenario: "photos-expired",
    steps: tab("Изменить рецепт"),
  },
  {
    id: "recipe-form-photos-bright",
    start: "recipe_syrniki",
    scenario: "photos-bright",
    steps: tab("Изменить рецепт"),
  },
  {
    id: "recipe-form-photos-dark",
    start: "recipe_syrniki",
    scenario: "photos-dark",
    steps: tab("Изменить рецепт"),
  },
  {
    id: "recipe-form-photo-uploading",
    path: "recipes",
    scenario: "hang-writes",
    steps: async (p) => {
      await p.tap("Добавить рецепт");
      await p.pickPhoto();
    },
  },
  {
    id: "recipe-form-photo-failed",
    path: "recipes",
    scenario: "photo-fails",
    steps: async (p) => {
      await p.tap("Добавить рецепт");
      await p.pickPhoto({ count: 2 });
    },
  },
  { id: "feed-photos-bright", path: "feed", scenario: "photos-bright" },

  { id: "sign-in-loading", scenario: "hang-session" },
  { id: "sign-in-failed", scenario: "session-fails" },
  { id: "sign-in-telegram-login", shell: "installed", signedOut: true },
  { id: "not-member", shell: "installed", scenario: "not-member" },
  { id: "session-lost", scenario: "session-lost" },
  { id: "stranger", shell: "telegram", scenario: "stranger" },
  {
    id: "family-request-form",
    shell: "telegram",
    scenario: "stranger",
    steps: tab("Создать свою семью"),
  },
  {
    id: "family-request-invalid",
    shell: "telegram",
    scenario: "stranger",
    steps: chain("Создать свою семью", "Отправить заявку"),
  },
  {
    id: "family-request-sent",
    shell: "telegram",
    scenario: "stranger",
    steps: async (p) => {
      await p.tap("Создать свою семью");
      await p.fill("Название семьи", "Гущины");
      await p.tap("Отправить заявку");
    },
  },
  { id: "family-request-pending", shell: "telegram", scenario: "stranger request-pending" },
  {
    id: "family-request-cooldown",
    shell: "telegram",
    scenario: "stranger request-cooldown",
    steps: tab("Создать свою семью"),
  },
  { id: "invite", shell: "telegram", scenario: "stranger", start: "inv_AAAAAAAAAAAAAAAAAAAAAA" },
  {
    id: "invite-loading",
    shell: "telegram",
    scenario: "stranger hang-invite",
    start: "inv_AAAAAAAAAAAAAAAAAAAAAA",
  },
  {
    id: "invite-unavailable",
    shell: "telegram",
    scenario: "stranger invite-unavailable",
    start: "inv_AAAAAAAAAAAAAAAAAAAAAA",
  },

  { id: "install-page", shell: "installed", path: "install.html", signedOut: true },
];

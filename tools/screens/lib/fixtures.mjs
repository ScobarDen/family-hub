export const TODAY = "2026-10-14";
export const NOW = Date.parse(`${TODAY}T10:24:00+03:00`);
const at = (date, time = "12:00") => Date.parse(`${date}T${time}:00+03:00`);
const zone = "Europe/Moscow";

const urls = (id) => ({
  thumb: `/api/photo/${id}/thumb`,
  medium: `/api/photo/${id}/medium`,
  full: `/api/photo/${id}/full`,
});
const photo = (n, date = "2026-09-20", canDelete = true) => ({
  id: `ph${n}`,
  takenAt: at(date),
  urls: urls(`ph${n}`),
  canDelete,
});
const photos = (from, count, date) =>
  Array.from({ length: count }, (_, i) => photo(from + i, date));

const denis = { id: "denis", name: "Денис", profilePicture: null };
const asya = { id: "asya", name: "Ася", profilePicture: "/api/photo/asya/thumb" };
const buickPicture = "/api/photo/buick/thumb";
const petRef = { id: "buick", name: "Бьюик", picture: buickPicture };

const when = (date, time = null, extra = {}) => ({
  date,
  time,
  timeZone: time === null ? null : zone,
  endDate: null,
  endTime: null,
  ...extra,
});
const task = (id, title, fields = {}) => ({
  id,
  title,
  note: null,
  when: null,
  recurrence: null,
  skippedDates: [],
  assignees: [],
  recipients: "default",
  reminderOffsets: [],
  visibility: "shared",
  isOwn: true,
  pet: null,
  album: null,
  completions: [],
  subtasks: [],
  ...fields,
});

export const tasks = [
  task("overdue", "Оплатить квитанцию за квартиру", {
    when: when("2026-10-11"),
    assignees: [denis],
  }),
  task("flea", "Дать Бьюику таблетку от клещей", {
    when: when(TODAY, "19:00"),
    recurrence: { frequency: "monthly", until: null },
    reminderOffsets: ["at-start", "1h"],
    assignees: [denis, asya],
    pet: petRef,
    note: "Таблетка в верхнем ящике, дать вместе с едой.",
  }),
  task("trash", "Вынести мусор", { when: when(TODAY), assignees: [denis] }),
  task("passed", "Позвонить в управляющую компанию", { when: when("2026-10-12", "11:00") }),
  task("trip", "Поездка в Казань", {
    when: when("2026-10-24", "08:30", { endDate: "2026-10-27", endTime: "21:00" }),
    assignees: [denis, asya],
    recipients: "everyone",
    reminderOffsets: ["1d", "1w"],
    note: "Поезд с Казанского вокзала, вагон 7. Не забыть паспорта и поводок.",
    album: { id: "kazan", title: "Казань", photos: photos(1, 10), photoCount: 24 },
    subtasks: [
      {
        id: "s1",
        title: "Купить билеты",
        date: null,
        assignees: [denis],
        completed: { at: at("2026-10-02"), by: "Денис" },
      },
      {
        id: "s2",
        title: "Договориться с передержкой для Бьюика",
        date: "2026-10-13",
        assignees: [asya],
        completed: null,
      },
      {
        id: "s3",
        title: "Собрать чемоданы",
        date: "2026-10-23",
        assignees: [denis, asya],
        completed: null,
      },
    ],
  }),
  task("groom", "Груминг", {
    when: when("2026-10-17", "14:00"),
    pet: petRef,
    assignees: [asya],
    reminderOffsets: ["1d"],
  }),
  task("gift", "Выбрать подарок Асе", { when: when("2026-10-20"), visibility: "private" }),
  task("shelf", "Повесить полку в прихожей", {}),
  task(
    "passport",
    "Разобраться с загранпаспортами и записаться на подачу документов в ближайший МФЦ",
    { assignees: [asya] },
  ),
  task("done1", "Купить корм", {
    when: when("2026-10-12"),
    assignees: [asya],
    completions: [{ at: at("2026-10-12", "18:10"), by: "Ася", occurrence: "2026-10-12" }],
  }),
  task("done2", "Отдать велосипед в ремонт", {
    completions: [{ at: at("2026-10-09"), by: "Денис", occurrence: null }],
  }),
];

const upTask = (id, date, time = null, fields = {}) => {
  const source = tasks.find((each) => each.id === id);
  return {
    kind: "task",
    key: `task-${id}-${date}`,
    title: source.title,
    date,
    time,
    taskId: id,
    occurrence: date,
    subtaskId: null,
    petId: source.pet?.id ?? null,
    petPicture: source.pet?.picture ?? null,
    assignees: source.assignees,
    ...fields,
  };
};
const birthday = {
  kind: "birthday",
  key: "birthday-buick",
  title: "Бьюик — день рождения",
  date: "2026-10-21",
  petId: "buick",
  petPicture: buickPicture,
};

export const today = {
  due: [upTask("overdue", "2026-10-11"), upTask("trash", TODAY), upTask("flea", TODAY, "19:00")],
  next: [upTask("groom", "2026-10-17", "14:00"), upTask("gift", "2026-10-20"), birthday],
  tiles: {
    tasks: { open: 8, overdue: 1, week: 4 },
    pet: {
      activeCount: 1,
      only: { petId: "buick", name: "Бьюик", picture: buickPicture, birthDate: "2021-10-21" },
    },
    goals: { nearest: { goalId: "blue", title: "Отпуск в Турции", percent: 62 } },
    albums: { photos: 1284 },
    recipes: { count: 6 },
  },
};

const memo = {
  food: "Сухой корм 180 г утром и вечером",
  clinic: "«Белый клык», +7 900 000-00-00",
  important: "Аллергия на курицу. Боится салютов.",
  updatedAt: at("2026-10-01"),
  updatedBy: "Ася",
};
const pet = (id, name, fields) => ({
  id,
  name,
  species: "dog",
  breed: null,
  sex: null,
  birthDate: null,
  chipNumber: null,
  notes: null,
  archivedAt: null,
  memo: { food: null, clinic: null, important: null, updatedAt: null, updatedBy: null },
  avatar: null,
  ...fields,
});
const buick = pet("buick", "Бьюик", {
  breed: "Бигль",
  sex: "male",
  birthDate: "2021-10-21",
  chipNumber: "643094100123456",
  notes: "Любит яблоки и долгие прогулки.",
  memo,
  avatar: urls("buick"),
});
const archivedPet = pet("murka", "Мурка", {
  species: "cat",
  sex: "female",
  archivedAt: at("2025-03-01"),
});
const kesha = pet("kesha", "Кеша", { species: "bird", breed: "Волнистый попугай", sex: "male" });

const entry = (id, date, details, fields = {}) => ({
  id,
  petId: "buick",
  occurredAt: at(date),
  note: null,
  details,
  author: "Ася",
  photos: [],
  ...fields,
});
const kg = (date, weightKg) => entry(`w${date}`, date, { kind: "weight", weightKg });
export const care = [
  entry(
    "e1",
    "2026-10-12",
    { kind: "expense", amount: 3490, category: "food" },
    { note: "Мешок 12 кг" },
  ),
  kg("2026-10-10", 13.4),
  entry(
    "e2",
    "2026-10-05",
    { kind: "vet_visit", reason: "Плановый осмотр", cost: { amount: 2200, category: "vet" } },
    { note: "Всё хорошо, зубы почистить весной.", photos: photos(20, 2), author: "Денис" },
  ),
  entry("e3", "2026-09-14", {
    kind: "treatment",
    target: "Клещи и блохи",
    product: "Симпарика",
    cost: { amount: 1650, category: "medicine" },
  }),
  kg("2026-09-08", 13.1),
  entry(
    "e4",
    "2026-08-30",
    { kind: "note" },
    { note: "Научился открывать дверь на кухню.", photos: photos(23, 1) },
  ),
  kg("2026-08-09", 13.6),
  kg("2026-07-20", 13.9),
  entry("e5", "2026-06-15", {
    kind: "vaccination",
    vaccine: "Нобивак DHPPi",
    cost: { amount: 1900, category: "vet" },
  }),
  kg("2026-05-10", 14.2),
];

export const vetVisit = task("vet", "Визит к ветеринару: Плановый осмотр", {
  when: when("2026-10-27", "14:30"),
  pet: petRef,
  assignees: [asya],
});

const costOf = ({ details }) => (details.kind === "expense" ? details : details.cost);
export function expensesOf(from, to) {
  const entries = care
    .filter((each) => costOf(each) && each.occurredAt >= from && each.occurredAt < to)
    .map((each) => ({
      id: each.id,
      occurredAt: each.occurredAt,
      kind: each.details.kind,
      category: costOf(each).category,
      amount: costOf(each).amount,
    }));
  const sums = new Map();
  for (const { category, amount } of entries)
    sums.set(category, (sums.get(category) ?? 0) + amount);
  return {
    total: entries.reduce((sum, { amount }) => sum + amount, 0),
    byCategory: [...sums]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount),
    entries,
  };
}

const person = ({ id, name }) => ({ id, name });
const move = (id, kind, amount, date, by, comment = null) => ({
  id,
  kind,
  amount,
  date,
  member: person(by),
  recordedBy: person(by),
  comment,
  isOwn: by === denis,
});
const goal = (color, icon, title, target, balance, fields = {}) => ({
  id: color,
  title,
  target,
  deadline: null,
  icon,
  color,
  note: null,
  visibility: "shared",
  isOwn: true,
  balance,
  isAchieved: balance >= target,
  completed: null,
  shares: [],
  movements: [],
  ...fields,
});
const active = [
  goal("blue", "plane", "Отпуск в Турции", 250000, 155000, {
    deadline: "2027-06-01",
    note: "Отель с бассейном, вылет из Москвы",
    shares: [
      { ...person(denis), contributed: 100000, withdrawn: 5000 },
      { ...person(asya), contributed: 60000, withdrawn: 0 },
    ],
    movements: [
      move("m1", "contribution", 30000, "2026-10-10", denis, "С премии"),
      move("m2", "contribution", 20000, "2026-10-01", asya),
      move("m3", "withdrawal", 5000, "2026-09-18", denis, "Страховка"),
      move("m4", "contribution", 70000, "2026-09-05", denis),
      move("m5", "contribution", 40000, "2026-08-15", asya),
    ],
  }),
  goal("green", "house", "Ремонт кухни", 480000, 120000, { deadline: "2026-12-01" }),
  goal("orange", "paw-print", "Операция Бьюику на всякий случай", 60000, 41000),
  goal("red", "heart", "Годовщина", 40000, 12500, { visibility: "private" }),
  goal("violet", "laptop", "Новый ноутбук", 140000, 133000),
  goal("teal", "car", "Зимняя резина", 52000, 0),
  goal("pink", "gift", "Подарки на Новый год", 30000, 9000),
];
export const goals = {
  goals: [
    ...active,
    { ...goal("green", "sofa", "Диван", 65000, 65000), id: "achieved" },
    {
      ...goal("violet", "graduation-cap", "Курсы английского", 45000, 45000),
      id: "closed",
      completed: { at: at("2026-08-01"), by: "Ася", outcome: "fulfilled" },
    },
  ],
  totalSaved: 535500,
};

const albumOf = (id, title, photoCount, from, to, fields = {}) => ({
  id,
  kind: "album",
  title,
  description: null,
  cover: urls(`${id}-cover`),
  coverPhotoId: null,
  photoCount,
  from: at(from),
  to: at(to),
  petId: null,
  canEdit: true,
  canDelete: true,
  ...fields,
});
export const albums = [
  albumOf("kazan", "Казань", 14, "2026-05-01", "2026-05-04", {
    description: "Майские: кремль, эчпочмаки и бесконечный дождь.",
  }),
  albumOf("dacha", "Лето на даче", 212, "2026-06-01", "2026-08-30"),
  albumOf("pet-buick", "Бьюик", 3, "2026-08-30", "2026-10-05", {
    kind: "pet",
    petId: "buick",
    canEdit: false,
    canDelete: false,
  }),
  albumOf("empty", "Новый год 2027", 0, "2026-10-01", "2026-10-01", {
    cover: null,
    from: null,
    to: null,
  }),
];
export const albumDetails = (id) => {
  const summary = albums.find((each) => each.id === id);
  return (
    summary && { ...summary, photos: photos(1, Math.min(summary.photoCount, 14), "2026-05-02") }
  );
};
export const allPhotos = photos(1, 23);

const tag = (id, name) => ({ id, name });
export const recipeTags = [
  tag("breakfast", "Завтрак"),
  tag("bake", "Выпечка"),
  tag("soup", "Супы"),
  tag("fast", "Быстро"),
];
const recipe = (id, title, fields = {}) => ({
  id,
  title,
  ingredients: [],
  method: null,
  photos: [],
  tags: [],
  isFavorite: false,
  canDelete: true,
  createdAt: at("2026-09-01"),
  ...fields,
});
export const recipes = [
  recipe("syrniki", "Сырники", {
    isFavorite: true,
    tags: [recipeTags[0], recipeTags[3]],
    photos: photos(30, 3),
    ingredients: [
      "Творог 9% — 500 г",
      "Яйцо — 1 шт.",
      "Мука — 3 ст. л.",
      "Сахар — 2 ст. л.",
      "Масло для жарки",
    ],
    method:
      "Размять творог с яйцом и сахаром, добавить муку.\nСлепить шайбы, обвалять в муке и обжарить на среднем огне по 3 минуты с каждой стороны.",
  }),
  recipe("borsch", "Борщ", {
    tags: [recipeTags[2]],
    ingredients: ["Говядина — 700 г", "Свёкла — 2 шт.", "Капуста — 300 г"],
  }),
  recipe("charlotte", "Шарлотка с яблоками", {
    tags: [recipeTags[1]],
    ingredients: ["Яблоки — 4 шт.", "Яйца — 4 шт."],
  }),
  recipe("lasagna", "Лазанья", { isFavorite: true, ingredients: ["Фарш — 500 г"] }),
  recipe("omelette", "Омлет", { tags: [recipeTags[0], recipeTags[3]] }),
  recipe("pumpkin", "Тыквенный суп-пюре с имбирём и кокосовым молоком", { tags: [recipeTags[2]] }),
];

const activity = (kind, key, date, time, who, fields) => ({
  kind,
  key,
  at: at(date, time),
  memberName: who.name,
  memberPicture: who.profilePicture,
  ...fields,
});
export const feed = {
  overdue: [
    upTask("overdue", "2026-10-11"),
    upTask("trip", "2026-10-13", null, {
      key: "sub-s2",
      title: "Договориться с передержкой для Бьюика",
      subtaskId: "s2",
      assignees: [asya],
    }),
  ],
  upcoming: [
    upTask("trash", TODAY),
    upTask("flea", TODAY, "19:00"),
    upTask("groom", "2026-10-17", "14:00"),
    birthday,
  ],
  activity: [
    activity("goal", "a1", TODAY, "09:40", denis, {
      title: "Взнос 30 000 ₽ в «Отпуск в Турции»",
      goalId: "blue",
    }),
    activity("upload", "a2", "2026-10-13", "21:15", asya, {
      albumId: "dacha",
      albumTitle: "Лето на даче",
      photos: photos(5, 3),
      photoCount: 12,
    }),
    activity("care", "a3", "2026-10-13", "18:02", asya, {
      title: "Бьюик: визит к ветеринару",
      petId: "buick",
      entryId: "e2",
      photos: photos(20, 2),
      photoCount: 2,
    }),
    activity("task", "a4", "2026-10-12", "18:10", asya, { title: "Купить корм", taskId: "done1" }),
    activity("joined", "a5", "2026-10-02", "12:00", asya, {}),
  ],
  next: null,
};

export const members = [
  { ...denis, isFamilyOwner: true },
  { ...asya, isFamilyOwner: false },
];
export const invites = [
  {
    id: "inv1",
    link: "https://t.me/family_hub_test_bot?startapp=inv_AAAAAAAAAAAAAAAAAAAAAA",
    expiresAt: at("2026-10-20"),
  },
];
export const devices = [
  {
    id: "device-1",
    label: "iPhone, Safari",
    createdAt: at("2026-09-01"),
    lastUsedAt: at("2026-10-14", "09:00"),
  },
  {
    id: "device-2",
    label: "Windows, Chrome",
    createdAt: at("2026-08-01"),
    lastUsedAt: at("2026-10-08"),
  },
];

export const currentMember = {
  member: person(denis),
  family: { id: "family", name: "Гущины" },
  isFamilyOwner: true,
  settings: {
    tabBar: ["tasks", "pet"],
    timeZone: { timeZone: zone, isAuto: true },
    canMessage: true,
    digest: { isEnabled: true, time: "09:00" },
    reminderChannel: "both",
  },
};

export const petsOf = (scenario) =>
  scenario.has("many-pets") ? [buick, kesha, archivedPet] : [buick, archivedPet];
export const emptyToday = {
  due: [],
  next: [],
  tiles: {
    tasks: { open: 0, overdue: 0, week: 0 },
    pet: { activeCount: 0, only: null },
    goals: { nearest: null },
    albums: { photos: 0 },
    recipes: { count: 0 },
  },
};
export const uploadedPhoto = photo(40, TODAY);

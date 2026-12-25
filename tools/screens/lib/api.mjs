import { pathToFileURL } from "node:url";

import * as data from "./fixtures.mjs";

// Scenario words arrive in the `scenario` cookie, e.g. "empty write-fails".
// A route is [METHOD pattern, contract schema name, answer(context)].
const ok = { status: "deleted" };
const taskById = ({ params }) => data.tasks.find(({ id }) => id === params[0]);
const petById = ({ params, scenario }) => data.petsOf(scenario).find(({ id }) => id === params[0]);
const goalById = ({ params }) => data.goals.goals.find(({ id }) => id === params[0]);
const orEmpty =
  (full, empty) =>
  ({ scenario }) =>
    scenario.has("empty") ? empty : full;
const completed = (task, occurrence) => ({
  ...task,
  completions: [...task.completions, { at: data.NOW, by: "Денис", occurrence }],
});

function memberOf(scenario) {
  const { settings, ...member } = data.currentMember;
  return {
    ...member,
    isFamilyOwner: !scenario.has("not-owner"),
    settings: {
      ...settings,
      canMessage: !scenario.has("notifications-off"),
      tabBar: scenario.has("slots-goals") ? ["goals", "albums"] : settings.tabBar,
    },
  };
}

function invitePreviewOf(scenario) {
  const status = ["unavailable", "in-other-family", "in-this-family"].find((each) =>
    scenario.has(`invite-${each}`),
  );
  return status ? { status } : { status: "open", inviterName: "Ася", familyName: "Гущины" };
}

const refusal = (status, code) => ({ status, body: { code, message: code } });

export const routes = [
  [
    "POST /api/session",
    "sessionResponse",
    ({ scenario }) =>
      scenario.has("stranger")
        ? {
            status: "stranger",
            familyRequest: scenario.has("request-pending")
              ? "pending"
              : scenario.has("request-cooldown")
                ? "cooldown"
                : "none",
          }
        : { ...memberOf(scenario), status: "member", token: "token" },
  ],
  ["POST /api/session/renew", "sessionToken", () => ({ token: "token" })],
  [
    "POST /api/session/device",
    "deviceSession",
    ({ scenario }) =>
      scenario.has("not-member")
        ? refusal(403, "NOT_A_MEMBER")
        : { ...memberOf(scenario), token: "token" },
  ],
  ["GET /api/today", "today", orEmpty(data.today, data.emptyToday)],
  [
    "GET /api/tasks",
    "taskList",
    ({ scenario }) =>
      scenario.has("empty")
        ? []
        : scenario.has("vet-visit")
          ? [data.vetVisit, ...data.tasks]
          : data.tasks,
  ],
  [
    "POST /api/tasks/*/complete",
    "task",
    (context) => completed(taskById(context), context.body?.occurrence ?? null),
  ],
  ["POST /api/tasks/*/reopen", "task", taskById],
  ["POST /api/tasks/*/skip", "task", taskById],
  ["POST /api/tasks/*/subtasks/*/complete", "task", taskById],
  ["POST /api/tasks/*/subtasks/*/reopen", "task", taskById],
  [
    "GET /api/pets",
    "petList",
    (context) => (context.scenario.has("empty") ? [] : data.petsOf(context.scenario)),
  ],
  ["PUT /api/pets/*/avatar", "pet", petById],
  ["GET /api/pets/*/care-entries", "careEntryList", orEmpty(data.care, [])],
  [
    "GET /api/pets/*/expenses",
    "expenseSummary",
    ({ query }) => data.expensesOf(Number(query.get("from")), Number(query.get("to"))),
  ],
  [
    "GET /api/care-entries/*",
    "careEntry",
    ({ params }) => data.care.find(({ id }) => id === params[0]),
  ],
  ["GET /api/goals", "goalList", orEmpty(data.goals, { goals: [], totalSaved: 0 })],
  [
    "POST /api/goals/*/movements",
    "goal",
    (context) => {
      const goal = goalById(context);
      const { amount, date, kind, comment } = context.body;
      const own = { id: "denis", name: "Денис" };
      const balance = goal.balance + (kind === "contribution" ? amount : -amount);
      return {
        ...goal,
        balance,
        isAchieved: balance >= goal.target,
        movements: [
          {
            id: "new",
            kind,
            amount,
            date,
            member: own,
            recordedBy: own,
            comment: comment || null,
            isOwn: true,
          },
          ...goal.movements,
        ],
      };
    },
  ],
  ["GET /api/albums", "albumList", orEmpty(data.albums, [])],
  ["GET /api/albums/*", "album", ({ params }) => data.albumDetails(params[0])],
  ["GET /api/photos", "photoList", orEmpty(data.allPhotos, [])],
  [
    "POST /api/photos",
    "photo",
    ({ scenario }) =>
      scenario.has("photo-fails") ? refusal(503, "PHOTO_STORAGE_UNAVAILABLE") : data.uploadedPhoto,
  ],
  ["GET /api/recipes", "recipeList", orEmpty(data.recipes, [])],
  ["GET /api/recipes/*", "recipe", ({ params }) => data.recipes.find(({ id }) => id === params[0])],
  [
    "PUT /api/recipes/*/favorite",
    "recipe",
    ({ params, body }) => ({ ...data.recipes.find(({ id }) => id === params[0]), ...body }),
  ],
  ["GET /api/recipe-tags", "recipeTagList", orEmpty(data.recipeTags, [])],
  [
    "GET /api/feed",
    "feedPage",
    orEmpty(data.feed, { overdue: [], upcoming: [], activity: [], next: null }),
  ],
  [
    "GET /api/family/members",
    "familyMemberList",
    ({ scenario }) =>
      data.members.map((each) => ({
        ...each,
        isFamilyOwner: scenario.has("not-owner") ? each.id === "asya" : each.isFamilyOwner,
      })),
  ],
  [
    "GET /api/family/photo-storage",
    "photoStorage",
    ({ scenario }) =>
      scenario.has("no-storage")
        ? { status: "none", channelTitle: null }
        : { status: "connected", channelTitle: "Гущины: фото" },
  ],
  ["GET /api/invites", "inviteList", orEmpty(data.invites, [])],
  ["POST /api/invites/*/preview", "invitePreview", ({ scenario }) => invitePreviewOf(scenario)],
  ["POST /api/family-requests", "familyRequestCreated", () => ({ status: "pending" })],
  ["GET /api/devices", "deviceList", () => data.devices],
  ["GET /api/devices/*/push", "pushEndpoint", () => ({ endpoint: null })],
  [
    "GET /api/push/key",
    "pushKey",
    () => ({
      publicKey:
        "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U",
    }),
  ],
  ["PUT /api/me/time-zone", "timeZoneSettings", ({ body }) => body],
  ["PUT /api/me/digest", "digestSettings", ({ body }) => body],
  ["PUT /api/me/tab-bar", "tabBarSettings", ({ body }) => body],
  ["PUT /api/me/reminder-channel", "reminderChannelSettings", ({ body }) => body],
  ["DELETE /api/*", "deleted", () => ok],
  ["DELETE /api/*/*", "deleted", () => ok],
].map(([route, schema, answer]) => ({
  route,
  schema,
  answer,
  pattern: new RegExp(`^${route.replaceAll("/", "\\/").replaceAll("*", "([^/]+)")}$`),
}));

export async function createApi(worktree) {
  const contract = await import(pathToFileURL(`${worktree}/packages/contract/src/index.ts`).href);
  // Not every schema is exported under its own name on every branch; those answers go unchecked.
  const problems = new Set();

  function answer({ method, url, body, scenario }) {
    const isSession = url.pathname.startsWith("/api/session");
    const isRead = method === "GET";
    if (scenario.has("hang-session") && isSession) return "hang";
    if (scenario.has("hang-invite") && url.pathname.endsWith("/preview")) return "hang";
    if (scenario.has("hang") && isRead) return "hang";
    if (scenario.has("hang-writes") && !isRead && !isSession) return "hang";
    if (scenario.has("session-fails") && isSession) return refusal(500, "INVALID_REQUEST");
    if (scenario.has("session-lost") && !isSession) return refusal(401, "UNAUTHENTICATED");
    if (scenario.has("load-fails") && isRead) return refusal(500, "INVALID_REQUEST");
    if (scenario.has("write-fails") && !isRead && !isSession)
      return refusal(500, "INVALID_REQUEST");

    const request = `${method} ${url.pathname}`;
    for (const { pattern, schema, answer: make } of routes) {
      const match = pattern.exec(request);
      if (!match) continue;
      const made = make({
        params: match.slice(1).map(decodeURIComponent),
        query: url.searchParams,
        body,
        scenario,
      });
      if (made === undefined) return refusal(404, "TASK_NOT_FOUND");
      if (typeof made.status === "number") return made;
      const parsed = contract[schema]?.safeParse(made);
      if (parsed && !parsed.success) problems.add(`${request}: ${parsed.error.message}`);
      return { status: 200, body: made };
    }
    problems.add(`${request}: no fake route, add one to lib/api.mjs`);
    return refusal(404, "TASK_NOT_FOUND");
  }

  return { answer, problems };
}

const hues = { asya: 20, buick: 30, "kazan-cover": 210, "dacha-cover": 110, "pet-buick-cover": 30 };
export function photoSvg(id, variant) {
  const n = Number(/\d+/.exec(id)?.[0] ?? 0);
  const hue = hues[id] ?? (n * 47) % 360;
  const size = { thumb: 320, medium: 800, full: 1600 }[variant] ?? 320;
  const isWide = variant === "full" && n % 2 === 0;
  const scene =
    id === "asya"
      ? `<circle cx="50" cy="40" r="18" fill="#f3d2b8"/><path d="M14 100c4-30 68-30 72 0z" fill="#5a6fb0"/><path d="M30 42c0-30 40-30 40 0-6-12-34-12-40 0z" fill="#5b3420"/>`
      : id === "buick" || id === "pet-buick-cover"
        ? `<ellipse cx="50" cy="56" rx="26" ry="30" fill="#f6efe4"/><path d="M26 34c-14 4-14 40-4 44 8-6 6-30 12-40zM74 34c14 4 14 40 4 44-8-6-6-30-12-40z" fill="#8a4f22"/><path d="M34 34q16-14 32 0l-4 16H38z" fill="#b06a30"/><circle cx="40" cy="50" r="3.4"/><circle cx="60" cy="50" r="3.4"/><ellipse cx="50" cy="66" rx="7" ry="5"/>`
        : `<circle cx="${20 + ((n * 13) % 60)}" cy="26" r="9" fill="#fff6c9"/><path d="M0 74 28 ${38 + ((n * 7) % 14)} 52 68 74 ${44 + ((n * 5) % 12)} 100 72V100H0z" fill="hsl(${hue} 32% 34%)"/><path d="M0 84q50-18 100 0V100H0z" fill="hsl(${(hue + 60) % 360} 36% 44%)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${isWide ? (size * 3) / 4 : size}" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><rect x="-50" width="200" height="100" fill="hsl(${hue} 52% 72%)"/>${scene}</svg>`;
}

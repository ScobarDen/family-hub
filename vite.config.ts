import { fileURLToPath } from "node:url";

import { configFromProject } from "@o-feod/oxlint-structure-plugin/configs";
import { defineConfig } from "vite-plus";

type Pattern = {
  regex: string;
  message: string;
  allowTypeImports?: boolean;
  importNamePattern?: string;
};

const extension = String.raw`(\.([cm]?[jt]sx?))?$`;

function role(...roles: string[]): Pattern {
  return {
    regex: String.raw`\.(${roles.join("|")})` + extension,
    message: "Crosses a role boundary.",
  };
}

// ADR 0011, #201: a repo's rows are its module's internals; another module asks that module's API.
const repoRows: Pattern = {
  regex: "^@/modules/",
  importNamePattern: String.raw`^\w+(Row|Record|Tree)$`,
  message: "A repo's row types stay inside their module; ask the module's public API instead.",
};

// #202: delivery, callbacks and closing act on what a RecipientReminder decides; a Recipient's zone
// and a kind's closing are read behind reminderOfRow.
const reminderDecision = "Ask reminderOfRow for a RecipientReminder instead.";
const reminderDecisions: Pattern[] = [
  {
    regex: String.raw`/schedule\.service` + extension,
    importNamePattern: "^zoneOf$",
    message: reminderDecision,
  },
  {
    regex: String.raw`/reminder\.types` + extension,
    importNamePattern: "^Reminder(Kind|Closing)$",
    message: reminderDecision,
  },
];

const reactuse = {
  name: "@siberiacancode/reactuse",
  message: "reactuse holds ephemeral DOM state and lives only in *.view.tsx.",
};

// ADR 0020: a read of Family data built by hand can forget its live version and stop refreshing.
const asyncData = {
  name: "@reatom/core",
  importNames: ["withAsyncData"],
  message: "Load Family data through reatomLiveResource from modules/live-resource.",
};

function restrict(
  patterns: Pattern[],
  {
    allowReactuse = false,
    allowAsyncData = false,
  }: { allowReactuse?: boolean; allowAsyncData?: boolean } = {},
): { "no-restricted-imports": ["error", object] } {
  const paths = [...(allowReactuse ? [] : [reactuse]), ...(allowAsyncData ? [] : [asyncData])];

  return { "no-restricted-imports": ["error", { paths, patterns }] };
}

function feodRules(app: string) {
  const appDirectory = fileURLToPath(new URL(`apps/${app}`, import.meta.url));

  return configFromProject({ rootDir: appDirectory }).rules ?? {};
}

const reactuseOnly = restrict([]);
const testImports = restrict([], { allowAsyncData: true });

const modelBoundary = [role("vm", "view", "dto")];
const vmBoundary = [role("view", "dto"), { ...role("api"), allowTypeImports: true }];

// The live resource itself, and the reads that follow no live module: sign-in, an Invite preview,
// Devices, Invites and Photo Storage.
const asyncDataModels = [
  "modules/live-resource/live-resource.model.ts",
  "modules/session/session.model.ts",
];
const asyncDataViewModels = [
  "modules/join-family/vm/join-family.vm.ts",
  "modules/member-settings/vm/devices.vm.ts",
  "modules/invites/vm/invites.vm.ts",
  "modules/photo-storage/vm/photo-storage.vm.ts",
];

function webSource(glob: string): string {
  return `apps/web/src/${glob}`;
}

function apiSource(glob: string): string {
  return `apps/api/src/${glob}`;
}

const generated = ["apps/api/worker-configuration.d.ts", "apps/api/migrations/**"];
const vendoredSkills = [".claude/skills/**", "skills-lock.json"];
// Plain scripts that ship nowhere: formatted, but not held to the rules of the apps.
const screenHarness = ["tools/screens/**"];

function isVendoredSkill(file: string): boolean {
  const path = file.replaceAll("\\", "/");

  return path.includes("/.claude/skills/") || path.endsWith("/skills-lock.json");
}

// Windows runs `vp` through a .cmd shim capped at 8191 characters, with room left for the shim's own prefix.
const maxCommandLength = 7000;
const checkCommand = "vp check --fix";

// lint-staged splits the command with string-argv, which honours quotes but no escapes, and runs it without a shell.
function quotedArgument(file: string): string {
  const quote = file.includes('"') ? "'" : '"';

  if (file.includes(quote)) {
    throw new Error(
      `A staged file name holds both quote marks and cannot reach vp intact: ${file}`,
    );
  }

  return `${quote}${file}${quote}`;
}

function checkCommandsFor(files: readonly string[]): string[] {
  const commands: string[] = [];
  let command = checkCommand;

  for (const file of files) {
    const argument = ` ${quotedArgument(file)}`;

    if (command !== checkCommand && command.length + argument.length > maxCommandLength) {
      commands.push(command);
      command = checkCommand;
    }

    command += argument;
  }

  return [...commands, command];
}

function checkStagedFiles(files: readonly string[]): string[] {
  const checked = files.filter((file) => !isVendoredSkill(file));

  if (checked.length === 0) {
    return [];
  }

  // A single pass leaves lint autofixes such as `curly` unformatted; the second pass formats them.
  return checkCommandsFor(checked).flatMap((command) => [command, command]);
}

const tests = ["**/*.test.{ts,tsx}"];
const testCode = [...tests, "apps/*/test/**"];
const configs = ["**/vite.config.ts", "**/drizzle.config.ts"];

type SizeLimits = Record<string, ["error" | "warn", object]>;

function maxLines(max: number): ["error", object] {
  return ["error", { max, skipBlankLines: true, skipComments: true }];
}

// A ratchet: each file over its limit is held at its current length until it is split.
const oversizedFiles: Record<string, number> = {
  "apps/api/src/app/worker.ts": 406,
  "apps/api/src/modules/album/album.repo.ts": 273,
  "apps/api/src/modules/db/schema.ts": 602,
  "apps/api/src/modules/task/task.repo.ts": 348,
  "apps/api/test/push-reminder.test.ts": 586,
  "apps/web/src/app/vm/opener.vm.ts": 210,
  "apps/web/src/common/http-client.api.ts": 232,
  "apps/web/src/modules/albums/vm/albums.vm.ts": 331,
  "apps/web/src/modules/feed/vm/feed.vm.ts": 213,
  "apps/web/src/modules/goals/vm/goals.vm.ts": 320,
  "apps/web/src/modules/pets/modules/care/vm/care.vm.ts": 282,
  "apps/web/src/modules/pets/vm/pets.vm.test.ts": 572,
  "apps/web/src/modules/recipes/vm/recipes.vm.ts": 362,
  "apps/web/src/modules/tasks/vm/task-actions.vm.ts": 232,
  "apps/web/src/modules/tasks/vm/task-form.vm.ts": 275,
  "apps/web/src/modules/tasks/vm/tasks.fixtures.ts": 319,
  "apps/web/src/modules/tasks/vm/tasks.vm.ts": 337,
  "apps/web/src/modules/telegram/model/telegram.model.ts": 277,
  "apps/web/src/modules/today/vm/today.vm.test.ts": 513,
  "apps/web/src/modules/today/vm/today.vm.ts": 289,
  "packages/contract/src/index.ts": 277,
};

const sourceSizeLimits: SizeLimits = {
  "max-lines-per-function": ["error", { max: 40, skipBlankLines: true }],
  "max-statements": ["error", { max: 15 }],
  "max-lines": maxLines(200),
};

const testSizeLimits: SizeLimits = {
  "max-lines-per-function": ["error", { max: 300, skipBlankLines: true }],
  "max-statements": ["error", { max: 40 }],
  "max-lines": maxLines(500),
};

export default defineConfig({
  fmt: {
    ignorePatterns: [...generated, ...vendoredSkills, "docs/research/**"],
    sortImports: {
      groups: [
        "builtin",
        "external",
        "workspace",
        "internal",
        ["parent", "sibling", "index"],
        "unknown",
      ],
      customGroups: [{ groupName: "workspace", elementNamePattern: ["@family-hub/**"] }],
      internalPattern: ["@/"],
      newlinesBetween: true,
    },
  },
  staged: {
    "*.{js,mjs,cjs,ts,tsx,json,jsonc,md,yaml,yml}": checkStagedFiles,
  },
  lint: {
    ignorePatterns: [...generated, ...vendoredSkills, ...screenHarness],
    plugins: ["eslint", "typescript", "unicorn", "oxc", "import"],
    categories: { correctness: "error", suspicious: "error" },
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "@stylistic", specifier: "@stylistic/eslint-plugin" },
      { name: "unicorn-js", specifier: "eslint-plugin-unicorn" },
      { name: "feod-structure", specifier: "@o-feod/oxlint-structure-plugin" },
    ],
    options: { typeAware: true, typeCheck: true, reportUnusedDisableDirectives: "error" },
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "unicorn/no-abusive-eslint-disable": "error",

      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: "return" },
        { blankLine: "always", prev: ["const", "let"], next: "*" },
        { blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
        { blankLine: "always", prev: "*", next: "multiline-block-like" },
        { blankLine: "always", prev: "multiline-block-like", next: "*" },
      ],
      curly: ["error", "all"],
      "arrow-body-style": ["error", "as-needed"],
      "func-style": ["error", "declaration"],

      ...sourceSizeLimits,
      complexity: ["error", { max: 8 }],
      "max-depth": ["error", { max: 3 }],
      "max-params": ["error", { max: 3 }],

      "no-else-return": "error",
      "no-lonely-if": "error",
      "no-nested-ternary": "error",
      "no-negated-condition": "error",
      "unicorn/no-negation-in-equality-check": "error",
      "unicorn/prefer-logical-operator-over-ternary": "error",
      eqeqeq: "error",
      "prefer-const": "error",
      "no-var": "error",
      "no-param-reassign": "error",
      "no-plusplus": "error",
      "no-sequences": "error",
      "no-void": "error",
      "no-continue": "error",
      "no-labels": "error",
      "no-implicit-coercion": "error",
      "prefer-template": "error",
      "object-shorthand": "error",
      "no-useless-rename": "error",
      "no-useless-return": "error",
      "unicorn/no-useless-undefined": "error",
      "unicorn/explicit-length-check": "error",
      "unicorn/no-await-expression-member": "error",
      "unicorn/no-unreadable-array-destructuring": "error",
      "unicorn/no-unreadable-iife": "error",
      "no-magic-numbers": ["error", { ignore: [0, 1, -1], ignoreArrayIndexes: true }],

      "unicorn/no-array-reduce": "error",
      "unicorn/no-array-for-each": "error",
      "typescript/prefer-for-of": "error",
      "unicorn/prefer-array-some": "error",
      "unicorn/prefer-array-find": "error",
      "unicorn/prefer-array-flat-map": "error",
      "typescript/prefer-includes": "error",

      "unicorn/consistent-function-scoping": "error",
      "default-param-last": "error",
      "unicorn/prefer-default-parameters": "error",
      "unicorn/no-object-as-default-parameter": "error",
      "no-empty-function": "error",
      "id-length": ["error", { min: 2, exceptions: ["_"] }],

      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/strict-boolean-expressions": "error",
      "typescript/prefer-nullish-coalescing": "error",
      "typescript/return-await": "error",
      "typescript/no-unnecessary-type-assertion": "error",
      "typescript/no-unnecessary-type-arguments": "error",
      "typescript/no-unnecessary-boolean-literal-compare": "error",
      "typescript/no-unnecessary-template-expression": "error",
      "typescript/only-throw-error": "error",
      "typescript/prefer-promise-reject-errors": "error",
      "typescript/consistent-type-definitions": ["error", "type"],
      "typescript/consistent-type-imports": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/array-type": ["error", { default: "array-simple" }],
      "typescript/no-inferrable-types": "error",
      "typescript/prefer-function-type": "error",
      "typescript/consistent-indexed-object-style": "error",
      "typescript/consistent-generic-constructors": "error",
      "typescript/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description", "ts-ignore": true, "ts-nocheck": true },
      ],

      "unicorn-js/consistent-boolean-name": "error",
      "unicorn-js/name-replacements": [
        "error",
        {
          replacements: {
            db: false,
            env: false,
            lib: false,
            repo: false,
            props: false,
            ref: false,
            refs: false,
            params: false,
          },
        },
      ],
      "unicorn/filename-case": ["error", { case: "kebabCase" }],

      "import/no-duplicates": "error",
      "import/first": "error",
      "import/newline-after-import": "error",
      "import/no-default-export": "error",
    },
    overrides: [
      {
        files: ["apps/web/**/*.{ts,tsx}"],
        plugins: ["react"],
        rules: {
          "no-console": "error",
          "react/rules-of-hooks": "error",
          "react/exhaustive-deps": "error",
          "react/no-array-index-key": "error",
          "react/self-closing-comp": "error",
          "react/jsx-boolean-value": "error",
          "react/jsx-curly-brace-presence": "error",
          "react/jsx-fragments": "error",
          "react/jsx-no-useless-fragment": "error",
          "react/hook-use-state": "error",
          "react/no-multi-comp": "error",
          "react/no-danger": "error",
          "react/jsx-pascal-case": "error",
          // The automatic JSX runtime needs no React in scope.
          "react/react-in-jsx-scope": "off",
        },
      },
      {
        files: tests,
        plugins: ["vitest"],
        rules: {
          ...testSizeLimits,
          "vitest/no-focused-tests": "error",
          "vitest/no-disabled-tests": "error",
          "vitest/expect-expect": "error",
        },
      },
      { files: [...testCode, ...configs], rules: { "no-magic-numbers": "off" } },
      {
        files: ["apps/*/test/**"],
        rules: { "typescript/no-unsafe-type-assertion": "off" },
      },
      { files: configs, rules: { "max-lines": "off" } },
      {
        files: [...configs, apiSource("app/index.ts")],
        rules: { "import/no-default-export": "off" },
      },
      { files: [webSource("**/*.{ts,tsx}")], rules: feodRules("web") },
      { files: [apiSource("**/*.ts")], rules: feodRules("api") },
      { files: ["apps/*/src/**/*.{ts,tsx}"], rules: restrict([role("dto")]) },
      { files: [apiSource("**/*.ts")], rules: restrict([role("dto"), repoRows]) },
      { files: ["apps/*/src/**/*.test.{ts,tsx}"], rules: testImports },
      { files: [webSource("**/*.dto.ts")], rules: reactuseOnly },
      {
        files: [webSource("**/*.api.ts")],
        rules: restrict([role("vm", "view")]),
      },
      {
        files: [webSource("**/*.model.ts")],
        rules: restrict(modelBoundary),
      },
      {
        files: [webSource("**/*.vm.ts")],
        rules: restrict(vmBoundary),
      },
      {
        files: asyncDataModels.map(webSource),
        rules: restrict(modelBoundary, { allowAsyncData: true }),
      },
      {
        files: asyncDataViewModels.map(webSource),
        rules: restrict(vmBoundary, { allowAsyncData: true }),
      },
      {
        files: [webSource("**/*.view.tsx")],
        rules: restrict([role("api", "dto")], { allowReactuse: true }),
      },
      {
        files: [apiSource("**/*.route.ts")],
        rules: restrict([role("repo"), repoRows]),
      },
      {
        files: [apiSource("**/*.service.ts")],
        rules: restrict([role("route"), repoRows]),
      },
      {
        files: ["delivery", "callback", "closing"].map((service) =>
          apiSource(`modules/reminder/service/${service}.service.ts`),
        ),
        rules: restrict([role("route"), repoRows, ...reminderDecisions]),
      },
      {
        files: [apiSource("**/*.repo.ts")],
        rules: restrict([role("route", "service"), repoRows]),
      },
      ...Object.entries(oversizedFiles).map(([file, max]) => ({
        files: [file],
        rules: { "max-lines": maxLines(max) },
      })),
    ],
  },
  run: {
    cache: true,
  },
});

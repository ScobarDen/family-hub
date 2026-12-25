import { reatomComponent } from "@reatom/react";
import { useEffect, type ReactNode } from "react";

import type { AppModule } from "@family-hub/contract";

import { Albums, type AlbumsScreenModel } from "@/modules/albums";
import type { FamilyModel } from "@/modules/family";
import { Feed, type FeedModel } from "@/modules/feed";
import { Goals, type GoalsScreenModel } from "@/modules/goals";
import type { InvitesModel } from "@/modules/invites";
import {
  NotificationsBanner,
  type AppearanceModel,
  type DevicesModel,
  type DigestModel,
  type HomeScreenModel,
  type InstallEntryModel,
  type NotificationsModel,
  type PushModel,
  type ReminderChannelModel,
  type TimeZoneModel,
} from "@/modules/member-settings";
import { PetTab, type PetTabModel } from "@/modules/pets";
import type { PhotoStorageModel } from "@/modules/photo-storage";
import { QuickAddButton, QuickAddSheet, type QuickAddModel } from "@/modules/quick-add";
import { Recipes, type RecipesScreenModel } from "@/modules/recipes";
import type { SessionModel } from "@/modules/session";
import { Sidebar, type SidebarModel } from "@/modules/sidebar";
import {
  Sections,
  TabBar,
  TabBarMenu,
  type SectionsModel,
  type TabBarMenuModel,
  type TabBarModel,
} from "@/modules/tab-bar";
import { Tasks, type TasksScreenModel } from "@/modules/tasks";
import { Today, type TodayModel } from "@/modules/today";
import { cn } from "@/modules/ui";
import { ModulePage } from "@/pages/module.view.tsx";
import { ProfilePage } from "@/pages/profile.view.tsx";

import type { NavigationModel } from "../route/app.route.ts";
import type { Screen } from "../route/screen.route.ts";

export type HomeProps = {
  navigation: NavigationModel;
  session: SessionModel;
  isWide: () => boolean;
  tabBar: TabBarModel;
  sidebar: SidebarModel;
  tabBarMenu: TabBarMenuModel;
  quickAdd: QuickAddModel;
  today: TodayModel;
  sections: SectionsModel;
  notifications: NotificationsModel;
  timeZone: TimeZoneModel;
  appearance: AppearanceModel;
  digest: DigestModel;
  homeScreen: HomeScreenModel;
  installEntry: InstallEntryModel;
  devices: DevicesModel;
  reminderChannel: ReminderChannelModel;
  // Only the Installed App can take Push.
  push: PushModel | undefined;
  family: FamilyModel;
  invites: InvitesModel;
  pet: PetTabModel;
  feed: FeedModel;
  goals: GoalsScreenModel;
  albums: AlbumsScreenModel;
  recipes: RecipesScreenModel;
  tasks: TasksScreenModel;
  photoStorage: PhotoStorageModel;
};

function profileOf(props: HomeProps): ReactNode {
  return (
    <ProfilePage
      {...props}
      memberName={props.session.memberName()}
      familyName={props.session.familyName()}
    />
  );
}

type ModuleContent = { title: string; subtitle?: string | undefined; content: ReactNode };

const contents: Record<AppModule, (props: HomeProps) => ModuleContent> = {
  feed: ({ feed }) => ({
    title: "Лента",
    subtitle: feed.summary(),
    content: <Feed model={feed} />,
  }),
  tasks: ({ tasks }) => ({ title: tasks.title(), content: <Tasks model={tasks} /> }),
  pet: ({ pet }) => ({ title: pet.title(), content: <PetTab model={pet} /> }),
  goals: ({ goals }) => ({ title: goals.title(), content: <Goals model={goals} /> }),
  albums: ({ albums }) => ({ title: albums.title(), content: <Albums model={albums} /> }),
  recipes: ({ recipes }) => ({ title: recipes.title(), content: <Recipes model={recipes} /> }),
};

function pageOf(props: HomeProps, { title, subtitle, content }: ModuleContent): ReactNode {
  const { notifications } = props;

  return (
    <ModulePage
      title={title}
      subtitle={subtitle}
      banner={<NotificationsBanner model={notifications} />}
    >
      {content}
    </ModulePage>
  );
}

function contentOf(props: HomeProps): ReactNode {
  const screen = props.navigation.screen();

  if (screen.kind === "today") {
    return pageOf(props, {
      title: "Сегодня",
      subtitle: props.today.header(),
      content: <Today model={props.today} />,
    });
  }

  if (screen.kind === "sections") {
    return <Sections model={props.sections} />;
  }

  if (screen.kind === "tab-bar-menu") {
    return <TabBarMenu model={props.tabBarMenu} />;
  }

  return screen.kind === "profile"
    ? profileOf(props)
    : pageOf(props, contents[screen.module](props));
}

// Every screen keeps the tab bar and its «+», or the sidebar on a wide window.
function screenOf(props: HomeProps): ReactNode {
  return (
    <>
      <div
        data-screen
        data-section={props.navigation.section()}
        className={cn(
          "mx-auto max-w-lg lg:max-w-3xl",
          props.navigation.screen().kind === "today" && "xl:max-w-5xl",
        )}
      >
        {contentOf(props)}
      </div>
      {props.isWide() ? (
        <Sidebar model={props.sidebar} />
      ) : (
        <TabBar model={props.tabBar} center={<QuickAddButton model={props.quickAdd} />} />
      )}
      <QuickAddSheet model={props.quickAdd} />
    </>
  );
}

const narrowShell =
  "has-[>nav]:pb-[calc(var(--safe-area-bottom)+6rem)] has-[>nav]:has-[[data-undo]]:pb-[calc(var(--safe-area-bottom)+10rem)]";
const wideShell =
  "pl-64 [--content-start:16rem] has-[[data-undo]]:pb-[calc(var(--safe-area-bottom)+5rem)]";

const moduleScreenKeys: Record<AppModule, (props: HomeProps) => string> = {
  feed: () => "feed",
  tasks: ({ tasks }) => tasks.screenKey(),
  pet: ({ pet }) => pet.screenKey(),
  goals: ({ goals }) => goals.screenKey(),
  albums: ({ albums }) => albums.screenKey(),
  recipes: ({ recipes }) => recipes.screenKey(),
};

function screenKeyOf(props: HomeProps, screen: Screen): string {
  return screen.kind === "module"
    ? `${screen.module}:${screen.petId ?? ""}:${moduleScreenKeys[screen.module](props)}`
    : screen.kind;
}

// A new screen takes focus to its heading, so a screen reader announces where the Member is.
export const Home = reatomComponent((props: HomeProps) => {
  const screenKey = screenKeyOf(props, props.navigation.screen());

  useEffect(() => {
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }, [screenKey]);

  return (
    <main
      className={cn(
        "min-h-svh overflow-x-clip bg-page pb-safe-bottom",
        props.isWide() ? wideShell : narrowShell,
      )}
    >
      {screenOf(props)}
    </main>
  );
}, "Home");

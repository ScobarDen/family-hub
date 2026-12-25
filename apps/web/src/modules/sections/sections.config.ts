import {
  CircleCheckBig,
  CookingPot,
  Images,
  Newspaper,
  PawPrint,
  PiggyBank,
  type LucideIcon,
} from "lucide-react";

import type { AppModule } from "@family-hub/contract";

import type { NavigationTab } from "./sections.types.ts";

export const sectionTitles: Record<AppModule, string> = {
  feed: "Лента",
  tasks: "Дела",
  pet: "Питомцы",
  goals: "Цели",
  albums: "Альбомы",
  recipes: "Рецепты",
};

export const sectionIcons: Record<AppModule, LucideIcon> = {
  feed: Newspaper,
  tasks: CircleCheckBig,
  pet: PawPrint,
  goals: PiggyBank,
  albums: Images,
  recipes: CookingPot,
};

const filledHeaders = {
  today: "#ff6bb0",
  feed: "#7db2ff",
  tasks: "#5fd98a",
  pet: "#ff9f4a",
  goals: "#b79bff",
  albums: "#35d0d6",
  recipes: "#ffd43b",
};

type ScreenColors = { page: string; headers: Record<NavigationTab, string> };

export const neoBrutalismColors: Record<"light" | "dark", ScreenColors> = {
  light: {
    page: "#e9e7f8",
    headers: { ...filledHeaders, sections: "#ffffff", profile: "#ffffff" },
  },
  dark: {
    page: "#2e2a3d",
    headers: { ...filledHeaders, sections: "#413c55", profile: "#413c55" },
  },
};

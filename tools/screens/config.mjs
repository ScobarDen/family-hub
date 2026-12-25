// Extend here: palettes, custom themes, appearances, viewports.
const iosLight = {
  bg_color: "#ffffff",
  secondary_bg_color: "#efeff4",
  section_bg_color: "#ffffff",
  header_bg_color: "#f8f8f8",
  bottom_bar_bg_color: "#f2f2f2",
  text_color: "#000000",
  hint_color: "#8e8e93",
  link_color: "#007aff",
  button_color: "#007aff",
  button_text_color: "#ffffff",
  accent_text_color: "#007aff",
  section_header_text_color: "#6d6d72",
  subtitle_text_color: "#8e8e93",
  destructive_text_color: "#ff3b30",
  section_separator_color: "#c8c7cc",
};
const iosDark = {
  ...iosLight,
  bg_color: "#1c1c1d",
  secondary_bg_color: "#000000",
  section_bg_color: "#1c1c1d",
  header_bg_color: "#1a1a1a",
  bottom_bar_bg_color: "#1d1d1d",
  text_color: "#ffffff",
  hint_color: "#98989e",
  link_color: "#3e88f7",
  button_color: "#3e88f7",
  accent_text_color: "#3e88f7",
  destructive_text_color: "#eb5545",
  section_separator_color: "#3d3d40",
};
const androidLight = {
  bg_color: "#ffffff",
  secondary_bg_color: "#f0f0f0",
  section_bg_color: "#ffffff",
  header_bg_color: "#527da3",
  bottom_bar_bg_color: "#f0f0f0",
  text_color: "#222222",
  hint_color: "#a8a8a8",
  link_color: "#2678b6",
  button_color: "#50a8eb",
  button_text_color: "#ffffff",
  accent_text_color: "#1c93e3",
  section_header_text_color: "#3a95d5",
  subtitle_text_color: "#82868a",
  destructive_text_color: "#cc2929",
  section_separator_color: "#d9d9d9",
};
const androidDark = {
  ...androidLight,
  bg_color: "#212d3b",
  secondary_bg_color: "#151e27",
  section_bg_color: "#1d2733",
  header_bg_color: "#242d39",
  bottom_bar_bg_color: "#151e27",
  text_color: "#ffffff",
  hint_color: "#7d8b99",
  link_color: "#5eabe1",
  accent_text_color: "#64b5ef",
  destructive_text_color: "#ee686f",
  section_separator_color: "#0d1218",
};
export const themes = {
  ios: { light: iosLight, dark: iosDark },
  android: { light: androidLight, dark: androidDark },
  // --theme custom: colours no palette of ours has, so a leak is easy to see.
  custom: {
    light: {
      ...iosLight,
      bg_color: "#fff4d6",
      secondary_bg_color: "#ffe3a3",
      section_bg_color: "#fffaf0",
      text_color: "#3b2200",
      hint_color: "#a07840",
      link_color: "#b3006b",
      button_color: "#b3006b",
      accent_text_color: "#b3006b",
      section_separator_color: "#e0b060",
    },
    dark: {
      ...iosDark,
      bg_color: "#10261a",
      secondary_bg_color: "#081710",
      section_bg_color: "#163322",
      text_color: "#d8ffe6",
      hint_color: "#6fa384",
      link_color: "#ffb000",
      button_color: "#ffb000",
      button_text_color: "#1a1200",
      accent_text_color: "#ffb000",
      section_separator_color: "#24503a",
    },
  },
};

const iphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const pixel =
  "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36";
export const platforms = {
  ios: { isTelegram: true, platform: "ios", userAgent: iphone },
  android: { isTelegram: true, platform: "android", userAgent: pixel },
  installed: { isTelegram: false, platform: "ios", userAgent: iphone },
  "installed-android": { isTelegram: false, platform: "android", userAgent: pixel },
};

export const heights = { 320: 640, 390: 844, 1440: 900 };
export const wideFrom = 1024;

// localStorage the app reads its Appearance from. A worktree older than that ignores the key and
// wears the attribute set on <html>, so both kinds can be shot.
export const appearanceStorage = { "neo-brutalism": { "family-hub:appearance": "neo-brutalism" } };

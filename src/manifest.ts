import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

const PLUGIN_ID = "paperclip.lang.ru";
const PLUGIN_VERSION = "1.0.0";

const manifest: PaperclipPluginManifestV1 = {
  id: PLUGIN_ID,
  apiVersion: 1,
  version: PLUGIN_VERSION,
  displayName: "Russian Language Pack",
  description:
    "Russian language pack for Paperclip UI. Adds Russian language support.",
  author: "yaches",
  categories: ["ui"],
  capabilities: ["ui.action.register", "instance.settings.register"],
  entrypoints: {
    worker: "./dist/worker.js",
    ui: "./dist/ui",
  },
  ui: {
    slots: [
      {
        type: "globalToolbarButton",
        id: "lang-switcher",
        displayName: "Language",
        exportName: "LangSwitcher",
      },
      {
        type: "settingsPage",
        id: "lang-settings",
        displayName: "Language Pack",
        exportName: "LangSettingsPage",
      },
    ],
  },
};

export default manifest;

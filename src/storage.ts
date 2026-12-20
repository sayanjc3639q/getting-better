import { invoke } from "@tauri-apps/api/core";
import { AppStore, BrowserTab, NavSection, ProfileWorkspace, ToolPanelState } from "./types";

const LOCAL_STORAGE_KEY = "getting-better-store-v2";

export const FEATURE_CATALOG: {
  section: NavSection;
  title: string;
  description: string;
}[] = [
  { section: "overview", title: "Overview", description: "Workspace home & summary" },
  { section: "settings", title: "Settings", description: "Profile, appearance & local backup" },
];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getLastNDays(n: number): { iso: string; label: string; shortDay: string }[] {
  const days: { iso: string; label: string; shortDay: string }[] = [];
  const base = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    days.push({
      iso: `${y}-${m}-${d}`,
      label: dt.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      shortDay: dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
    });
  }
  return days;
}

export function calculateHabitStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  const today = getTodayISO();

  const cursor = new Date();
  if (!set.has(today)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (true) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, "0");
    const d = String(cursor.getDate()).padStart(2, "0");
    const iso = `${y}-${m}-${d}`;
    if (set.has(iso)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultPanels(): ToolPanelState[] {
  return [
    {
      id: "dashboard",
      title: "Dashboard",
      visible: false,
      mode: "dock-left",
      collapsed: false,
      x: 40,
      y: 110,
      width: 260,
      height: 240,
    },
    {
      id: "pomodoro",
      title: "Pomodoro",
      visible: false,
      mode: "dock-right",
      collapsed: false,
      x: 320,
      y: 110,
      width: 245,
      height: 220,
    },
    {
      id: "calendar",
      title: "Calendar",
      visible: false,
      mode: "dock-right",
      collapsed: false,
      x: 580,
      y: 110,
      width: 260,
      height: 270,
    },
    {
      id: "quick_notes",
      title: "Quick Notes",
      visible: false,
      mode: "floating",
      collapsed: false,
      x: 120,
      y: 220,
      width: 270,
      height: 220,
    },
    {
      id: "clipboard",
      title: "Clipboard",
      visible: false,
      mode: "floating",
      collapsed: false,
      x: 420,
      y: 240,
      width: 270,
      height: 240,
    },
  ];
}

export function createTab(section: NavSection, pinned = false): BrowserTab {
  if (section === "new_tab") {
    return {
      id: createId("tab"),
      section: "new_tab",
      title: "New Tab",
      pinned,
    };
  }
  if (section === "plugin_store") {
    return {
      id: createId("tab"),
      section: "plugin_store",
      title: "Plugins",
      pinned,
    };
  }
  const meta = FEATURE_CATALOG.find((f) => f.section === section);
  return {
    id: createId("tab"),
    section,
    title: meta?.title ?? section,
    pinned,
  };
}

export function createDefaultProfile(name = "Default Profile", id?: string): ProfileWorkspace {
  const today = getTodayISO();
  const yesterdayDt = new Date();
  yesterdayDt.setDate(yesterdayDt.getDate() - 1);
  const yesterday = `${yesterdayDt.getFullYear()}-${String(yesterdayDt.getMonth() + 1).padStart(2, "0")}-${String(yesterdayDt.getDate()).padStart(2, "0")}`;

  const overviewTab: BrowserTab = {
    id: createId("tab"),
    section: "overview",
    title: "Overview",
    pinned: true,
  };

  return {
    id: id ?? createId("prof"),
    name,
    theme: "light",
    startupTab: "overview",
    showHomeButton: true,
    showSidebar: false,
    sidebarPosition: "left",
    focusMinutesCompleted: 25,
    focusSessionsCompleted: 1,
    openTabs: [overviewTab],
    activeTabId: overviewTab.id,
    installedPlugins: [],
    leftDockWidth: 240,
    rightDockWidth: 250,
    panels: createDefaultPanels(),
    quickScratchpad: "Quick scratchpad — jot down anything fast...",
    clipboardItems: [
      {
        id: createId("clip"),
        text: "Welcome to Clipboard! Paste or save snippets for 1-click copy.",
        pinned: true,
        createdAt: new Date().toISOString(),
      },
    ],
    tasks: [
      {
        id: createId("task"),
        title: "Plan top 3 priorities for today",
        completed: false,
        priority: "high",
        category: "Personal",
        dueDate: today,
        createdAt: new Date().toISOString(),
      },
      {
        id: createId("task"),
        title: "Review weekly goals and milestones",
        completed: false,
        priority: "medium",
        category: "Work",
        dueDate: today,
        createdAt: new Date().toISOString(),
      },
    ],
    habits: [
      {
        id: createId("habit"),
        name: "Deep Focus Session (25m+)",
        category: "Work",
        targetPerWeek: 5,
        completedDates: [yesterday, today],
        createdAt: new Date().toISOString(),
      },
      {
        id: createId("habit"),
        name: "Drink 2L Water",
        category: "Health",
        targetPerWeek: 7,
        completedDates: [yesterday],
        createdAt: new Date().toISOString(),
      },
    ],
    goals: [
      {
        id: createId("goal"),
        title: "Build a consistent daily routine",
        description: "Establish morning planning, focused work blocks, and evening review.",
        category: "Personal",
        targetDate: "",
        milestones: [
          { id: createId("ms"), title: "Define 3 core daily habits", completed: true },
          { id: createId("ms"), title: "Complete 7-day habit streak", completed: false },
        ],
        createdAt: new Date().toISOString(),
      },
    ],
    notes: [
      {
        id: createId("note"),
        title: "Welcome to Getting Better",
        content:
          "Use the browser-style tabs above to open only the tools you need.\nPin tabs you use every day, or close tabs you don't need.\nSwitch profiles anytime from the top bar.",
        tag: "Guide",
        pinned: true,
        updatedAt: new Date().toISOString(),
      },
    ],
  };
}

export function createDefaultStore(): AppStore {
  const defaultProf = createDefaultProfile("Default", "prof_default");
  const workProf = createDefaultProfile("Work", "prof_work");
  return {
    version: 2,
    activeProfileId: defaultProf.id,
    profiles: [defaultProf, workProf],
  };
}

function normalizeProfile(p: ProfileWorkspace): ProfileWorkspace {
  const defaults = createDefaultPanels();
  const existing = Array.isArray(p.panels) ? p.panels : [];
  const mergedPanels = defaults.map(
    (def) => existing.find((ep) => ep.id === def.id) ?? def
  );
  return {
    ...p,
    startupTab: p.startupTab === "new_tab" ? "new_tab" : "overview",
    showHomeButton: typeof p.showHomeButton === "boolean" ? p.showHomeButton : true,
    showSidebar: typeof p.showSidebar === "boolean" ? p.showSidebar : false,
    sidebarPosition: p.sidebarPosition === "right" ? "right" : "left",
    leftDockWidth: typeof p.leftDockWidth === "number" ? p.leftDockWidth : 240,
    rightDockWidth: typeof p.rightDockWidth === "number" ? p.rightDockWidth : 250,
    panels: mergedPanels,
    quickScratchpad:
      typeof p.quickScratchpad === "string"
        ? p.quickScratchpad
        : "Quick scratchpad — jot down anything fast...",
    clipboardItems: Array.isArray(p.clipboardItems) ? p.clipboardItems : [],
  };
}

function normalizeStore(rawObj: unknown): AppStore {
  if (
    rawObj &&
    typeof rawObj === "object" &&
    "profiles" in rawObj &&
    Array.isArray((rawObj as AppStore).profiles) &&
    (rawObj as AppStore).profiles.length > 0
  ) {
    const typed = rawObj as AppStore;
    return {
      ...typed,
      profiles: typed.profiles.map(normalizeProfile),
    };
  }

  // Migrate v1 single-workspace format into v2 profile store
  if (rawObj && typeof rawObj === "object" && "tasks" in rawObj) {
    const legacy = rawObj as Partial<ProfileWorkspace>;
    const base = createDefaultProfile("Default", "prof_default");
    const migrated: ProfileWorkspace = {
      ...base,
      theme: "classic",
      focusMinutesCompleted: legacy.focusMinutesCompleted ?? base.focusMinutesCompleted,
      focusSessionsCompleted: legacy.focusSessionsCompleted ?? base.focusSessionsCompleted,
      tasks: Array.isArray(legacy.tasks) ? legacy.tasks : base.tasks,
      habits: Array.isArray(legacy.habits) ? legacy.habits : base.habits,
      goals: Array.isArray(legacy.goals) ? legacy.goals : base.goals,
      notes: Array.isArray(legacy.notes) ? legacy.notes : base.notes,
    };
    return {
      version: 2,
      activeProfileId: migrated.id,
      profiles: [migrated],
    };
  }

  return createDefaultStore();
}

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function loadAppStore(): Promise<AppStore> {
  if (isTauriRuntime()) {
    try {
      const raw = await invoke<string>("load_workspace_data");
      if (raw && raw.trim().length > 0) {
        return normalizeStore(JSON.parse(raw));
      }
      const initial = createDefaultStore();
      await invoke("save_workspace_data", { payload: JSON.stringify(initial, null, 2) });
      return initial;
    } catch {
      return createDefaultStore();
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return normalizeStore(JSON.parse(raw));
    }
  } catch {
    // ignore parse errors
  }
  const initial = createDefaultStore();
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

export async function saveAppStore(store: AppStore): Promise<void> {
  const payload = JSON.stringify(store, null, 2);
  if (isTauriRuntime()) {
    await invoke("save_workspace_data", { payload });
    return;
  }
  localStorage.setItem(LOCAL_STORAGE_KEY, payload);
}

export async function getStorageLocationLabel(): Promise<string> {
  if (isTauriRuntime()) {
    try {
      return await invoke<string>("get_data_path");
    } catch {
      return "OS App Data Directory";
    }
  }
  return "Browser LocalStorage (Web Preview)";
}

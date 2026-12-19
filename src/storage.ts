import { invoke } from "@tauri-apps/api/core";
import { AppStore, BrowserTab, NavSection, ProfileWorkspace } from "./types";

const LOCAL_STORAGE_KEY = "getting-better-store-v2";

export const FEATURE_CATALOG: {
  section: NavSection;
  title: string;
  description: string;
}[] = [
  { section: "overview", title: "Overview", description: "Daily summary & quick capture" },
  { section: "tasks", title: "Tasks", description: "To-do list, priorities & due dates" },
  { section: "habits", title: "Habits", description: "Daily habits & 7-day streak grid" },
  { section: "goals", title: "Goals", description: "Long-term goals & milestones" },
  { section: "notes", title: "Notes", description: "Notes, specs & daily journal" },
  { section: "focus", title: "Focus Timer", description: "Pomodoro focus & break timer" },
  { section: "settings", title: "Settings", description: "Profile, theme & JSON backup" },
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

export function createTab(section: NavSection, pinned = false): BrowserTab {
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
  const tasksTab: BrowserTab = {
    id: createId("tab"),
    section: "tasks",
    title: "Tasks",
    pinned: false,
  };

  return {
    id: id ?? createId("prof"),
    name,
    theme: "classic",
    focusMinutesCompleted: 25,
    focusSessionsCompleted: 1,
    openTabs: [overviewTab, tasksTab],
    activeTabId: overviewTab.id,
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

function normalizeStore(rawObj: unknown): AppStore {
  if (
    rawObj &&
    typeof rawObj === "object" &&
    "profiles" in rawObj &&
    Array.isArray((rawObj as AppStore).profiles) &&
    (rawObj as AppStore).profiles.length > 0
  ) {
    return rawObj as AppStore;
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

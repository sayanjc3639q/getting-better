export type NavSection =
  | "new_tab"
  | "tasks"
  | "task_sheet"
  | "habits"
  | "goals"
  | "notes"
  | "focus"
  | "settings"
  | "file_viewer"
  | "plugin_store"
  | "calendar"
  | "calendar_create"
  | "tasks_create"
  | "expense"
  | "expense_create";

export type StartupTabMode = "new_tab";

export type Priority = "low" | "medium" | "high";
export type ThemeMode = "classic" | "dark" | "light" | "windows10" | "macos" | "ubuntu";

export type PanelId = "dashboard" | "pomodoro" | "calendar" | "quick_notes" | "clipboard";
export type PanelDockMode = "dock-left" | "dock-right" | "floating";

export interface ToolPanelState {
  id: PanelId;
  title: string;
  visible: boolean;
  mode: PanelDockMode;
  collapsed: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ClipboardItem {
  id: string;
  text: string;
  pinned: boolean;
  createdAt: string;
}

export interface BrowserTab {
  id: string;
  section: NavSection;
  title: string;
  pinned: boolean;
  hibernated?: boolean;
  createKind?: CalendarEventKind;
  createTaskCategory?: string;
  createExpenseKind?: ExpenseKind;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  category: string;
  dueDate: string; // YYYY-MM-DD or ""
  createdAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  category: string;
  targetPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD[]
  createdAt: string;
}

export type ExpenseKind =
  | "income"
  | "expenses"
  | "subscription"
  | "billing"
  | "lending"
  | "borrow";

export interface ExpenseEntry {
  id: string;
  title: string;
  kind: ExpenseKind;
  amount: number;
  date: string;
  description?: string;
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  description: string;
  category: string;
  targetDate: string;
  milestones: Milestone[];
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  tag: string;
  pinned: boolean;
  updatedAt: string;
}

export type CalendarEventKind = "task" | "meeting" | "important_date" | "deadline";

export interface CalendarEvent {
  id: string;
  title: string;
  kind: CalendarEventKind;
  date: string; // YYYY-MM-DD
  time?: string;
  description?: string;
  location?: string;
  priority?: "low" | "normal" | "high";
  reminder?: "none" | "15m" | "1h" | "1d";
}

export interface PluginConfig {
  id: string;
  integrateWithSystem: boolean;
  addToCreateMenu: boolean;
  syncWithInbuiltCalendar: boolean;
  disabled?: boolean;
}

export interface ProfileWorkspace {
  id: string;
  name: string;
  theme: ThemeMode;
  startupTab: StartupTabMode;
  showHomeButton: boolean;
  showSidebar: boolean;
  sidebarPosition: "left" | "right";
  focusMinutesCompleted: number;
  focusSessionsCompleted: number;
  openTabs: BrowserTab[];
  activeTabId: string;
  splitTabId?: string;
  installedPlugins?: string[];
  pluginConfigs?: Record<string, PluginConfig>;
  calendarEvents?: CalendarEvent[];
  expenseEntries?: ExpenseEntry[];
  leftDockWidth: number;
  rightDockWidth: number;
  panels: ToolPanelState[];
  quickScratchpad: string;
  clipboardItems: ClipboardItem[];
  tasks: TaskItem[];
  habits: HabitItem[];
  goals: GoalItem[];
  notes: NoteItem[];
}

export interface AppStore {
  version: number;
  activeProfileId: string;
  profiles: ProfileWorkspace[];
}

// Kept for backward compatibility with single-workspace JSON import/export
export type WorkspaceData = ProfileWorkspace;

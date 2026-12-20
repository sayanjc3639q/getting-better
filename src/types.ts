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
  | "calendar";

export type StartupTabMode = "new_tab";

export type Priority = "low" | "medium" | "high";
export type ThemeMode = "classic" | "dark" | "light";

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
}

export interface TaskItem {
  id: string;
  title: string;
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
}

export interface PluginConfig {
  id: string;
  integrateWithSystem: boolean;
  addToCreateMenu: boolean;
  syncWithInbuiltCalendar: boolean;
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

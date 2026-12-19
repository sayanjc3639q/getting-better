export type NavSection =
  | "overview"
  | "tasks"
  | "habits"
  | "goals"
  | "notes"
  | "focus"
  | "settings";

export type Priority = "low" | "medium" | "high";
export type ThemeMode = "classic" | "dark" | "light";

export interface BrowserTab {
  id: string;
  section: NavSection;
  title: string;
  pinned: boolean;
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

export interface ProfileWorkspace {
  id: string;
  name: string;
  theme: ThemeMode;
  focusMinutesCompleted: number;
  focusSessionsCompleted: number;
  openTabs: BrowserTab[];
  activeTabId: string;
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

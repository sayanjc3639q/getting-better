import { useCallback, useEffect, useState } from "react";
import { MenuBar } from "./components/MenuBar";
import { TabStrip } from "./components/TabStrip";
import { OverviewView } from "./components/OverviewView";
import { TasksView } from "./components/TasksView";
import { HabitsView } from "./components/HabitsView";
import { GoalsView } from "./components/GoalsView";
import { NotesView } from "./components/NotesView";
import { FocusView } from "./components/FocusView";
import { SettingsView } from "./components/SettingsView";
import {
  FEATURE_CATALOG,
  createDefaultProfile,
  createId,
  createTab,
  getTodayISO,
  loadAppStore,
  saveAppStore,
} from "./storage";
import {
  AppStore,
  NavSection,
  NoteItem,
  Priority,
  ProfileWorkspace,
  ThemeMode,
} from "./types";
import "./App.css";

const SECTION_SHORTCUTS: Record<string, NavSection> = {
  "1": "overview",
  "2": "tasks",
  "3": "habits",
  "4": "goals",
  "5": "notes",
  "6": "focus",
  "7": "settings",
};

export function App() {
  const [store, setStore] = useState<AppStore | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [newProfileModalOpen, setNewProfileModalOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [statusMessage, setStatusMessage] = useState("Ready");

  useEffect(() => {
    loadAppStore().then(setStore);
  }, []);

  useEffect(() => {
    if (!store) return;
    const timer = window.setTimeout(() => {
      saveAppStore(store).catch((err) => console.error("Failed to save store:", err));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [store]);

  const activeProfile: ProfileWorkspace | null = store
    ? store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0]
    : null;

  useEffect(() => {
    if (!activeProfile) return;
    document.documentElement.setAttribute("data-theme", activeProfile.theme);
  }, [activeProfile?.theme]);

  const updateActiveProfile = useCallback(
    (updater: (prev: ProfileWorkspace) => ProfileWorkspace) => {
      setStore((prev) => {
        if (!prev) return prev;
        const targetId =
          prev.profiles.find((p) => p.id === prev.activeProfileId)?.id ??
          prev.profiles[0]?.id;
        return {
          ...prev,
          profiles: prev.profiles.map((p) => (p.id === targetId ? updater(p) : p)),
        };
      });
    },
    []
  );

  const openOrFocusTab = useCallback(
    (section: NavSection) => {
      updateActiveProfile((prev) => {
        const existing = prev.openTabs.find((t) => t.section === section);
        if (existing) {
          return { ...prev, activeTabId: existing.id };
        }
        const nextTab = createTab(section, false);
        return {
          ...prev,
          openTabs: [...prev.openTabs, nextTab],
          activeTabId: nextTab.id,
        };
      });
      setStatusMessage(`Opened ${section}`);
    },
    [updateActiveProfile]
  );

  const closeTab = useCallback(
    (tabId: string) => {
      updateActiveProfile((prev) => {
        const target = prev.openTabs.find((t) => t.id === tabId);
        if (!target || target.pinned) return prev;
        const remaining = prev.openTabs.filter((t) => t.id !== tabId);
        let nextActive = prev.activeTabId;
        if (prev.activeTabId === tabId) {
          nextActive = remaining[remaining.length - 1]?.id ?? "";
        }
        return {
          ...prev,
          openTabs: remaining,
          activeTabId: nextActive,
        };
      });
    },
    [updateActiveProfile]
  );

  const togglePinTab = useCallback(
    (tabId: string) => {
      updateActiveProfile((prev) => ({
        ...prev,
        openTabs: prev.openTabs.map((t) =>
          t.id === tabId ? { ...t, pinned: !t.pinned } : t
        ),
      }));
    },
    [updateActiveProfile]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && SECTION_SHORTCUTS[e.key]) {
        e.preventDefault();
        openOrFocusTab(SECTION_SHORTCUTS[e.key]);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "w") {
        if (activeProfile?.activeTabId) {
          e.preventDefault();
          closeTab(activeProfile.activeTabId);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openOrFocusTab, closeTab, activeProfile?.activeTabId]);

  const handleCompleteSession = useCallback(
    (minutes: number) => {
      updateActiveProfile((prev) => ({
        ...prev,
        focusSessionsCompleted: prev.focusSessionsCompleted + 1,
        focusMinutesCompleted: prev.focusMinutesCompleted + minutes,
      }));
      setStatusMessage(`Logged ${minutes}m focus session`);
    },
    [updateActiveProfile]
  );

  if (!store || !activeProfile) {
    return (
      <div className="loading-screen">
        <div>Loading Getting Better...</div>
      </div>
    );
  }

  const today = getTodayISO();
  const activeTab =
    activeProfile.openTabs.find((t) => t.id === activeProfile.activeTabId) ??
    activeProfile.openTabs[0] ??
    null;

  const handleCreateProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    const created = createDefaultProfile(trimmed);
    setStore((prev) =>
      prev
        ? {
            ...prev,
            activeProfileId: created.id,
            profiles: [...prev.profiles, created],
          }
        : prev
    );
    setNewProfileName("");
    setNewProfileModalOpen(false);
    setStatusMessage(`Switched to new profile "${trimmed}"`);
  };

  const handleDeleteCurrentProfile = () => {
    if (store.profiles.length <= 1) return;
    setStore((prev) => {
      if (!prev || prev.profiles.length <= 1) return prev;
      const remaining = prev.profiles.filter((p) => p.id !== activeProfile.id);
      return {
        ...prev,
        activeProfileId: remaining[0].id,
        profiles: remaining,
      };
    });
    setStatusMessage(`Deleted profile "${activeProfile.name}"`);
  };

  const handleExportActiveProfile = () => {
    const blob = new Blob([JSON.stringify(activeProfile, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `getting-better-${activeProfile.name.toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported profile backup");
  };

  const addTask = (
    title: string,
    priority: Priority = "medium",
    category = "Personal",
    dueDate = today
  ) => {
    updateActiveProfile((prev) => ({
      ...prev,
      tasks: [
        {
          id: createId("task"),
          title,
          completed: false,
          priority,
          category,
          dueDate,
          createdAt: new Date().toISOString(),
        },
        ...prev.tasks,
      ],
    }));
    setStatusMessage("Task added");
  };

  const toggleTask = (id: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const deleteTask = (id: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const addHabit = (name: string, category: string, targetPerWeek: number) => {
    updateActiveProfile((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: createId("habit"),
          name,
          category,
          targetPerWeek,
          completedDates: [],
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  const toggleHabitDate = (id: string, isoDate: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const exists = h.completedDates.includes(isoDate);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== isoDate)
            : [...h.completedDates, isoDate],
        };
      }),
    }));
  };

  const deleteHabit = (id: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  };

  const addGoal = (
    title: string,
    description: string,
    category: string,
    targetDate: string
  ) => {
    updateActiveProfile((prev) => ({
      ...prev,
      goals: [
        {
          id: createId("goal"),
          title,
          description,
          category,
          targetDate,
          milestones: [],
          createdAt: new Date().toISOString(),
        },
        ...prev.goals,
      ],
    }));
  };

  const deleteGoal = (id: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  };

  const addMilestone = (goalId: string, title: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: [
                ...g.milestones,
                { id: createId("ms"), title, completed: false },
              ],
            }
          : g
      ),
    }));
  };

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: g.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
          : g
      ),
    }));
  };

  const addNote = (): string => {
    const id = createId("note");
    const nextNote: NoteItem = {
      id,
      title: "Untitled Note",
      content: "",
      tag: "General",
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    updateActiveProfile((prev) => ({
      ...prev,
      notes: [nextNote, ...prev.notes],
    }));
    return id;
  };

  const updateNote = (id: string, patch: Partial<NoteItem>) => {
    updateActiveProfile((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      ),
    }));
  };

  const deleteNote = (id: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  };

  return (
    <div className="win-app-frame">
      <MenuBar
        profiles={store.profiles}
        activeProfile={activeProfile}
        onSelectProfile={(id) => {
          setStore((prev) => (prev ? { ...prev, activeProfileId: id } : prev));
          const p = store.profiles.find((prof) => prof.id === id);
          if (p) setStatusMessage(`Switched to profile "${p.name}"`);
        }}
        onCreateProfile={() => setNewProfileModalOpen(true)}
        onOpenTab={openOrFocusTab}
        onCloseActiveTab={() => {
          if (activeTab) closeTab(activeTab.id);
        }}
        onTogglePinActiveTab={() => {
          if (activeTab) togglePinTab(activeTab.id);
        }}
        onCloseUnpinnedTabs={() =>
          updateActiveProfile((prev) => {
            const pinned = prev.openTabs.filter((t) => t.pinned);
            return {
              ...prev,
              openTabs: pinned,
              activeTabId: pinned[0]?.id ?? "",
            };
          })
        }
        onChangeTheme={(theme: ThemeMode) =>
          updateActiveProfile((prev) => ({ ...prev, theme }))
        }
        onExportBackup={handleExportActiveProfile}
        onQuickNewNote={() => {
          addNote();
          openOrFocusTab("notes");
        }}
        onOpenAbout={() => setAboutOpen(true)}
      />

      <TabStrip
        tabs={activeProfile.openTabs}
        activeTabId={activeTab?.id ?? ""}
        onSelectTab={(tabId) =>
          updateActiveProfile((prev) => ({ ...prev, activeTabId: tabId }))
        }
        onCloseTab={closeTab}
        onTogglePinTab={togglePinTab}
        onOpenSectionTab={openOrFocusTab}
        onCloseOtherUnpinned={(keepTabId) =>
          updateActiveProfile((prev) => ({
            ...prev,
            openTabs: prev.openTabs.filter((t) => t.pinned || t.id === keepTabId),
            activeTabId: keepTabId,
          }))
        }
      />

      <main className="win-workspace-body">
        {!activeTab && (
          <div className="view-container">
            <div className="panel start-page">
              <h2>No Tabs Open</h2>
              <p className="muted-text">
                Open only the features you need right now, or pin your daily tabs to keep them ready.
              </p>
              <div className="launcher-grid">
                {FEATURE_CATALOG.map((item) => (
                  <button
                    key={item.section}
                    type="button"
                    className="launcher-btn"
                    onClick={() => openOrFocusTab(item.section)}
                  >
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab?.section === "overview" && (
          <OverviewView
            tasks={activeProfile.tasks}
            habits={activeProfile.habits}
            goals={activeProfile.goals}
            focusSessionsCompleted={activeProfile.focusSessionsCompleted}
            focusMinutesCompleted={activeProfile.focusMinutesCompleted}
            onQuickAddTask={(title) => addTask(title, "medium", "Personal", today)}
            onToggleTask={toggleTask}
            onToggleHabitToday={(id) => toggleHabitDate(id, today)}
            onNavigate={openOrFocusTab}
          />
        )}

        {activeTab?.section === "tasks" && (
          <TasksView
            tasks={activeProfile.tasks}
            onAddTask={addTask}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
          />
        )}

        {activeTab?.section === "habits" && (
          <HabitsView
            habits={activeProfile.habits}
            onAddHabit={addHabit}
            onToggleHabitDate={toggleHabitDate}
            onDeleteHabit={deleteHabit}
          />
        )}

        {activeTab?.section === "goals" && (
          <GoalsView
            goals={activeProfile.goals}
            onAddGoal={addGoal}
            onDeleteGoal={deleteGoal}
            onAddMilestone={addMilestone}
            onToggleMilestone={toggleMilestone}
          />
        )}

        {activeTab?.section === "notes" && (
          <NotesView
            notes={activeProfile.notes}
            onAddNote={addNote}
            onUpdateNote={updateNote}
            onDeleteNote={deleteNote}
          />
        )}

        {activeTab?.section === "focus" && (
          <FocusView
            tasks={activeProfile.tasks}
            focusSessionsCompleted={activeProfile.focusSessionsCompleted}
            focusMinutesCompleted={activeProfile.focusMinutesCompleted}
            onCompleteSession={handleCompleteSession}
          />
        )}

        {activeTab?.section === "settings" && (
          <SettingsView
            profile={activeProfile}
            profilesCount={store.profiles.length}
            onRenameProfile={(name) =>
              updateActiveProfile((prev) => ({ ...prev, name }))
            }
            onCreateProfile={() => setNewProfileModalOpen(true)}
            onDeleteProfile={handleDeleteCurrentProfile}
            onChangeTheme={(theme) =>
              updateActiveProfile((prev) => ({ ...prev, theme }))
            }
            onImportData={(next) =>
              updateActiveProfile((prev) => ({
                ...next,
                id: prev.id,
                name: prev.name,
              }))
            }
            onResetWorkspace={() =>
              updateActiveProfile((prev) =>
                createDefaultProfile(prev.name, prev.id)
              )
            }
          />
        )}
      </main>

      <footer className="win-statusbar">
        <div className="status-pane status-main">{statusMessage}</div>
        <div className="status-pane">Profile: {activeProfile.name}</div>
        <div className="status-pane">
          Tabs: {activeProfile.openTabs.length} (
          {activeProfile.openTabs.filter((t) => t.pinned).length} pinned)
        </div>
        <div className="status-pane">Ctrl+1..7 Open Tab &middot; Ctrl+W Close</div>
      </footer>

      {newProfileModalOpen && (
        <div className="win-modal-backdrop" onClick={() => setNewProfileModalOpen(false)}>
          <form
            className="win-dialog"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateProfileSubmit}
          >
            <div className="win-dialog-titlebar">New Settings Profile</div>
            <div className="win-dialog-body">
              <label htmlFor="new-prof-name">Profile Name:</label>
              <input
                id="new-prof-name"
                type="text"
                autoFocus
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="e.g., Work, Personal, Study"
              />
            </div>
            <div className="win-dialog-actions">
              <button type="submit" className="btn-primary">
                Create Profile
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setNewProfileModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {aboutOpen && (
        <div className="win-modal-backdrop" onClick={() => setAboutOpen(false)}>
          <div className="win-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="win-dialog-titlebar">About Getting Better</div>
            <div className="win-dialog-body">
              <strong>Getting Better v0.1.0</strong>
              <p className="muted-text">
                Cross-platform personal management workspace with classic Windows 2006-2007 UI,
                settings profiles, and pinnable browser-style feature tabs.
              </p>
            </div>
            <div className="win-dialog-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setAboutOpen(false)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

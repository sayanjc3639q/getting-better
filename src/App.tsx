import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { MenuBar, CreateEntityType } from "./components/MenuBar";
import { TabStrip } from "./components/TabStrip";
import { BrowserSearchBar } from "./components/BrowserSearchBar";
import { ToolPanelWindow } from "./components/DockablePanels";
import { FileViewer, OpenedFileData } from "./components/FileViewer";
import { PluginStoreView } from "./components/PluginStoreView";
import { CalendarView } from "../plugins/calendar/CalendarView";
import { CalendarCreateView } from "../plugins/calendar/CalendarCreateView";
import { TasksPluginView } from "../plugins/tasks/TasksPluginView";
import { TaskCreateView } from "../plugins/tasks/TaskCreateView";
import { ExpenseView } from "../plugins/expense/ExpenseView";
import { ExpenseCreateView } from "../plugins/expense/ExpenseCreateView";
import { NewTabView } from "./components/NewTabView";
import { SettingsView } from "./components/SettingsView";
import {
  FEATURE_CATALOG,
  createDefaultPanels,
  createDefaultProfile,
  createId,
  createTab,
  getTodayISO,
  loadAppStore,
  saveAppStore,
} from "./storage";
import {
  AppStore,
  CalendarEventKind,
  ExpenseKind,
  NavSection,
  NoteItem,
  PanelDockMode,
  PanelId,
  Priority,
  ProfileWorkspace,
  ThemeMode,
  ToolPanelState,
} from "./types";
import "./App.css";

const SECTION_SHORTCUTS: Record<string, NavSection> = {
  "1": "new_tab",
  "2": "settings",
};

export function App() {
  const [store, setStore] = useState<AppStore | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [newProfileModalOpen, setNewProfileModalOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [createKind, setCreateKind] = useState<CreateEntityType | null>(null);
  const [createTitle, setCreateTitle] = useState("");
  const [createCategory, setCreateCategory] = useState("Personal");
  const [createPriority, setCreatePriority] = useState<Priority>("medium");
  const [createDueDate, setCreateDueDate] = useState(getTodayISO());
  const [statusMessage, setStatusMessage] = useState("Ready");
  const [performanceMode, setPerformanceMode] = useState(false);
  const calendarInitialKind: CalendarEventKind = "task";
  const taskInitialCategory = "Personal";
  const [refreshNonce, setRefreshNonce] = useState<Record<string, number>>({});
  const [appContextMenu, setAppContextMenu] = useState<{
    x: number;
    y: number;
    isEditable: boolean;
    hasSelection: boolean;
  } | null>(null);
  const [openedFiles, setOpenedFiles] = useState<Record<string, OpenedFileData>>({});
  const [pendingPathChange, setPendingPathChange] = useState<{
    tabId: string;
    path: string;
    fromKind: string;
    toKind: string;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [panelOrder, setPanelOrder] = useState<PanelId[]>([
    "dashboard",
    "pomodoro",
    "calendar",
    "quick_notes",
    "clipboard",
  ]);
  const [dockDropHint, setDockDropHint] = useState<"left" | "right" | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    loadAppStore().then((loaded) => {
      const prof =
        loaded.profiles.find((p) => p.id === loaded.activeProfileId) ??
        loaded.profiles[0];
      if (prof) {
        const targetSection: NavSection = "new_tab";
        const existing = prof.openTabs.find((t) => t.section === targetSection);
        if (existing) {
          prof.activeTabId = existing.id;
        } else {
          const created = createTab(targetSection, false);
          prof.openTabs = [...prof.openTabs, created];
          prof.activeTabId = created.id;
        }
      }
      setStore(loaded);
    });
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
    if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
      invoke("set_glass_effect", {
        enabled: activeProfile.theme === "macos",
      }).catch(() => {});
    }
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
        const active = prev.openTabs.find((t) => t.id === prev.activeTabId);
        if (active && active.section === "new_tab") {
          const meta = FEATURE_CATALOG.find((f) => f.section === section);
          const title =
            section === "plugin_store" ? "Plugins" : meta?.title ?? section;
          return {
            ...prev,
            openTabs: prev.openTabs.map((t) =>
              t.id === active.id ? { ...t, section, title } : t
            ),
          };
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

  const updatePanel = useCallback(
    (panelId: PanelId, patch: Partial<ToolPanelState>) => {
      updateActiveProfile((prev) => ({
        ...prev,
        panels: prev.panels.map((p) => (p.id === panelId ? { ...p, ...patch } : p)),
      }));
    },
    [updateActiveProfile]
  );

  const focusPanel = useCallback((panelId: PanelId) => {
    setPanelOrder((prev) => [...prev.filter((id) => id !== panelId), panelId]);
  }, []);

  const togglePanelVisible = useCallback(
    (panelId: PanelId) => {
      updateActiveProfile((prev) => ({
        ...prev,
        panels: prev.panels.map((p) =>
          p.id === panelId ? { ...p, visible: !p.visible } : p
        ),
      }));
      focusPanel(panelId);
    },
    [updateActiveProfile, focusPanel]
  );

  const arrangePanels = useCallback(
    (action: PanelDockMode | "hide_all" | "reset") => {
      updateActiveProfile((prev) => {
        if (action === "reset") {
          return {
            ...prev,
            leftDockWidth: 240,
            rightDockWidth: 250,
            panels: createDefaultPanels(),
          };
        }
        if (action === "hide_all") {
          return {
            ...prev,
            panels: prev.panels.map((p) => ({ ...p, visible: false })),
          };
        }
        return {
          ...prev,
          panels: prev.panels.map((p) =>
            p.visible ? { ...p, mode: action, collapsed: false } : p
          ),
        };
      });
    },
    [updateActiveProfile]
  );

  const startDockResize = (side: "left" | "right", e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth =
      side === "left" ? activeProfile?.leftDockWidth ?? 240 : activeProfile?.rightDockWidth ?? 250;

    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX;
      const nextWidth =
        side === "left"
          ? Math.min(420, Math.max(185, startWidth + delta))
          : Math.min(420, Math.max(185, startWidth - delta));
      updateActiveProfile((prev) =>
        side === "left"
          ? { ...prev, leftDockWidth: nextWidth }
          : { ...prev, rightDockWidth: nextWidth }
      );
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  useEffect(() => {
    const closeMenu = () => setAppContextMenu(null);
    window.addEventListener("mousedown", closeMenu);
    return () => window.removeEventListener("mousedown", closeMenu);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && SECTION_SHORTCUTS[e.key]) {
        e.preventDefault();
        openOrFocusTab(SECTION_SHORTCUTS[e.key]);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "t") {
        e.preventDefault();
        openOrFocusTab("task_sheet");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        importInputRef.current?.click();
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
  const detectKindFromName = (name: string, mime = ""): OpenedFileData["kind"] => {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico"].includes(ext)) {
      return "image";
    }
    if (mime.startsWith("video/") || ["mp4", "webm", "ogg", "mov", "mkv"].includes(ext)) {
      return "video";
    }
    if (mime.startsWith("audio/") || ["mp3", "wav", "m4a", "flac", "aac"].includes(ext)) {
      return "audio";
    }
    if (mime === "application/pdf" || ext === "pdf") {
      return "pdf";
    }
    if (
      mime.startsWith("text/") ||
      [
        "txt", "md", "json", "ts", "tsx", "js", "jsx", "css", "html",
        "rs", "py", "java", "c", "cpp", "h", "go", "yaml", "yml",
        "toml", "xml", "csv", "log", "sh", "ps1", "sql", "env", "gitignore",
      ].includes(ext)
    ) {
      return "text";
    }
    return "binary";
  };

  const loadPathIntoTab = async (tabId: string, targetPath: string) => {
    try {
      const res = await invoke<{
        name: string;
        path: string;
        size: number;
        bytes: number[];
      }>("read_local_file", { path: targetPath });

      const kind = detectKindFromName(res.name);
      const u8 = new Uint8Array(res.bytes);
      const blob = new Blob([u8]);

      let nextData: OpenedFileData;
      if (kind === "text") {
        const text = new TextDecoder().decode(u8);
        nextData = { name: res.name, path: res.path, kind, text, size: res.size, mime: "text/plain" };
      } else if (kind !== "binary") {
        const url = URL.createObjectURL(blob);
        nextData = { name: res.name, path: res.path, kind, url, size: res.size, mime: "" };
      } else {
        nextData = { name: res.name, path: res.path, kind, size: res.size, mime: "" };
      }

      setOpenedFiles((prev) => ({ ...prev, [tabId]: nextData }));
      updateActiveProfile((prev) => ({
        ...prev,
        openTabs: prev.openTabs.map((t) =>
          t.id === tabId ? { ...t, title: res.name } : t
        ),
      }));
      setStatusMessage(`Loaded ${res.name}`);
    } catch (err) {
      setStatusMessage(String(err));
    }
  };

  const handleOmnibarFilePath = (targetPath: string) => {
    if (!activeTab || activeTab.section !== "file_viewer") return;
    const currentKind = openedFiles[activeTab.id]?.kind ?? "binary";
    const nextKind = detectKindFromName(targetPath);
    if (nextKind !== currentKind) {
      setPendingPathChange({
        tabId: activeTab.id,
        path: targetPath,
        fromKind: currentKind,
        toKind: nextKind,
      });
      return;
    }
    loadPathIntoTab(activeTab.id, targetPath);
  };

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

  return (
    <div
      className="win-app-frame"
      onContextMenu={(e) => {
        e.preventDefault();
        const target = e.target as HTMLElement;
        const isEditable =
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable;
        const hasSelection = Boolean(window.getSelection()?.toString());
        const x = Math.min(e.clientX, window.innerWidth - 230);
        const y = Math.min(e.clientY, window.innerHeight - 260);
        setAppContextMenu({ x, y, isEditable, hasSelection });
      }}
    >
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
        onOpenCalendarKind={(kind) => {
          const titleMap: Record<CalendarEventKind, string> = {
            important_date: "Dates",
            meeting: "Meetings",
            deadline: "Deadlines",
            task: "Tasks",
          };
          const tab = createTab("calendar_create", false);
          tab.title = `Calendar · ${titleMap[kind]}`;
          tab.createKind = kind;
          updateActiveProfile((prev) => {
            const active = prev.openTabs.find((t) => t.id === prev.activeTabId);
            if (active && active.section === "new_tab") {
              return {
                ...prev,
                openTabs: prev.openTabs.map((t) =>
                  t.id === active.id
                    ? { ...t, section: "calendar_create", title: tab.title, createKind: kind }
                    : t
                ),
              };
            }
            return {
              ...prev,
              openTabs: [...prev.openTabs, tab],
              activeTabId: tab.id,
            };
          });
          setStatusMessage(`Opened ${tab.title}`);
        }}
        onOpenTaskPreset={(category) => {
          const slug = category === "Personal" ? "new" : category.toLowerCase();
          const tab = createTab("tasks_create", false);
          tab.title = `Task · ${category === "Personal" ? "New" : category}`;
          tab.createTaskCategory = category;
          updateActiveProfile((prev) => {
            const active = prev.openTabs.find((t) => t.id === prev.activeTabId);
            if (active && active.section === "new_tab") {
              return {
                ...prev,
                openTabs: prev.openTabs.map((t) =>
                  t.id === active.id
                    ? { ...t, section: "tasks_create", title: tab.title, createTaskCategory: category }
                    : t
                ),
              };
            }
            return {
              ...prev,
              openTabs: [...prev.openTabs, tab],
              activeTabId: tab.id,
            };
          });
          setStatusMessage(`Opened system://plugin.tasks/create/${slug}`);
        }}
        onOpenExpenseKind={(kind) => {
          const labelMap: Record<ExpenseKind, string> = {
            income: "Income",
            expenses: "Expenses",
            subscription: "Subscription",
            billing: "Billing",
            lending: "Lending",
            borrow: "Borrow",
          };
          const tab = createTab("expense_create", false);
          tab.title = `Expense · ${labelMap[kind]}`;
          tab.createExpenseKind = kind;
          updateActiveProfile((prev) => {
            const active = prev.openTabs.find((t) => t.id === prev.activeTabId);
            if (active && active.section === "new_tab") {
              return {
                ...prev,
                openTabs: prev.openTabs.map((t) =>
                  t.id === active.id
                    ? { ...t, section: "expense_create", title: tab.title, createExpenseKind: kind }
                    : t
                ),
              };
            }
            return {
              ...prev,
              openTabs: [...prev.openTabs, tab],
              activeTabId: tab.id,
            };
          });
          setStatusMessage(`Opened system://plugin.expense/create/${kind}`);
        }}
        onTogglePinActiveTab={() => {
          if (activeTab) togglePinTab(activeTab.id);
        }}
        onTogglePanel={togglePanelVisible}
        onArrangePanels={arrangePanels}
        onChangeTheme={(theme: ThemeMode) =>
          updateActiveProfile((prev) => ({ ...prev, theme }))
        }
        onSaveNow={() => {
          if (store) {
            saveAppStore(store).catch((err) => console.error("Failed to save:", err));
            setStatusMessage("Workspace saved");
          }
        }}
        onImportBackup={() => {
          if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
            invoke<string | null>("pick_local_file")
              .then((pickedPath) => {
                if (!pickedPath) return;
                let targetTabId = "";
                updateActiveProfile((prev) => {
                  const active = prev.openTabs.find((t) => t.id === prev.activeTabId);
                  if (active && active.section === "new_tab") {
                    targetTabId = active.id;
                    return {
                      ...prev,
                      openTabs: prev.openTabs.map((t) =>
                        t.id === active.id ? { ...t, section: "file_viewer" } : t
                      ),
                    };
                  }
                  const tab = createTab("file_viewer", false);
                  targetTabId = tab.id;
                  return {
                    ...prev,
                    openTabs: [...prev.openTabs, tab],
                    activeTabId: tab.id,
                  };
                });
                if (targetTabId) {
                  loadPathIntoTab(targetTabId, pickedPath);
                }
              })
              .catch((err) => setStatusMessage(String(err)));
          } else {
            importInputRef.current?.click();
          }
        }}
        onExportBackup={handleExportActiveProfile}
        performanceMode={performanceMode}
        onTogglePerformanceMode={() => {
          setPerformanceMode((p) => {
            const next = !p;
            document.documentElement.classList.toggle("perf-mode", next);
            setStatusMessage(next ? "Performance Mode enabled" : "Performance Mode disabled");
            return next;
          });
        }}
        onOpenAbout={() => setAboutOpen(true)}
      />

      <input
        ref={importInputRef}
        type="file"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
          const mime = file.type || "";

          let kind: OpenedFileData["kind"] = "binary";
          if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico"].includes(ext)) {
            kind = "image";
          } else if (mime.startsWith("video/") || ["mp4", "webm", "ogg", "mov", "mkv"].includes(ext)) {
            kind = "video";
          } else if (mime.startsWith("audio/") || ["mp3", "wav", "m4a", "flac", "aac"].includes(ext)) {
            kind = "audio";
          } else if (mime === "application/pdf" || ext === "pdf") {
            kind = "pdf";
          } else if (
            mime.startsWith("text/") ||
            [
              "txt", "md", "json", "ts", "tsx", "js", "jsx", "css", "html",
              "rs", "py", "java", "c", "cpp", "h", "go", "yaml", "yml",
              "toml", "xml", "csv", "log", "sh", "ps1", "sql", "env", "gitignore",
            ].includes(ext)
          ) {
            kind = "text";
          }

          const tab = createTab("file_viewer", false);
          tab.title = file.name;
          const filePath =
            (file as File & { path?: string }).path ||
            file.webkitRelativePath ||
            `file:///${file.name}`;

          if (kind === "text") {
            const text = await file.text();
            setOpenedFiles((prev) => ({
              ...prev,
              [tab.id]: {
                name: file.name,
                path: filePath,
                kind,
                text,
                size: file.size,
                mime,
                lastModified: file.lastModified,
              },
            }));
          } else if (kind !== "binary") {
            const url = URL.createObjectURL(file);
            setOpenedFiles((prev) => ({
              ...prev,
              [tab.id]: {
                name: file.name,
                path: filePath,
                kind,
                url,
                size: file.size,
                mime,
                lastModified: file.lastModified,
              },
            }));
          } else {
            setOpenedFiles((prev) => ({
              ...prev,
              [tab.id]: {
                name: file.name,
                path: filePath,
                kind,
                size: file.size,
                mime,
                lastModified: file.lastModified,
              },
            }));
          }

          updateActiveProfile((prev) => ({
            ...prev,
            openTabs: [...prev.openTabs, tab],
            activeTabId: tab.id,
          }));
          setStatusMessage(`Opened ${file.name}`);
          e.target.value = "";
        }}
      />

      <TabStrip
        tabs={activeProfile.openTabs}
        activeTabId={activeTab?.id ?? ""}
        onSelectTab={(tabId) =>
          updateActiveProfile((prev) => ({
            ...prev,
            activeTabId: tabId,
            openTabs: prev.openTabs.map((t) =>
              t.id === tabId ? { ...t, hibernated: false } : t
            ),
          }))
        }
        onCloseTab={closeTab}
        onTogglePinTab={togglePinTab}
        onReorderTabs={(fromId, toId) => {
          updateActiveProfile((prev) => {
            const list = [...prev.openTabs];
            const fromIdx = list.findIndex((t) => t.id === fromId);
            const toIdx = list.findIndex((t) => t.id === toId);
            if (fromIdx === -1 || toIdx === -1) return prev;
            const [moved] = list.splice(fromIdx, 1);
            list.splice(toIdx, 0, moved);
            return { ...prev, openTabs: list };
          });
        }}
        onRefreshTab={(tabId) => {
          setRefreshNonce((prev) => ({
            ...prev,
            [tabId]: (prev[tabId] ?? 0) + 1,
          }));
          setStatusMessage("Refreshed tab");
        }}
        onDuplicateTab={(tabId) => {
          updateActiveProfile((prev) => {
            const src = prev.openTabs.find((t) => t.id === tabId);
            if (!src) return prev;
            const dup = createTab(src.section, false);
            dup.title = src.title;
            return {
              ...prev,
              openTabs: [...prev.openTabs, dup],
              activeTabId: dup.id,
            };
          });
          setStatusMessage("Duplicated tab");
        }}
        onOpenSplitTab={(tabId) => {
          updateActiveProfile((prev) => ({
            ...prev,
            splitTabId: prev.splitTabId === tabId ? undefined : tabId,
          }));
          setStatusMessage("Toggled split screen");
        }}
        onToggleHibernateTab={(tabId) => {
          updateActiveProfile((prev) => ({
            ...prev,
            openTabs: prev.openTabs.map((t) =>
              t.id === tabId ? { ...t, hibernated: !t.hibernated } : t
            ),
          }));
          setStatusMessage("Toggled tab hibernation");
        }}
        onOpenNewTab={() => {
          const nt = createTab("new_tab", false);
          updateActiveProfile((prev) => ({
            ...prev,
            openTabs: [...prev.openTabs, nt],
            activeTabId: nt.id,
          }));
        }}
        onCloseAllTabs={() => {
          updateActiveProfile((prev) => {
            const pinned = prev.openTabs.filter((t) => t.pinned);
            return {
              ...prev,
              openTabs: pinned,
              activeTabId: pinned[0]?.id ?? "",
              splitTabId: undefined,
            };
          });
          setStatusMessage("Closed all unpinned tabs");
        }}
      />

      <BrowserSearchBar
        activeSectionLabel={activeTab?.title ?? "start"}
        activeFilePath={
          activeTab?.section === "file_viewer"
            ? openedFiles[activeTab.id]?.path
            : activeTab?.section === "calendar"
            ? "system://plugin.calendar"
            : activeTab?.section === "calendar_create"
            ? `system://plugin.calendar/create/${
                activeTab.createKind === "important_date"
                  ? "dates"
                  : activeTab.createKind === "meeting"
                  ? "meetings"
                  : "deadlines"
              }`
            : activeTab?.section === "tasks"
            ? "system://plugin.tasks"
            : activeTab?.section === "tasks_create"
            ? `system://plugin.tasks/create/${
                activeTab.createTaskCategory === "Personal" || !activeTab.createTaskCategory
                  ? "new"
                  : activeTab.createTaskCategory.toLowerCase()
              }`
            : activeTab?.section === "expense"
            ? "system://plugin.expense"
            : activeTab?.section === "expense_create"
            ? `system://plugin.expense/create/${activeTab.createExpenseKind ?? "expenses"}`
            : undefined
        }
        showHomeButton={activeProfile.showHomeButton}
        onOpenFilePath={handleOmnibarFilePath}
        tasks={activeProfile.tasks}
        habits={activeProfile.habits}
        goals={activeProfile.goals}
        notes={activeProfile.notes}
        onNavigate={openOrFocusTab}
      />

      <div className="win-dock-stage" ref={stageRef}>
        {activeProfile.showSidebar && activeProfile.sidebarPosition === "left" && (
          <nav className="chrome-nav-sidebar left" aria-label="Sidebar">
            {FEATURE_CATALOG.map((item) => (
              <button
                key={item.section}
                type="button"
                className={`chrome-sidebar-item ${
                  activeTab?.section === item.section ? "active" : ""
                }`}
                onClick={() => openOrFocusTab(item.section)}
              >
                {item.title}
              </button>
            ))}
          </nav>
        )}

        {(activeProfile.panels.some((p) => p.visible && p.mode === "dock-left") ||
          dockDropHint === "left") && (
          <aside
            className={`ai-dock-column left ${dockDropHint === "left" ? "drop-active" : ""}`}
            style={{ width: activeProfile.leftDockWidth }}
          >
            <div className="ai-dock-scroll">
              {activeProfile.panels
                .filter((p) => p.visible && p.mode === "dock-left")
                .map((panel) => (
                  <ToolPanelWindow
                    key={panel.id}
                    panel={panel}
                    panelId={panel.id}
                    zIndex={10}
                    workspaceRef={stageRef}
                    tasks={activeProfile.tasks}
                    habits={activeProfile.habits}
                    goals={activeProfile.goals}
                    focusSessionsCompleted={activeProfile.focusSessionsCompleted}
                    focusMinutesCompleted={activeProfile.focusMinutesCompleted}
                    quickScratchpad={activeProfile.quickScratchpad}
                    clipboardItems={activeProfile.clipboardItems}
                    onToggleTask={toggleTask}
                    onCompleteFocusSession={handleCompleteSession}
                    onUpdateScratchpad={(text) =>
                      updateActiveProfile((prev) => ({ ...prev, quickScratchpad: text }))
                    }
                    onPromoteScratchpadToNote={() => {
                      const content = activeProfile.quickScratchpad.trim();
                      if (!content) return;
                      const id = addNote();
                      updateNote(id, {
                        title: `Quick Note (${today})`,
                        content,
                        tag: "Quick",
                      });
                      openOrFocusTab("notes");
                      setStatusMessage("Saved Quick Note to Notes tab");
                    }}
                    onAddClipboardItem={(text) =>
                      updateActiveProfile((prev) => ({
                        ...prev,
                        clipboardItems: [
                          {
                            id: createId("clip"),
                            text,
                            pinned: false,
                            createdAt: new Date().toISOString(),
                          },
                          ...prev.clipboardItems,
                        ],
                      }))
                    }
                    onTogglePinClipboard={(id) =>
                      updateActiveProfile((prev) => ({
                        ...prev,
                        clipboardItems: prev.clipboardItems.map((c) =>
                          c.id === id ? { ...c, pinned: !c.pinned } : c
                        ),
                      }))
                    }
                    onDeleteClipboardItem={(id) =>
                      updateActiveProfile((prev) => ({
                        ...prev,
                        clipboardItems: prev.clipboardItems.filter((c) => c.id !== id),
                      }))
                    }
                    onStatus={setStatusMessage}
                    onFocusPanel={focusPanel}
                    onUpdatePanel={updatePanel}
                    onSetDockDropHint={setDockDropHint}
                  />
                ))}
            </div>
            <div
              className="ai-dock-splitter"
              onMouseDown={(e) => startDockResize("left", e)}
              title="Drag to resize left dock"
            />
          </aside>
        )}

        <main
          className="win-workspace-body"
          key={`${activeTab?.id ?? "none"}_${refreshNonce[activeTab?.id ?? ""] ?? 0}`}
        >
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

        {activeTab?.section === "new_tab" && (
          <NewTabView
            onSelectSection={(section) => {
              const meta = FEATURE_CATALOG.find((f) => f.section === section);
              updateActiveProfile((prev) => ({
                ...prev,
                openTabs: prev.openTabs.map((t) =>
                  t.id === activeTab.id
                    ? { ...t, section, title: meta?.title ?? section }
                    : t
                ),
              }));
            }}
          />
        )}

        {activeTab?.section === "file_viewer" && (
          <FileViewer file={openedFiles[activeTab.id]} />
        )}

        {activeTab?.section === "plugin_store" && (
          <PluginStoreView
            installedPlugins={activeProfile.installedPlugins ?? []}
            pluginConfigs={activeProfile.pluginConfigs ?? {}}
            onInstallPlugin={(config) => {
              updateActiveProfile((prev) => {
                const current = prev.installedPlugins ?? [];
                return {
                  ...prev,
                  installedPlugins: current.includes(config.id)
                    ? current
                    : [...current, config.id],
                  pluginConfigs: {
                    ...(prev.pluginConfigs ?? {}),
                    [config.id]: config,
                  },
                };
              });
              setStatusMessage(`Installed ${config.id} plugin`);
            }}
            onUninstallPlugin={(pluginId) => {
              updateActiveProfile((prev) => {
                const remainingTabs = prev.openTabs.filter(
                  (t) => t.section !== pluginId
                );
                const ensuredTabs =
                  remainingTabs.length > 0
                    ? remainingTabs
                    : [createTab("new_tab", false)];
                const nextActive = ensuredTabs.some((t) => t.id === prev.activeTabId)
                  ? prev.activeTabId
                  : ensuredTabs[0].id;
                const nextSplit = ensuredTabs.some((t) => t.id === prev.splitTabId)
                  ? prev.splitTabId
                  : undefined;

                return {
                  ...prev,
                  installedPlugins: (prev.installedPlugins ?? []).filter(
                    (id) => id !== pluginId
                  ),
                  openTabs: ensuredTabs,
                  activeTabId: nextActive,
                  splitTabId: nextSplit,
                };
              });
              setStatusMessage(`Uninstalled ${pluginId} plugin`);
            }}
            onOpenCalendar={() => openOrFocusTab("calendar")}
            onOpenTasks={() => openOrFocusTab("tasks")}
            onOpenExpense={() => openOrFocusTab("expense")}
          />
        )}

        {activeTab?.section === "tasks" && (
          <TasksPluginView
            tasks={activeProfile.tasks}
            initialCategory={taskInitialCategory}
            onAddTask={addTask}
            onToggleTask={toggleTask}
            onDeleteTask={(id) =>
              updateActiveProfile((prev) => ({
                ...prev,
                tasks: prev.tasks.filter((t) => t.id !== id),
              }))
            }
          />
        )}

        {activeTab?.section === "calendar" && (
          <CalendarView
            events={activeProfile.calendarEvents ?? []}
            initialKind={calendarInitialKind}
            onAddEvent={(title, kind, date, time) => {
              updateActiveProfile((prev) => ({
                ...prev,
                calendarEvents: [
                  ...(prev.calendarEvents ?? []),
                  { id: createId("cal"), title, kind, date, time },
                ],
              }));
              setStatusMessage("Added calendar event");
            }}
            onDeleteEvent={(id) => {
              updateActiveProfile((prev) => ({
                ...prev,
                calendarEvents: (prev.calendarEvents ?? []).filter((e) => e.id !== id),
              }));
            }}
          />
        )}

        {activeTab?.section === "calendar_create" && (
          <CalendarCreateView
            kind={activeTab.createKind ?? "important_date"}
            events={activeProfile.calendarEvents ?? []}
            onSaveEvent={(ev) => {
              const id = ev.id ?? createId("cal");
              updateActiveProfile((prev) => {
                const list = prev.calendarEvents ?? [];
                const exists = list.some((item) => item.id === id);
                return {
                  ...prev,
                  calendarEvents: exists
                    ? list.map((item) => (item.id === id ? { ...ev, id } : item))
                    : [...list, { ...ev, id }],
                };
              });
              setStatusMessage(ev.id ? "Updated calendar item" : "Created calendar item");
              return id;
            }}
            onDeleteEvent={(id) => {
              updateActiveProfile((prev) => ({
                ...prev,
                calendarEvents: (prev.calendarEvents ?? []).filter((e) => e.id !== id),
              }));
            }}
          />
        )}

        {activeTab?.section === "tasks_create" && (
          <TaskCreateView
            category={activeTab.createTaskCategory ?? "Personal"}
            tasks={activeProfile.tasks}
            onSaveTask={(task) => {
              const id = task.id ?? createId("task");
              updateActiveProfile((prev) => {
                const exists = prev.tasks.some((t) => t.id === id);
                return {
                  ...prev,
                  tasks: exists
                    ? prev.tasks.map((t) =>
                        t.id === id ? { ...t, ...task, id } : t
                      )
                    : [
                        {
                          ...task,
                          id,
                          createdAt: new Date().toISOString(),
                        },
                        ...prev.tasks,
                      ],
                };
              });
              setStatusMessage(task.id ? "Updated task" : "Created task");
              return id;
            }}
            onDeleteTask={(id) =>
              updateActiveProfile((prev) => ({
                ...prev,
                tasks: prev.tasks.filter((t) => t.id !== id),
              }))
            }
          />
        )}

        {activeTab?.section === "expense" && (
          <ExpenseView
            entries={activeProfile.expenseEntries ?? []}
            onDeleteEntry={(id) =>
              updateActiveProfile((prev) => ({
                ...prev,
                expenseEntries: (prev.expenseEntries ?? []).filter((e) => e.id !== id),
              }))
            }
          />
        )}

        {activeTab?.section === "expense_create" && (
          <ExpenseCreateView
            kind={activeTab.createExpenseKind ?? "expenses"}
            entries={activeProfile.expenseEntries ?? []}
            onSaveEntry={(entry) => {
              const id = entry.id ?? createId("exp");
              updateActiveProfile((prev) => {
                const list = prev.expenseEntries ?? [];
                const exists = list.some((e) => e.id === id);
                return {
                  ...prev,
                  expenseEntries: exists
                    ? list.map((e) => (e.id === id ? { ...entry, id } : e))
                    : [...list, { ...entry, id }],
                };
              });
              setStatusMessage(entry.id ? "Updated expense entry" : "Created expense entry");
              return id;
            }}
            onDeleteEntry={(id) =>
              updateActiveProfile((prev) => ({
                ...prev,
                expenseEntries: (prev.expenseEntries ?? []).filter((e) => e.id !== id),
              }))
            }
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
            onChangeStartupTab={(startupTab) =>
              updateActiveProfile((prev) => ({ ...prev, startupTab }))
            }
            onToggleHomeButton={(showHomeButton) =>
              updateActiveProfile((prev) => ({ ...prev, showHomeButton }))
            }
            onToggleSidebar={(showSidebar) =>
              updateActiveProfile((prev) => ({ ...prev, showSidebar }))
            }
            onChangeSidebarPosition={(sidebarPosition) =>
              updateActiveProfile((prev) => ({ ...prev, sidebarPosition }))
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

        {(activeProfile.panels.some((p) => p.visible && p.mode === "dock-right") ||
          dockDropHint === "right") && (
          <aside
            className={`ai-dock-column right ${dockDropHint === "right" ? "drop-active" : ""}`}
            style={{ width: activeProfile.rightDockWidth }}
          >
            <div
              className="ai-dock-splitter"
              onMouseDown={(e) => startDockResize("right", e)}
              title="Drag to resize right dock"
            />
            <div className="ai-dock-scroll">
              {activeProfile.panels
                .filter((p) => p.visible && p.mode === "dock-right")
                .map((panel) => (
                  <ToolPanelWindow
                    key={panel.id}
                    panel={panel}
                    panelId={panel.id}
                    zIndex={10}
                    workspaceRef={stageRef}
                    tasks={activeProfile.tasks}
                    habits={activeProfile.habits}
                    goals={activeProfile.goals}
                    focusSessionsCompleted={activeProfile.focusSessionsCompleted}
                    focusMinutesCompleted={activeProfile.focusMinutesCompleted}
                    quickScratchpad={activeProfile.quickScratchpad}
                    clipboardItems={activeProfile.clipboardItems}
                    onToggleTask={toggleTask}
                    onCompleteFocusSession={handleCompleteSession}
                    onUpdateScratchpad={(text) =>
                      updateActiveProfile((prev) => ({ ...prev, quickScratchpad: text }))
                    }
                    onPromoteScratchpadToNote={() => {
                      const content = activeProfile.quickScratchpad.trim();
                      if (!content) return;
                      const id = addNote();
                      updateNote(id, {
                        title: `Quick Note (${today})`,
                        content,
                        tag: "Quick",
                      });
                      openOrFocusTab("notes");
                      setStatusMessage("Saved Quick Note to Notes tab");
                    }}
                    onAddClipboardItem={(text) =>
                      updateActiveProfile((prev) => ({
                        ...prev,
                        clipboardItems: [
                          {
                            id: createId("clip"),
                            text,
                            pinned: false,
                            createdAt: new Date().toISOString(),
                          },
                          ...prev.clipboardItems,
                        ],
                      }))
                    }
                    onTogglePinClipboard={(id) =>
                      updateActiveProfile((prev) => ({
                        ...prev,
                        clipboardItems: prev.clipboardItems.map((c) =>
                          c.id === id ? { ...c, pinned: !c.pinned } : c
                        ),
                      }))
                    }
                    onDeleteClipboardItem={(id) =>
                      updateActiveProfile((prev) => ({
                        ...prev,
                        clipboardItems: prev.clipboardItems.filter((c) => c.id !== id),
                      }))
                    }
                    onStatus={setStatusMessage}
                    onFocusPanel={focusPanel}
                    onUpdatePanel={updatePanel}
                    onSetDockDropHint={setDockDropHint}
                  />
                ))}
            </div>
          </aside>
        )}

        {activeProfile.showSidebar && activeProfile.sidebarPosition === "right" && (
          <nav className="chrome-nav-sidebar right" aria-label="Sidebar">
            {FEATURE_CATALOG.map((item) => (
              <button
                key={item.section}
                type="button"
                className={`chrome-sidebar-item ${
                  activeTab?.section === item.section ? "active" : ""
                }`}
                onClick={() => openOrFocusTab(item.section)}
              >
                {item.title}
              </button>
            ))}
          </nav>
        )}

        {activeProfile.panels
          .filter((p) => p.visible && p.mode === "floating")
          .map((panel) => (
            <ToolPanelWindow
              key={panel.id}
              panel={panel}
              panelId={panel.id}
              zIndex={60 + Math.max(0, panelOrder.indexOf(panel.id))}
              workspaceRef={stageRef}
              tasks={activeProfile.tasks}
              habits={activeProfile.habits}
              goals={activeProfile.goals}
              focusSessionsCompleted={activeProfile.focusSessionsCompleted}
              focusMinutesCompleted={activeProfile.focusMinutesCompleted}
              quickScratchpad={activeProfile.quickScratchpad}
              clipboardItems={activeProfile.clipboardItems}
              onToggleTask={toggleTask}
              onCompleteFocusSession={handleCompleteSession}
              onUpdateScratchpad={(text) =>
                updateActiveProfile((prev) => ({ ...prev, quickScratchpad: text }))
              }
              onPromoteScratchpadToNote={() => {
                const content = activeProfile.quickScratchpad.trim();
                if (!content) return;
                const id = addNote();
                updateNote(id, {
                  title: `Quick Note (${today})`,
                  content,
                  tag: "Quick",
                });
                openOrFocusTab("notes");
                setStatusMessage("Saved Quick Note to Notes tab");
              }}
              onAddClipboardItem={(text) =>
                updateActiveProfile((prev) => ({
                  ...prev,
                  clipboardItems: [
                    {
                      id: createId("clip"),
                      text,
                      pinned: false,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev.clipboardItems,
                  ],
                }))
              }
              onTogglePinClipboard={(id) =>
                updateActiveProfile((prev) => ({
                  ...prev,
                  clipboardItems: prev.clipboardItems.map((c) =>
                    c.id === id ? { ...c, pinned: !c.pinned } : c
                  ),
                }))
              }
              onDeleteClipboardItem={(id) =>
                updateActiveProfile((prev) => ({
                  ...prev,
                  clipboardItems: prev.clipboardItems.filter((c) => c.id !== id),
                }))
              }
              onStatus={setStatusMessage}
              onFocusPanel={focusPanel}
              onUpdatePanel={updatePanel}
              onSetDockDropHint={setDockDropHint}
            />
          ))}
      </div>

      <footer className="win-statusbar">
        <div className="status-pane status-main">{statusMessage}</div>
        <div className="status-pane">Profile: {activeProfile.name}</div>
        <div className="status-pane">
          Tabs: {activeProfile.openTabs.length} (
          {activeProfile.openTabs.filter((t) => t.pinned).length} pinned)
        </div>
        <div className="status-pane">Ctrl+1..7 Open Tab &middot; Ctrl+W Close</div>
      </footer>

      {appContextMenu && (
        <div
          className="win-dropdown tab-context-menu"
          style={{ left: appContextMenu.x, top: appContextMenu.y }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {(appContextMenu.isEditable || appContextMenu.hasSelection) && (
            <>
              {appContextMenu.isEditable && (
                <button
                  type="button"
                  className="win-dropdown-item"
                  onClick={() => {
                    document.execCommand("cut");
                    setAppContextMenu(null);
                  }}
                >
                  <span>Cut</span>
                  <span className="menu-accel">Ctrl+X</span>
                </button>
              )}
              <button
                type="button"
                className="win-dropdown-item"
                onClick={() => {
                  document.execCommand("copy");
                  setAppContextMenu(null);
                }}
              >
                <span>Copy</span>
                <span className="menu-accel">Ctrl+C</span>
              </button>
              {appContextMenu.isEditable && (
                <button
                  type="button"
                  className="win-dropdown-item"
                  onClick={() => {
                    document.execCommand("paste");
                    setAppContextMenu(null);
                  }}
                >
                  <span>Paste</span>
                  <span className="menu-accel">Ctrl+V</span>
                </button>
              )}
              <button
                type="button"
                className="win-dropdown-item"
                onClick={() => {
                  document.execCommand("selectAll");
                  setAppContextMenu(null);
                }}
              >
                <span>Select All</span>
                <span className="menu-accel">Ctrl+A</span>
              </button>
              <div className="win-dropdown-sep" />
            </>
          )}
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              const nt = createTab("new_tab", false);
              updateActiveProfile((prev) => ({
                ...prev,
                openTabs: [...prev.openTabs, nt],
                activeTabId: nt.id,
              }));
              setAppContextMenu(null);
            }}
          >
            <span>New Tab</span>
            <span className="menu-accel">Ctrl+1</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              if (activeTab) {
                setRefreshNonce((prev) => ({
                  ...prev,
                  [activeTab.id]: (prev[activeTab.id] ?? 0) + 1,
                }));
              }
              setAppContextMenu(null);
            }}
          >
            <span>Refresh Tab</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              setAppContextMenu(null);
              if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
                invoke<string | null>("pick_local_file")
                  .then((pickedPath) => {
                    if (!pickedPath) return;
                    const tab = createTab("file_viewer", false);
                    updateActiveProfile((prev) => ({
                      ...prev,
                      openTabs: [...prev.openTabs, tab],
                      activeTabId: tab.id,
                    }));
                    loadPathIntoTab(tab.id, pickedPath);
                  })
                  .catch(() => {});
              } else {
                importInputRef.current?.click();
              }
            }}
          >
            <span>Open File...</span>
            <span className="menu-accel">Ctrl+O</span>
          </button>
          <div className="win-dropdown-sep" />
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              openOrFocusTab("plugin_store");
              setAppContextMenu(null);
            }}
          >
            <span>Plugin Store</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              openOrFocusTab("settings");
              setAppContextMenu(null);
            }}
          >
            <span>Settings</span>
            <span className="menu-accel">Ctrl+2</span>
          </button>
        </div>
      )}

      {pendingPathChange && (
        <div
          className="win-modal-backdrop"
          onClick={() => setPendingPathChange(null)}
        >
          <div className="win-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="win-dialog-titlebar">New File Type Detected</div>
            <div className="win-dialog-body">
              <p>
                The new path is a <strong>{pendingPathChange.toKind}</strong> file
                (current tab is <strong>{pendingPathChange.fromKind}</strong>).
              </p>
              <p className="muted-text">Do you want to stay here or change anyway?</p>
            </div>
            <div className="win-dialog-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingPathChange(null)}
              >
                Stay Here
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const { tabId, path } = pendingPathChange;
                  setPendingPathChange(null);
                  loadPathIntoTab(tabId, path);
                }}
              >
                Change Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {createKind && (
        <div className="win-modal-backdrop" onClick={() => setCreateKind(null)}>
          <form
            className="win-dialog"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = createTitle.trim();
              if (!trimmed) return;
              if (createKind === "task") {
                addTask(trimmed, createPriority, createCategory, createDueDate);
              } else if (createKind === "habit") {
                addHabit(trimmed, createCategory, 5);
                setStatusMessage("Habit created");
              } else if (createKind === "goal") {
                addGoal(trimmed, "", createCategory, createDueDate);
                setStatusMessage("Goal created");
              }
              setCreateKind(null);
            }}
          >
            <div className="win-dialog-titlebar">
              Create New {createKind.charAt(0).toUpperCase() + createKind.slice(1)}
            </div>
            <div className="win-dialog-body">
              <label htmlFor="create-title-input">Title / Name:</label>
              <input
                id="create-title-input"
                type="text"
                autoFocus
                value={createTitle}
                onChange={(e) => setCreateTitle(e.target.value)}
                placeholder={`Enter ${createKind} title...`}
              />

              <label htmlFor="create-cat-select">Category:</label>
              <select
                id="create-cat-select"
                value={createCategory}
                onChange={(e) => setCreateCategory(e.target.value)}
              >
                {["Personal", "Work", "Health", "Learning", "Finance"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {createKind === "task" && (
                <>
                  <label htmlFor="create-prio-select">Priority:</label>
                  <select
                    id="create-prio-select"
                    value={createPriority}
                    onChange={(e) => setCreatePriority(e.target.value as Priority)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>

                  <label htmlFor="create-due-input">Due Date:</label>
                  <input
                    id="create-due-input"
                    type="date"
                    value={createDueDate}
                    onChange={(e) => setCreateDueDate(e.target.value)}
                  />
                </>
              )}
            </div>
            <div className="win-dialog-actions">
              <button type="submit" className="btn-primary">
                Create
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setCreateKind(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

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

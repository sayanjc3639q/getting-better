import React, { useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Check, ChevronRight, Minus, Plus, ShoppingBag, SlidersHorizontal, Square, UserCircle2, X } from "lucide-react";
import { CalendarEventKind, ExpenseKind, NavSection, PanelDockMode, PanelId, ProfileWorkspace, ThemeMode } from "../types";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export type MenuKey = "file" | "edit" | "create" | "view" | "window" | "options" | "help";

export type CreateEntityType = "task" | "habit" | "goal";

interface MenuBarProps {
  profiles: ProfileWorkspace[];
  activeProfile: ProfileWorkspace;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: () => void;
  onOpenTab: (section: NavSection) => void;
  onOpenCalendarKind?: (kind: CalendarEventKind) => void;
  onOpenTaskPreset?: (category: string) => void;
  onOpenExpenseKind?: (kind: ExpenseKind) => void;
  onTogglePinActiveTab: () => void;
  onTogglePanel: (panelId: PanelId) => void;
  onArrangePanels: (action: PanelDockMode | "hide_all" | "reset") => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onSaveNow: () => void;
  onImportBackup: () => void;
  onExportBackup: () => void;
  performanceMode: boolean;
  onTogglePerformanceMode: () => void;
  onOpenAbout: () => void;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onOpenTab,
  onOpenCalendarKind,
  onOpenTaskPreset,
  onOpenExpenseKind,
  onTogglePinActiveTab,
  onTogglePanel,
  onArrangePanels,
  onChangeTheme,
  onSaveNow,
  onImportBackup,
  onExportBackup,
  performanceMode,
  onTogglePerformanceMode,
  onOpenAbout,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey | "quick_settings" | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);
  const [openSub2, setOpenSub2] = useState<string | null>(null);
  const [viewChecks, setViewChecks] = useState<Record<string, boolean>>({
    main_toolbar: true,
    sidebar_toolbar: true,
    status_bar: true,
    navigation_panel: true,
    activity_panel: true,
    details_panel: true,
    compact_mode: false,
  });
  const barRef = useRef<HTMLDivElement>(null);

  const toggleViewCheck = (key: string) => {
    setViewChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setOpenSub(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setOpenSub(null);
      }
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const runAction = (fn: () => void) => {
    fn();
    setOpenMenu(null);
    setOpenSub(null);
    setOpenSub2(null);
  };

  const activeTab = activeProfile.openTabs.find(
    (t) => t.id === activeProfile.activeTabId
  );

  const menus: { key: MenuKey; label: string }[] = [
    { key: "file", label: "File" },
    { key: "edit", label: "Edit" },
    { key: "create", label: "Create" },
    { key: "view", label: "View" },
    { key: "window", label: "Window" },
    { key: "options", label: "Options" },
    { key: "help", label: "Help" },
  ];

  return (
    <div className="win-menubar" ref={barRef}>
      <div className="win-app-logo" title="Getting Better" data-tauri-drag-region>
        <svg width="20" height="20" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="gbAppLogoGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="50%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#gbAppLogoGrad)" />
          <path
            d="M19 34L27.5 42.5L45 23"
            stroke="#FFFFFF"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="win-menu-items" role="menubar">
        {menus.map((m) => (
          <div key={m.key} className="win-menu-wrapper">
            <button
              type="button"
              className={`win-menu-trigger ${openMenu === m.key ? "open" : ""}`}
              onClick={() => setOpenMenu(openMenu === m.key ? null : m.key)}
              onMouseEnter={() => {
                if (openMenu !== null) setOpenMenu(m.key);
              }}
            >
              {m.label}
            </button>

            {openMenu === m.key && (
              <div className="win-dropdown" role="menu">
                {m.key === "file" && (
                  <>
                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("file_new")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() => setOpenSub(openSub === "file_new" ? null : "file_new")}
                      >
                        <span>New</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "file_new" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onOpenTab("new_tab"))}
                          >
                            <span>New Tab</span>
                          </button>
                          {(activeProfile.installedPlugins ?? []).includes("calendar") &&
                            !activeProfile.pluginConfigs?.calendar?.disabled && (
                              <button
                                type="button"
                                className="win-dropdown-item"
                                onClick={() => runAction(() => onOpenTab("calendar"))}
                              >
                                <span>Calendar</span>
                              </button>
                            )}
                          {(activeProfile.installedPlugins ?? []).includes("tasks") &&
                            !activeProfile.pluginConfigs?.tasks?.disabled && (
                              <button
                                type="button"
                                className="win-dropdown-item"
                                onClick={() => runAction(() => onOpenTab("tasks"))}
                              >
                                <span>Task</span>
                              </button>
                            )}
                          {(activeProfile.installedPlugins ?? []).includes("expense") &&
                            !activeProfile.pluginConfigs?.expense?.disabled && (
                              <button
                                type="button"
                                className="win-dropdown-item"
                                onClick={() => runAction(() => onOpenTab("expense"))}
                              >
                                <span>Expense</span>
                              </button>
                            )}
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onOpenTab("settings"))}
                          >
                            <span>Settings Tab</span>
                          </button>
                          <div className="win-dropdown-sep" />
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(onCreateProfile)}
                          >
                            <span>Settings Profile...</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onImportBackup)}
                    >
                      <span>Open...</span>
                      <span className="menu-accel">Ctrl+O</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onSaveNow)}
                    >
                      <span>Save</span>
                      <span className="menu-accel">Ctrl+S</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onExportBackup)}
                    >
                      <span>Save As...</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onOpenTab("settings"))}
                    >
                      <span>Settings</span>
                      <span className="menu-accel">Ctrl+2</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onExportBackup)}
                    >
                      <span>Export...</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => window.print())}
                    >
                      <span>Print...</span>
                      <span className="menu-accel">Ctrl+P</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onTogglePerformanceMode)}
                    >
                      <span className="menu-item-label">
                        <span className="menu-check-slot">
                          {performanceMode && <Check size={13} />}
                        </span>
                        <span>Performance Mode</span>
                      </span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() =>
                        runAction(() => {
                          if (isTauriRuntime()) getCurrentWindow().close();
                        })
                      }
                    >
                      <span>Exit</span>
                    </button>
                  </>
                )}

                {m.key === "create" && (
                  <>
                    {(activeProfile.installedPlugins ?? []).includes("calendar") &&
                      activeProfile.pluginConfigs?.calendar?.addToCreateMenu &&
                      !activeProfile.pluginConfigs?.calendar?.disabled && (
                        <div
                          className="win-submenu-wrapper"
                          onMouseEnter={() => setOpenSub("create_calendar")}
                          onMouseLeave={() => setOpenSub(null)}
                        >
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              setOpenSub(
                                openSub === "create_calendar" ? null : "create_calendar"
                              )
                            }
                          >
                            <span>Calendar</span>
                            <ChevronRight size={13} className="muted-icon" />
                          </button>
                          {openSub === "create_calendar" && (
                            <div className="win-dropdown win-submenu" role="menu">
                              <button
                                type="button"
                                className="win-dropdown-item"
                                onClick={() =>
                                  runAction(() => onOpenCalendarKind?.("important_date"))
                                }
                              >
                                <span>Dates</span>
                              </button>
                              <button
                                type="button"
                                className="win-dropdown-item"
                                onClick={() =>
                                  runAction(() => onOpenCalendarKind?.("meeting"))
                                }
                              >
                                <span>Meetings</span>
                              </button>
                              <button
                                type="button"
                                className="win-dropdown-item"
                                onClick={() =>
                                  runAction(() => onOpenCalendarKind?.("deadline"))
                                }
                              >
                                <span>Deadlines</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    {(activeProfile.installedPlugins ?? []).includes("tasks") &&
                      activeProfile.pluginConfigs?.tasks?.addToCreateMenu &&
                      !activeProfile.pluginConfigs?.tasks?.disabled && (
                        <div
                          className="win-submenu-wrapper"
                          onMouseEnter={() => setOpenSub("create_tasks")}
                          onMouseLeave={() => setOpenSub(null)}
                        >
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              setOpenSub(
                                openSub === "create_tasks" ? null : "create_tasks"
                              )
                            }
                          >
                            <span>Task</span>
                            <ChevronRight size={13} className="muted-icon" />
                          </button>
                          {openSub === "create_tasks" && (
                            <div className="win-dropdown win-submenu" role="menu">
                              {(["New", "Meeting", "Assignment", "Event", "Exam"] as const).map(
                                (item) => (
                                  <button
                                    key={item}
                                    type="button"
                                    className="win-dropdown-item"
                                    onClick={() =>
                                      runAction(() =>
                                        onOpenTaskPreset?.(item === "New" ? "Personal" : item)
                                      )
                                    }
                                  >
                                    <span>{item}</span>
                                  </button>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    {(activeProfile.installedPlugins ?? []).includes("expense") &&
                      activeProfile.pluginConfigs?.expense?.addToCreateMenu &&
                      !activeProfile.pluginConfigs?.expense?.disabled && (
                        <div
                          className="win-submenu-wrapper"
                          onMouseEnter={() => setOpenSub("create_expense")}
                          onMouseLeave={() => setOpenSub(null)}
                        >
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              setOpenSub(
                                openSub === "create_expense" ? null : "create_expense"
                              )
                            }
                          >
                            <span>Expense</span>
                            <ChevronRight size={13} className="muted-icon" />
                          </button>
                          {openSub === "create_expense" && (
                            <div className="win-dropdown win-submenu" role="menu">
                              {(
                                [
                                  ["income", "Income"],
                                  ["expenses", "Expenses"],
                                  ["subscription", "Subscription"],
                                  ["billing", "Billing"],
                                  ["lending", "Lending"],
                                  ["borrow", "Borrow"],
                                ] as [ExpenseKind, string][]
                              ).map(([k, label]) => (
                                <button
                                  key={k}
                                  type="button"
                                  className="win-dropdown-item"
                                  onClick={() =>
                                    runAction(() => onOpenExpenseKind?.(k))
                                  }
                                >
                                  <span>{label}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onCreateProfile)}
                    >
                      <span>New Settings Profile...</span>
                    </button>
                  </>
                )}

                {m.key === "edit" && (
                  <>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("undo"))}
                    >
                      <span>Undo</span>
                      <span className="menu-accel">Ctrl+Z</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("redo"))}
                    >
                      <span>Redo</span>
                      <span className="menu-accel">Ctrl+Y</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("cut"))}
                    >
                      <span>Cut</span>
                      <span className="menu-accel">Ctrl+X</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("copy"))}
                    >
                      <span>Copy</span>
                      <span className="menu-accel">Ctrl+C</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("paste"))}
                    >
                      <span>Paste</span>
                      <span className="menu-accel">Ctrl+V</span>
                    </button>

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("paste_special")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "paste_special" ? null : "paste_special")
                        }
                      >
                        <span>Paste Special</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "paste_special" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => document.execCommand("paste"))}
                          >
                            <span>Paste as Plain Text</span>
                            <span className="menu-accel">Ctrl+Shift+V</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => document.execCommand("paste"))}
                          >
                            <span>Paste Without Formatting</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("delete"))}
                    >
                      <span>Delete</span>
                      <span className="menu-accel">Delete</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => document.execCommand("selectAll"))}
                    >
                      <span>Select All</span>
                      <span className="menu-accel">Ctrl+A</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() =>
                        runAction(() => {
                          const input = document.querySelector<HTMLInputElement>(".omnibar-input");
                          input?.focus();
                        })
                      }
                    >
                      <span>Find</span>
                      <span className="menu-accel">Ctrl+F</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => {})}
                    >
                      <span>Find Next</span>
                      <span className="menu-accel">F3</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => {})}
                    >
                      <span>Find Previous</span>
                      <span className="menu-accel">Shift+F3</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => {})}
                    >
                      <span>Replace</span>
                      <span className="menu-accel">Ctrl+H</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onTogglePinActiveTab)}
                      disabled={!activeTab}
                    >
                      <span>Duplicate</span>
                      <span className="menu-accel">Ctrl+D</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => {})}
                    >
                      <span>Rename</span>
                      <span className="menu-accel">F2</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => {})}
                    >
                      <span>Move To</span>
                    </button>

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("selection_mode")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "selection_mode" ? null : "selection_mode")
                        }
                      >
                        <span>Selection Mode</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "selection_mode" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => document.execCommand("selectAll"))}
                          >
                            <span>Select All</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Select Line</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Select Word</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("preferences")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "preferences" ? null : "preferences")
                        }
                      >
                        <span>Preferences</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "preferences" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onOpenTab("settings"))}
                          >
                            <span>Settings</span>
                            <span className="menu-accel">Ctrl+,</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onOpenTab("settings"))}
                          >
                            <span>Keyboard Shortcuts</span>
                            <span className="menu-accel">Ctrl+K Ctrl+S</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onOpenTab("settings"))}
                          >
                            <span>Configure Keymap</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {m.key === "view" && (
                  <>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onOpenTab("new_tab"))}
                    >
                      <span>Home</span>
                      <span className="menu-accel">Ctrl+1</span>
                    </button>
                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_toolbars")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_toolbars" ? null : "view_toolbars")
                        }
                      >
                        <span>Toolbars</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_toolbars" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          {(
                            [
                              ["main_toolbar", "Main Toolbar"],
                              ["sidebar_toolbar", "Sidebar Toolbar"],
                              ["status_bar", "Status Bar"],
                            ] as const
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              className="win-dropdown-item"
                              onClick={() => runAction(() => toggleViewCheck(id))}
                            >
                              <span className="menu-item-label">
                                <span className="menu-check-slot">
                                  {viewChecks[id] && <Check size={13} />}
                                </span>
                                <span>{label}</span>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_panels")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_panels" ? null : "view_panels")
                        }
                      >
                        <span>Panels</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_panels" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          {(
                            [
                              ["navigation_panel", "Navigation Panel", "Ctrl+B"],
                              ["activity_panel", "Activity Panel", ""],
                              ["details_panel", "Details Panel", ""],
                              ["notifications_panel", "Notifications", ""],
                              ["terminal_panel", "Terminal", "Ctrl+`"],
                              ["output_panel", "Output", ""],
                            ] as const
                          ).map(([id, label, accel]) => (
                            <button
                              key={id}
                              type="button"
                              className="win-dropdown-item"
                              onClick={() => runAction(() => toggleViewCheck(id))}
                            >
                              <span className="menu-item-label">
                                <span className="menu-check-slot">
                                  {viewChecks[id] && <Check size={13} />}
                                </span>
                                <span>{label}</span>
                              </span>
                              {accel && <span className="menu-accel">{accel}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_appearance")}
                      onMouseLeave={() => {
                        setOpenSub(null);
                        setOpenSub2(null);
                      }}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_appearance" ? null : "view_appearance")
                        }
                      >
                        <span>Appearance</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_appearance" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <div
                            className="win-submenu-wrapper"
                            onMouseEnter={() => setOpenSub2("view_theme")}
                            onMouseLeave={() => setOpenSub2(null)}
                          >
                            <button
                              type="button"
                              className="win-dropdown-item"
                              onClick={() =>
                                setOpenSub2(openSub2 === "view_theme" ? null : "view_theme")
                              }
                            >
                              <span>Theme</span>
                              <ChevronRight size={13} className="muted-icon" />
                            </button>
                            {openSub2 === "view_theme" && (
                              <div className="win-dropdown win-submenu" role="menu">
                                <button
                                  type="button"
                                  className="win-dropdown-item"
                                  onClick={() => runAction(() => onChangeTheme("light"))}
                                >
                                  <span>Light</span>
                                </button>
                                <button
                                  type="button"
                                  className="win-dropdown-item"
                                  onClick={() => runAction(() => onChangeTheme("dark"))}
                                >
                                  <span>Dark</span>
                                </button>
                                <button
                                  type="button"
                                  className="win-dropdown-item"
                                  onClick={() => runAction(() => onChangeTheme("classic"))}
                                >
                                  <span>Follow System</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              runAction(() => {
                                const cur = parseFloat(document.body.style.zoom || "1");
                                document.body.style.zoom = String(Math.min(1.5, cur + 0.1));
                              })
                            }
                          >
                            <span>Zoom In</span>
                            <span className="menu-accel">Ctrl++</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              runAction(() => {
                                const cur = parseFloat(document.body.style.zoom || "1");
                                document.body.style.zoom = String(Math.max(0.7, cur - 0.1));
                              })
                            }
                          >
                            <span>Zoom Out</span>
                            <span className="menu-accel">Ctrl+-</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              runAction(() => {
                                document.body.style.zoom = "1";
                              })
                            }
                          >
                            <span>Reset Zoom</span>
                            <span className="menu-accel">Ctrl+0</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() =>
                              runAction(() => {
                                if (!document.fullscreenElement) {
                                  document.documentElement.requestFullscreen?.();
                                } else {
                                  document.exitFullscreen?.();
                                }
                              })
                            }
                          >
                            <span>Enter Full Screen</span>
                            <span className="menu-accel">F11</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => toggleViewCheck("compact_mode"))}
                          >
                            <span className="menu-item-label">
                              <span className="menu-check-slot">
                                {viewChecks.compact_mode && <Check size={13} />}
                              </span>
                              <span>Compact Mode</span>
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_layout")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_layout" ? null : "view_layout")
                        }
                      >
                        <span>Layout</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_layout" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onArrangePanels("reset"))}
                          >
                            <span>Default Layout</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onArrangePanels("hide_all"))}
                          >
                            <span>Focus Mode</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onArrangePanels("hide_all"))}
                          >
                            <span>Wide Layout</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Split Horizontally</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Split Vertically</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => onArrangePanels("reset"))}
                          >
                            <span>Reset Layout</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_nav")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_nav" ? null : "view_nav")
                        }
                      >
                        <span>Navigation</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_nav" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Back</span>
                            <span className="menu-accel">Alt+Left</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Forward</span>
                            <span className="menu-accel">Alt+Right</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Recently Viewed</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => window.location.reload())}
                          >
                            <span>Refresh</span>
                            <span className="menu-accel">Ctrl+R</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_dataview")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_dataview" ? null : "view_dataview")
                        }
                      >
                        <span>Data View</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_dataview" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Grid View</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>List View</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Card View</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Calendar View</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="win-dropdown-sep" />

                    <div
                      className="win-submenu-wrapper"
                      onMouseEnter={() => setOpenSub("view_dev")}
                      onMouseLeave={() => setOpenSub(null)}
                    >
                      <button
                        type="button"
                        className="win-dropdown-item"
                        onClick={() =>
                          setOpenSub(openSub === "view_dev" ? null : "view_dev")
                        }
                      >
                        <span>Developer</span>
                        <ChevronRight size={13} className="muted-icon" />
                      </button>
                      {openSub === "view_dev" && (
                        <div className="win-dropdown win-submenu" role="menu">
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Developer Tools</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Debug Console</span>
                          </button>
                          <button
                            type="button"
                            className="win-dropdown-item"
                            onClick={() => runAction(() => {})}
                          >
                            <span>Performance Monitor</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {m.key === "window" && (
                  <>
                    <div className="win-dropdown-label">Mountable Tool Windows</div>
                    {activeProfile.panels.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="win-dropdown-item"
                        onClick={() => runAction(() => onTogglePanel(p.id))}
                      >
                        <span className="menu-item-label">
                          <span className="menu-check-slot">
                            {p.visible && <Check size={13} />}
                          </span>
                          <span>{p.title}</span>
                        </span>
                        <span className="menu-accel">
                          {p.mode === "dock-left"
                            ? "Left"
                            : p.mode === "dock-right"
                            ? "Right"
                            : "Float"}
                        </span>
                      </button>
                    ))}
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onArrangePanels("dock-left"))}
                    >
                      <span>Dock Visible Panels Left</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onArrangePanels("dock-right"))}
                    >
                      <span>Dock Visible Panels Right</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onArrangePanels("floating"))}
                    >
                      <span>Float All Visible Panels</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onArrangePanels("hide_all"))}
                    >
                      <span>Hide All Tool Windows</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onArrangePanels("reset"))}
                    >
                      <span>Reset Panel Layout</span>
                    </button>
                  </>
                )}

                {m.key === "options" && (
                  <>
                    <div className="win-dropdown-label">Visual Style</div>
                    {(
                      [
                        ["light", "Chromium Light"],
                        ["dark", "Chromium Dark"],
                        ["classic", "Windows Classic (2006-2007)"],
                        ["windows10", "Windows 10"],
                        ["macos", "macOS"],
                        ["ubuntu", "Ubuntu"],
                      ] as [ThemeMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        className="win-dropdown-item"
                        onClick={() => runAction(() => onChangeTheme(mode))}
                      >
                        <span className="menu-item-label">
                          <span className="menu-check-slot">
                            {activeProfile.theme === mode && <Check size={13} />}
                          </span>
                          <span>{label}</span>
                        </span>
                      </button>
                    ))}
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onOpenTab("settings"))}
                    >
                      <span>Profile &amp; Data Settings...</span>
                    </button>
                  </>
                )}

                {m.key === "help" && (
                  <>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onOpenAbout)}
                    >
                      <span>About Getting Better...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div
        className="win-titlebar-drag"
        data-tauri-drag-region
        onDoubleClick={() => {
          if (isTauriRuntime()) getCurrentWindow().toggleMaximize();
        }}
      />

      <div className="win-profile-strip">
        <button
          type="button"
          className="chrome-profile-pill plugin-store-pill"
          onClick={() => onOpenTab("plugin_store")}
          title="Open Plugin Store"
        >
          <ShoppingBag size={14} className="accent-text" />
          <span>Plugin</span>
        </button>

        <div className="chrome-profile-pill">
          <UserCircle2 size={15} className="accent-text" />
          <select
            id="profile-switcher"
            className="win-profile-select"
            value={activeProfile.id}
            onChange={(e) => onSelectProfile(e.target.value)}
            title="Switch settings profile"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="win-tool-btn"
          onClick={onCreateProfile}
          title="Create new settings profile"
        >
          <Plus size={14} />
        </button>
        <div className="win-menu-wrapper">
          <button
            type="button"
            className="win-tool-btn"
            onClick={() =>
              setOpenMenu(openMenu === "quick_settings" ? null : "quick_settings")
            }
            title="Bookmarks, Settings & Themes"
          >
            <SlidersHorizontal size={14} />
          </button>

          {openMenu === "quick_settings" && (
            <div className="win-dropdown win-dropdown-right" role="menu">
              <button
                type="button"
                className="win-dropdown-item"
                onClick={() => runAction(() => onOpenTab("new_tab"))}
              >
                <span>Bookmarks</span>
              </button>
              <button
                type="button"
                className="win-dropdown-item"
                onClick={() => runAction(() => onOpenTab("settings"))}
              >
                <span>Settings</span>
              </button>
              <div
                className="win-submenu-wrapper"
                onMouseEnter={() => setOpenSub("quick_themes")}
                onMouseLeave={() => setOpenSub(null)}
              >
                <button
                  type="button"
                  className="win-dropdown-item"
                  onClick={() =>
                    setOpenSub(openSub === "quick_themes" ? null : "quick_themes")
                  }
                >
                  <span>Themes</span>
                  <ChevronRight size={13} className="muted-icon" />
                </button>
                {openSub === "quick_themes" && (
                  <div className="win-dropdown win-submenu-left" role="menu">
                    {(
                      [
                        ["light", "Chromium Light"],
                        ["dark", "Chromium Dark"],
                        ["classic", "Windows Classic (2006-2007)"],
                        ["windows10", "Windows 10"],
                        ["macos", "macOS"],
                        ["ubuntu", "Ubuntu"],
                      ] as [ThemeMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        className="win-dropdown-item"
                        onClick={() => runAction(() => onChangeTheme(mode))}
                      >
                        <span className="menu-item-label">
                          <span className="menu-check-slot">
                            {activeProfile.theme === mode && <Check size={13} />}
                          </span>
                          <span>{label}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="win-window-controls">
        <button
          type="button"
          className="win-caption-btn"
          onClick={() => {
            if (isTauriRuntime()) getCurrentWindow().minimize();
          }}
          title="Minimize"
          aria-label="Minimize"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="win-caption-btn"
          onClick={() => {
            if (isTauriRuntime()) getCurrentWindow().toggleMaximize();
          }}
          title="Maximize / Restore"
          aria-label="Maximize"
        >
          <Square size={11} />
        </button>
        <button
          type="button"
          className="win-caption-btn close"
          onClick={() => {
            if (isTauriRuntime()) getCurrentWindow().close();
          }}
          title="Close"
          aria-label="Close"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

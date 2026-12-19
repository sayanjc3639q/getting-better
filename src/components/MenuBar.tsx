import React, { useEffect, useRef, useState } from "react";
import { User, Plus, Settings } from "lucide-react";
import { NavSection, ProfileWorkspace, ThemeMode } from "../types";
import { FEATURE_CATALOG } from "../storage";

export type MenuKey = "file" | "edit" | "view" | "options" | "help";

interface MenuBarProps {
  profiles: ProfileWorkspace[];
  activeProfile: ProfileWorkspace;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: () => void;
  onOpenTab: (section: NavSection) => void;
  onCloseActiveTab: () => void;
  onTogglePinActiveTab: () => void;
  onCloseUnpinnedTabs: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onExportBackup: () => void;
  onQuickNewNote: () => void;
  onOpenAbout: () => void;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onOpenTab,
  onCloseActiveTab,
  onTogglePinActiveTab,
  onCloseUnpinnedTabs,
  onChangeTheme,
  onExportBackup,
  onQuickNewNote,
  onOpenAbout,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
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
  };

  const activeTab = activeProfile.openTabs.find(
    (t) => t.id === activeProfile.activeTabId
  );

  const menus: { key: MenuKey; label: string }[] = [
    { key: "file", label: "File" },
    { key: "edit", label: "Edit" },
    { key: "view", label: "View" },
    { key: "options", label: "Options" },
    { key: "help", label: "Help" },
  ];

  return (
    <div className="win-menubar" ref={barRef}>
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
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onOpenTab("overview"))}
                    >
                      <span>New Overview Tab</span>
                      <span className="menu-accel">Ctrl+1</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onOpenTab("tasks"))}
                    >
                      <span>New Tasks Tab</span>
                      <span className="menu-accel">Ctrl+2</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onCloseActiveTab)}
                      disabled={!activeTab || activeTab.pinned}
                    >
                      <span>Close Active Tab</span>
                      <span className="menu-accel">Ctrl+W</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onCreateProfile)}
                    >
                      <span>New Settings Profile...</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onExportBackup)}
                    >
                      <span>Export Profile Backup (.json)...</span>
                    </button>
                  </>
                )}

                {m.key === "edit" && (
                  <>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(() => onOpenTab("tasks"))}
                    >
                      <span>Add / Manage Tasks</span>
                    </button>
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onQuickNewNote)}
                    >
                      <span>New Note</span>
                    </button>
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onTogglePinActiveTab)}
                      disabled={!activeTab}
                    >
                      <span>
                        {activeTab?.pinned ? "Unpin Current Tab" : "Pin Current Tab"}
                      </span>
                    </button>
                  </>
                )}

                {m.key === "view" && (
                  <>
                    {FEATURE_CATALOG.map((item, idx) => (
                      <button
                        key={item.section}
                        type="button"
                        className="win-dropdown-item"
                        onClick={() => runAction(() => onOpenTab(item.section))}
                      >
                        <span>Open {item.title}</span>
                        <span className="menu-accel">Ctrl+{idx + 1}</span>
                      </button>
                    ))}
                    <div className="win-dropdown-sep" />
                    <button
                      type="button"
                      className="win-dropdown-item"
                      onClick={() => runAction(onCloseUnpinnedTabs)}
                    >
                      <span>Close All Unpinned Tabs</span>
                    </button>
                  </>
                )}

                {m.key === "options" && (
                  <>
                    <div className="win-dropdown-label">Visual Style</div>
                    {(
                      [
                        ["classic", "Windows Classic (2006-2007)"],
                        ["light", "Light Clean"],
                        ["dark", "Dark Slate"],
                      ] as [ThemeMode, string][]
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        className="win-dropdown-item"
                        onClick={() => runAction(() => onChangeTheme(mode))}
                      >
                        <span>
                          {activeProfile.theme === mode ? "✓ " : "   "}
                          {label}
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

      <div className="win-profile-strip">
        <User size={13} className="muted-icon" />
        <label htmlFor="profile-switcher" className="profile-label">
          Profile:
        </label>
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
        <button
          type="button"
          className="win-tool-btn"
          onClick={onCreateProfile}
          title="Create new settings profile"
        >
          <Plus size={13} />
        </button>
        <button
          type="button"
          className="win-tool-btn"
          onClick={() => onOpenTab("settings")}
          title="Open Profile & Settings tab"
        >
          <Settings size={13} />
        </button>
      </div>
    </div>
  );
};

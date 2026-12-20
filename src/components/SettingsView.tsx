import React, { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Database, Download, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { ProfileWorkspace, StartupTabMode, ThemeMode } from "../types";
import { getStorageLocationLabel } from "../storage";

interface SettingsViewProps {
  profile: ProfileWorkspace;
  profilesCount: number;
  onRenameProfile: (name: string) => void;
  onCreateProfile: () => void;
  onDeleteProfile: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeStartupTab: (mode: StartupTabMode) => void;
  onToggleHomeButton: (show: boolean) => void;
  onToggleSidebar: (show: boolean) => void;
  onChangeSidebarPosition: (pos: "left" | "right") => void;
  onImportData: (next: ProfileWorkspace) => void;
  onResetWorkspace: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  profilesCount,
  onRenameProfile,
  onCreateProfile,
  onDeleteProfile,
  onChangeTheme,
  onChangeStartupTab,
  onToggleHomeButton,
  onToggleSidebar,
  onChangeSidebarPosition,
  onImportData,
  onResetWorkspace,
}) => {
  const [storagePath, setStoragePath] = useState("Loading...");
  const [statusMsg, setStatusMsg] = useState("");
  const [profileNameInput, setProfileNameInput] = useState(profile.name);
  const [mongoUri, setMongoUri] = useState(
    () => localStorage.getItem("gb_mongo_uri") ?? ""
  );
  const [mongoBusy, setMongoBusy] = useState(false);

  const handleTestMongo = async () => {
    if (!mongoUri.trim()) {
      setStatusMsg("Enter your MongoDB Atlas URI first.");
      return;
    }
    localStorage.setItem("gb_mongo_uri", mongoUri.trim());
    setMongoBusy(true);
    try {
      const msg = await invoke<string>("mongo_test_connection", {
        uri: mongoUri.trim(),
      });
      setStatusMsg(msg);
    } catch (err) {
      setStatusMsg(String(err));
    } finally {
      setMongoBusy(false);
    }
  };

  const handleSaveMongoSnapshot = async () => {
    if (!mongoUri.trim()) {
      setStatusMsg("Enter your MongoDB Atlas URI first.");
      return;
    }
    localStorage.setItem("gb_mongo_uri", mongoUri.trim());
    setMongoBusy(true);
    try {
      const msg = await invoke<string>("mongo_save_snapshot", {
        uri: mongoUri.trim(),
        profileId: profile.id,
        profileName: profile.name,
        payload: JSON.stringify(profile),
      });
      setStatusMsg(msg);
    } catch (err) {
      setStatusMsg(String(err));
    } finally {
      setMongoBusy(false);
    }
  };

  useEffect(() => {
    setProfileNameInput(profile.name);
  }, [profile.id, profile.name]);

  useEffect(() => {
    getStorageLocationLabel().then(setStoragePath);
  }, []);

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = profileNameInput.trim();
    if (!trimmed) return;
    onRenameProfile(trimmed);
    setStatusMsg(`Profile renamed to "${trimmed}".`);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `getting-better-${profile.name.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Profile backup exported.");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProfileWorkspace;
        if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.habits)) {
          setStatusMsg("Invalid backup file format.");
          return;
        }
        onImportData(parsed);
        setStatusMsg("Profile backup imported successfully.");
      } catch {
        setStatusMsg("Could not parse JSON backup file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1>Settings &amp; Profile</h1>
          <p className="view-subtitle">
            Customize appearance, startup tab, sidebar, and local profile backups.
          </p>
        </div>
      </header>

      <section className="chrome-settings-card">
        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Mode</div>
            <div className="chrome-setting-desc">
              Visual theme for the application frame and surfaces
            </div>
          </div>
          <select
            className="chrome-select-pill"
            value={profile.theme}
            onChange={(e) => onChangeTheme(e.target.value as ThemeMode)}
          >
            <option value="light">Chromium Light</option>
            <option value="dark">Chromium Dark</option>
            <option value="classic">Windows Classic (2006-2007)</option>
            <option value="windows10">Windows 10</option>
            <option value="macos">macOS</option>
            <option value="ubuntu">Ubuntu</option>
          </select>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Startup tab</div>
            <div className="chrome-setting-desc">
              Default tab opened when launching Getting Better
            </div>
          </div>
          <select
            className="chrome-select-pill"
            value={profile.startupTab}
            onChange={(e) => onChangeStartupTab(e.target.value as StartupTabMode)}
          >
            <option value="new_tab">1. New Tab (Searchable)</option>
          </select>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Show home button</div>
            <div className="chrome-setting-desc">
              {profile.showHomeButton ? "Enabled" : "Disabled"}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.showHomeButton}
            className={`chrome-switch ${profile.showHomeButton ? "on" : ""}`}
            onClick={() => onToggleHomeButton(!profile.showHomeButton)}
          >
            <span className="chrome-switch-thumb" />
          </button>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Show sidebar</div>
            <div className="chrome-setting-desc">
              {profile.showSidebar ? "Enabled — quick feature navigation rail" : "Disabled"}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.showSidebar}
            className={`chrome-switch ${profile.showSidebar ? "on" : ""}`}
            onClick={() => onToggleSidebar(!profile.showSidebar)}
          >
            <span className="chrome-switch-thumb" />
          </button>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Sidebar position</div>
            <div className="chrome-setting-desc">
              Side of the window where the navigation sidebar appears
            </div>
          </div>
          <select
            className="chrome-select-pill"
            value={profile.sidebarPosition}
            onChange={(e) =>
              onChangeSidebarPosition(e.target.value as "left" | "right")
            }
            disabled={!profile.showSidebar}
          >
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Active profile</div>
            <div className="chrome-setting-desc">
              Switch, rename, or create isolated profiles
            </div>
          </div>
          <form className="chrome-row-actions" onSubmit={handleRenameSubmit}>
            <input
              type="text"
              className="chrome-input-pill"
              value={profileNameInput}
              onChange={(e) => setProfileNameInput(e.target.value)}
              placeholder="Profile name..."
            />
            <button type="submit" className="chrome-outline-pill">
              Save
            </button>
            <button
              type="button"
              className="chrome-outline-pill"
              onClick={onCreateProfile}
            >
              <Plus size={13} /> New
            </button>
            {profilesCount > 1 && (
              <button
                type="button"
                className="chrome-outline-pill danger"
                onClick={onDeleteProfile}
              >
                <Trash2 size={13} /> Delete
              </button>
            )}
          </form>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">Local data &amp; backup</div>
            <div className="chrome-setting-desc mono-path">{storagePath}</div>
          </div>
          <div className="chrome-row-actions">
            <button type="button" className="chrome-outline-pill" onClick={handleExport}>
              <Download size={13} /> Export
            </button>
            <label className="chrome-outline-pill file-upload-btn">
              <Upload size={13} /> Import
              <input type="file" accept="application/json" onChange={handleImport} hidden />
            </label>
            <button
              type="button"
              className="chrome-outline-pill"
              onClick={() => {
                onResetWorkspace();
                setStatusMsg("Active profile reset to defaults.");
              }}
            >
              <RotateCcw size={13} /> Reset to default
            </button>
          </div>
        </div>

        <div className="chrome-setting-row">
          <div className="chrome-setting-info">
            <div className="chrome-setting-title">MongoDB Atlas version control</div>
            <div className="chrome-setting-desc">
              Save profile &amp; plugin snapshots directly to MongoDB Atlas (getting_better.versions)
            </div>
          </div>
          <div className="chrome-row-actions">
            <input
              type="text"
              className="chrome-input-pill"
              style={{ width: 220 }}
              value={mongoUri}
              onChange={(e) => setMongoUri(e.target.value)}
              placeholder="mongodb+srv://..."
            />
            <button
              type="button"
              className="chrome-outline-pill"
              disabled={mongoBusy}
              onClick={handleTestMongo}
            >
              <Database size={13} /> Test
            </button>
            <button
              type="button"
              className="chrome-outline-pill"
              disabled={mongoBusy}
              onClick={handleSaveMongoSnapshot}
            >
              Save Snapshot
            </button>
          </div>
        </div>
      </section>

      {statusMsg && <p className="accent-text">{statusMsg}</p>}
    </div>
  );
};

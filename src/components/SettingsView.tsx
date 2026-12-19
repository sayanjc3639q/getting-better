import React, { useEffect, useState } from "react";
import { Download, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { ProfileWorkspace, ThemeMode } from "../types";
import { getStorageLocationLabel } from "../storage";

interface SettingsViewProps {
  profile: ProfileWorkspace;
  profilesCount: number;
  onRenameProfile: (name: string) => void;
  onCreateProfile: () => void;
  onDeleteProfile: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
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
  onImportData,
  onResetWorkspace,
}) => {
  const [storagePath, setStoragePath] = useState("Loading...");
  const [statusMsg, setStatusMsg] = useState("");
  const [profileNameInput, setProfileNameInput] = useState(profile.name);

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
            Manage your active profile, classic Windows appearance, and JSON backups.
          </p>
        </div>
      </header>

      <section className="panel settings-section">
        <h2>Active Settings Profile</h2>
        <form className="profile-rename-row" onSubmit={handleRenameSubmit}>
          <input
            type="text"
            value={profileNameInput}
            onChange={(e) => setProfileNameInput(e.target.value)}
            placeholder="Profile name..."
          />
          <button type="submit" className="btn-primary">
            Save Name
          </button>
          <button type="button" className="btn-secondary" onClick={onCreateProfile}>
            <Plus size={14} /> New Profile
          </button>
          {profilesCount > 1 && (
            <button
              type="button"
              className="btn-danger-outline"
              onClick={onDeleteProfile}
            >
              <Trash2 size={14} /> Delete Profile
            </button>
          )}
        </form>
      </section>

      <section className="panel settings-section">
        <h2>Visual Style</h2>
        <p className="muted-text">
          Default is Windows Native 2006-2007 Classic. You can switch anytime from Options or here.
        </p>
        <div className="filter-tabs">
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
              className={`tab-btn ${profile.theme === mode ? "active" : ""}`}
              onClick={() => onChangeTheme(mode)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel settings-section">
        <h2>Local Data Storage</h2>
        <p className="muted-text">
          All profiles, open/pinned tabs, tasks, habits, goals, and notes are saved locally:
        </p>
        <code className="path-box">{storagePath}</code>

        <div className="settings-actions">
          <button type="button" className="btn-secondary" onClick={handleExport}>
            <Download size={14} /> Export Profile JSON
          </button>

          <label className="btn-secondary file-upload-btn">
            <Upload size={14} /> Import Profile JSON
            <input type="file" accept="application/json" onChange={handleImport} hidden />
          </label>

          <button
            type="button"
            className="btn-danger-outline"
            onClick={() => {
              onResetWorkspace();
              setStatusMsg("Active profile reset to defaults.");
            }}
          >
            <RotateCcw size={14} /> Reset Profile Data
          </button>
        </div>
        {statusMsg && <p className="accent-text">{statusMsg}</p>}
      </section>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { BadgeCheck, Check, Search, ShoppingBag } from "lucide-react";
import { PluginConfig } from "../types";

const GITHUB_PLUGINS_BASE =
  "https://raw.githubusercontent.com/sayanjc3639q/getting-better/main/plugins";

interface PluginCatalogItem {
  id: string;
  name: string;
  author: string;
  verified: boolean;
  category: "Productivity" | "Media" | "Developer" | "Sync";
  description: string;
  features: string;
  version: string;
}

const STORE_PLUGINS: PluginCatalogItem[] = [
  {
    id: "calendar",
    name: "CALENDER",
    author: "System",
    verified: true,
    category: "Productivity",
    description:
      "Full Year, Month, Week, and Day calendar with Tasks, Meetings, Important Dates, and Deadlines.",
    features: "Year · Month · Week · Day · Tasks · Meetings · Important Dates",
    version: "1.0.0",
  },
];

interface PluginStoreViewProps {
  installedPlugins: string[];
  pluginConfigs: Record<string, PluginConfig>;
  onInstallPlugin: (config: PluginConfig) => void;
  onUninstallPlugin: (pluginId: string) => void;
  onOpenCalendar?: () => void;
}

export const PluginStoreView: React.FC<PluginStoreViewProps> = ({
  installedPlugins,
  pluginConfigs,
  onInstallPlugin,
  onUninstallPlugin,
  onOpenCalendar,
}) => {
  const [plugins, setPlugins] = useState<PluginCatalogItem[]>(STORE_PLUGINS);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [setupPlugin, setSetupPlugin] = useState<PluginCatalogItem | null>(null);
  const [integrateWithSystem, setIntegrateWithSystem] = useState(false);
  const [addToCreateMenu, setAddToCreateMenu] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${GITHUB_PLUGINS_BASE}/registry.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.plugins) && data.plugins.length > 0) {
          setPlugins(data.plugins);
        }
      })
      .catch(() => {
        // Offline or not yet pushed; keep fallback catalog
      });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plugins.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q)
      );
    });
  }, [plugins, query, category]);

  const openSetup = (plugin: PluginCatalogItem) => {
    setIntegrateWithSystem(false);
    setAddToCreateMenu(true);
    setSetupPlugin(plugin);
  };

  const confirmInstall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupPlugin) return;
    setBusy(true);
    try {
      let payload = JSON.stringify(setupPlugin, null, 2);
      try {
        const res = await fetch(`${GITHUB_PLUGINS_BASE}/${setupPlugin.id}/plugin.json`);
        if (res.ok) {
          payload = await res.text();
        }
      } catch {
        // fallback to catalog metadata if offline
      }
      if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
        await invoke("save_local_plugin", {
          pluginId: setupPlugin.id,
          payload,
        });
      }
      onInstallPlugin({
        id: setupPlugin.id,
        integrateWithSystem,
        addToCreateMenu,
        syncWithInbuiltCalendar: true,
      });
      setSetupPlugin(null);
    } finally {
      setBusy(false);
    }
  };

  const handleUninstall = async (pluginId: string) => {
    if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
      await invoke("remove_local_plugin", { pluginId }).catch(() => {});
    }
    onUninstallPlugin(pluginId);
  };

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1 className="sheet-heading">
            <ShoppingBag size={18} className="accent-text" /> Plugin Store
          </h1>
          <p className="view-subtitle">
            Browse and install services to extend your Getting Better workspace.
          </p>
        </div>
      </header>

      <div className="toolbar">
        <div className="filter-tabs">
          {["All", "Productivity", "Media", "Developer", "Sync"].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`tab-btn ${category === cat ? "active" : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="search-box">
          <Search size={14} className="muted-icon" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search plugins..."
          />
        </div>
      </div>

      <div className="goals-grid">
        {filtered.map((plugin) => {
          const isInstalled = installedPlugins.includes(plugin.id);
          const cfg = pluginConfigs[plugin.id];
          const lockedBySystem = Boolean(cfg?.integrateWithSystem);

          return (
            <section key={plugin.id} className="panel goal-card">
              <div className="goal-card-header">
                <div>
                  <h2>{plugin.name}</h2>
                  <div className="task-meta" style={{ marginTop: 4 }}>
                    <span className="pill neutral">{plugin.category}</span>
                    <span className="muted-text">v{plugin.version}</span>
                    <span className="author-badge">
                      by {plugin.author}
                      {plugin.verified && (
                        <BadgeCheck
                          size={14}
                          className="accent-text"
                          aria-label="Verified System Author"
                        />
                      )}
                    </span>
                  </div>
                </div>

                <div className="chrome-row-actions">
                  {isInstalled ? (
                    <>
                      {plugin.id === "calendar" && onOpenCalendar && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={onOpenCalendar}
                        >
                          Open
                        </button>
                      )}
                      {lockedBySystem ? (
                        <button type="button" className="btn-secondary" disabled>
                          <Check size={14} /> Integrated
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleUninstall(plugin.id)}
                        >
                          Uninstall
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => openSetup(plugin)}
                    >
                      Install
                    </button>
                  )}
                </div>
              </div>
              <p className="muted-text">{plugin.description}</p>
              <div className="muted-text" style={{ fontSize: 11.5 }}>
                Features: {plugin.features}
              </div>
            </section>
          );
        })}
      </div>

      {setupPlugin && (
        <div className="win-modal-backdrop" onClick={() => setSetupPlugin(null)}>
          <form
            className="win-dialog"
            onClick={(e) => e.stopPropagation()}
            onSubmit={confirmInstall}
          >
            <div className="win-dialog-titlebar">
              Setup {setupPlugin.name} (by {setupPlugin.author})
            </div>
            <div className="win-dialog-body">
              <label className="setup-check-row">
                <input
                  type="checkbox"
                  checked={integrateWithSystem}
                  onChange={(e) => setIntegrateWithSystem(e.target.checked)}
                />
                <span>
                  Integrate with app system (You cannot uninstall later; if unchecked, easy uninstall)
                </span>
              </label>

              <label className="setup-check-row">
                <input
                  type="checkbox"
                  checked={addToCreateMenu}
                  onChange={(e) => setAddToCreateMenu(e.target.checked)}
                />
                <span>
                  Add path to Create (Create &gt; Calendar &gt; Dates, Meetings, Deadlines)
                </span>
              </label>

              <label className="setup-check-row">
                <input type="checkbox" checked={true} disabled />
                <span>Sync with inbuilt Calendar (Required)</span>
              </label>
            </div>
            <div className="win-dialog-actions">
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Downloading..." : "Complete Setup"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSetupPlugin(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

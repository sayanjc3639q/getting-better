import React, { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { BadgeCheck, Check, Power, Search, ShoppingBag, SlidersHorizontal, Trash2, X } from "lucide-react";
import { PluginConfig } from "../types";
import calendarIconUrl from "../../plugins/calendar/icon.svg";
import tasksIconUrl from "../../plugins/tasks/icon.svg";
import expenseIconUrl from "../../plugins/expense/icon.svg";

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
  icon?: string;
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
    icon: "icon.svg",
    version: "1.0.0",
  },
  {
    id: "tasks",
    name: "TASKS",
    author: "System",
    verified: true,
    category: "Productivity",
    description:
      "Manage tasks with priorities, categories, due dates, filters, and instant search.",
    features: "Priorities · Categories · Due Dates · Filters · Search",
    icon: "icon.svg",
    version: "1.0.0",
  },
  {
    id: "expense",
    name: "EXPENSE",
    author: "System",
    verified: true,
    category: "Productivity",
    description:
      "Track Income, Expenses, Subscriptions, Billing, Lending, and Borrow in a clean table.",
    features: "Table View · Income · Expenses · Subscription · Billing · Lending · Borrow",
    icon: "icon.svg",
    version: "1.0.0",
  },
];

interface PluginStoreViewProps {
  installedPlugins: string[];
  pluginConfigs: Record<string, PluginConfig>;
  onInstallPlugin: (config: PluginConfig) => void;
  onUninstallPlugin: (pluginId: string) => void;
  onOpenCalendar?: () => void;
  onOpenTasks?: () => void;
  onOpenExpense?: () => void;
}

export const PluginStoreView: React.FC<PluginStoreViewProps> = ({
  installedPlugins,
  pluginConfigs,
  onInstallPlugin,
  onUninstallPlugin,
  onOpenCalendar,
  onOpenTasks,
  onOpenExpense,
}) => {
  const [plugins, setPlugins] = useState<PluginCatalogItem[]>(STORE_PLUGINS);
  const [manageMode, setManageMode] = useState(false);
  const [managePos, setManagePos] = useState<{ x: number; y: number } | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [setupPlugin, setSetupPlugin] = useState<PluginCatalogItem | null>(null);
  const [integrateWithSystem, setIntegrateWithSystem] = useState(false);
  const [addToCreateMenu, setAddToCreateMenu] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uninstallConfirm, setUninstallConfirm] = useState<{
    id: string;
    name: string;
    step: 1 | 2;
  } | null>(null);

  useEffect(() => {
    fetch(`${GITHUB_PLUGINS_BASE}/registry.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.plugins) && data.plugins.length > 0) {
          setPlugins((prev) => {
            const byId = new Map(prev.map((p) => [p.id, p]));
            for (const remote of data.plugins as PluginCatalogItem[]) {
              const local = byId.get(remote.id);
              byId.set(remote.id, local ? { ...remote, ...local } : remote);
            }
            return Array.from(byId.values());
          });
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

  const requestUninstall = (pluginId: string) => {
    const meta = plugins.find((p) => p.id === pluginId);
    setUninstallConfirm({
      id: pluginId,
      name: meta?.name ?? pluginId.toUpperCase(),
      step: 1,
    });
  };

  const handleUninstall = async (pluginId: string) => {
    if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
      await invoke("remove_local_plugin", { pluginId }).catch(() => {});
    }
    onUninstallPlugin(pluginId);
    setUninstallConfirm(null);
  };

  return (
    <div className="store-page">
      <div className="store-inner">
        <header className="store-header">
          <div className="store-title-group">
            <div className="store-hero-icon">
              <ShoppingBag size={18} />
            </div>
            <div>
              <h1 className="store-title">Plugin Store</h1>
              <p className="store-subtitle">
                Extend your workspace with verified system modules and services.
              </p>
            </div>
          </div>
          <div className="chrome-row-actions">
            <div className="store-count-pill">
              {installedPlugins.length} installed
            </div>
            <button
              type="button"
              className="store-btn-ghost"
              onClick={() => setManageMode(true)}
            >
              Manage
            </button>
          </div>
        </header>

        <div className="store-toolbar">
          <div className="store-categories" role="tablist" aria-label="Plugin categories">
            {["All", "Productivity", "Media", "Developer", "Sync"].map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={`store-cat-btn ${category === cat ? "active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="store-search">
            <Search size={14} className="muted-icon" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plugins..."
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="store-empty">
            No plugins match your current filter.
          </div>
        ) : (
          <div className="store-grid">
            {filtered.map((plugin) => {
              const isInstalled = installedPlugins.includes(plugin.id);
              const cfg = pluginConfigs[plugin.id];
              const lockedBySystem = Boolean(cfg?.integrateWithSystem);
              const featureTags = plugin.features
                .split("·")
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <article key={plugin.id} className="store-card">
                  <div className="store-card-top">
                    <div className="store-card-identity">
                      {(plugin.icon || plugin.id === "calendar" || plugin.id === "tasks" || plugin.id === "expense") && (
                        <img
                          src={
                            plugin.id === "calendar"
                              ? calendarIconUrl
                              : plugin.id === "tasks"
                              ? tasksIconUrl
                              : plugin.id === "expense"
                              ? expenseIconUrl
                              : `${GITHUB_PLUGINS_BASE}/${plugin.id}/${plugin.icon}`
                          }
                          alt={plugin.name}
                          className="store-card-icon"
                        />
                      )}
                      <div>
                        <div className="store-card-title-row">
                          <h2 className="store-card-title">{plugin.name}</h2>
                          <span className="store-version-badge">v{plugin.version}</span>
                        </div>
                        <div className="store-card-meta">
                          <span>{plugin.category}</span>
                          <span>&middot;</span>
                          <span className="store-author">
                            by {plugin.author}
                            {plugin.verified && (
                              <BadgeCheck
                                size={14}
                                className="store-verified-icon"
                                aria-label="Verified System Author"
                              />
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="store-card-actions">
                      {isInstalled ? (
                        <>
                          {plugin.id === "calendar" && onOpenCalendar && (
                            <button
                              type="button"
                              className="store-btn-primary"
                              onClick={onOpenCalendar}
                            >
                              Open
                            </button>
                          )}
                          {plugin.id === "tasks" && onOpenTasks && (
                            <button
                              type="button"
                              className="store-btn-primary"
                              onClick={onOpenTasks}
                            >
                              Open
                            </button>
                          )}
                          {plugin.id === "expense" && onOpenExpense && (
                            <button
                              type="button"
                              className="store-btn-primary"
                              onClick={onOpenExpense}
                            >
                              Open
                            </button>
                          )}
                          {lockedBySystem ? (
                            <span
                              className="icon-btn"
                              title="Integrated with system (cannot uninstall)"
                            >
                              <Check size={14} className="accent-text" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Uninstall"
                              aria-label="Uninstall"
                              onClick={() => requestUninstall(plugin.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          className="store-btn-primary"
                          onClick={() => openSetup(plugin)}
                        >
                          Install
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="store-card-desc">{plugin.description}</p>

                  <div className="store-feature-tags">
                    {featureTags.map((tag) => (
                      <span key={tag} className="store-feature-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {manageMode && (
        <div className="win-modal-backdrop" onClick={() => setManageMode(false)}>
          <div
            className="win-dialog"
            style={{
              width: 680,
              maxWidth: "94vw",
              height: 380,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              ...(managePos
                ? {
                    position: "fixed",
                    left: managePos.x,
                    top: managePos.y,
                    margin: 0,
                  }
                : {}),
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="win-dialog-titlebar"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "grab",
                userSelect: "none",
              }}
              onMouseDown={(e) => {
                if ((e.target as HTMLElement).closest("button")) return;
                e.preventDefault();
                const dialog = e.currentTarget.parentElement;
                const rect = dialog?.getBoundingClientRect();
                const startX = e.clientX;
                const startY = e.clientY;
                const origX = managePos?.x ?? rect?.left ?? 200;
                const origY = managePos?.y ?? rect?.top ?? 140;

                const onMove = (ev: MouseEvent) => {
                  setManagePos({
                    x: Math.max(8, origX + (ev.clientX - startX)),
                    y: Math.max(8, origY + (ev.clientY - startY)),
                  });
                };
                const onUp = () => {
                  window.removeEventListener("mousemove", onMove);
                  window.removeEventListener("mouseup", onUp);
                };
                window.addEventListener("mousemove", onMove);
                window.addEventListener("mouseup", onUp);
              }}
            >
              <span>Manage Installed Plugins</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setManageMode(false)}
                title="Close"
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>
            <div
              className="win-dialog-body"
              style={{ flex: 1, minHeight: 0, overflow: "hidden", padding: 0 }}
            >
              <div
                className="manage-table-wrap"
                style={{ flex: 1, minHeight: 0, overflowY: "auto" }}
              >
                <table className="manage-table">
                  <thead>
                    <tr>
                      <th>Plugin</th>
                      <th>Author</th>
                      <th>Version</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {installedPlugins.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="excel-empty">
                          No plugins installed yet.
                        </td>
                      </tr>
                    ) : (
                      installedPlugins.map((id) => {
                        const meta = plugins.find((p) => p.id === id) ?? {
                          id,
                          name: id.toUpperCase(),
                          author: "System",
                          verified: true,
                          version: "1.0.0",
                        };
                        const cfg = pluginConfigs[id];
                        const isDisabled = Boolean(cfg?.disabled);
                        const lockedBySystem = Boolean(cfg?.integrateWithSystem);
                        const iconSrc =
                          id === "calendar"
                            ? calendarIconUrl
                            : id === "tasks"
                            ? tasksIconUrl
                            : id === "expense"
                            ? expenseIconUrl
                            : undefined;

                        return (
                          <tr key={id}>
                            <td>
                              <div className="manage-plugin-cell">
                                {iconSrc && (
                                  <img
                                    src={iconSrc}
                                    alt={meta.name}
                                    className="manage-plugin-icon"
                                  />
                                )}
                                <span>{meta.name}</span>
                              </div>
                            </td>
                            <td>
                              <span className="store-author">
                                {meta.author}
                                {meta.verified && (
                                  <BadgeCheck size={13} className="store-verified-icon" />
                                )}
                              </span>
                            </td>
                            <td>v{meta.version}</td>
                            <td>
                              <span
                                className={`pill ${
                                  isDisabled ? "priority-medium" : "priority-low"
                                }`}
                              >
                                {isDisabled ? "Disabled" : "Enabled"}
                              </span>
                            </td>
                            <td>
                              <div
                                className="chrome-row-actions"
                                style={{ justifyContent: "flex-end" }}
                              >
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Plugin Settings"
                                  aria-label="Plugin Settings"
                                  onClick={() =>
                                    openSetup(
                                      plugins.find((p) => p.id === id) ?? STORE_PLUGINS[0]
                                    )
                                  }
                                >
                                  <SlidersHorizontal size={15} />
                                </button>
                                <button
                                  type="button"
                                  className={`icon-btn ${isDisabled ? "accent-text" : ""}`}
                                  title={isDisabled ? "Enable Plugin" : "Disable Plugin"}
                                  aria-label={isDisabled ? "Enable Plugin" : "Disable Plugin"}
                                  onClick={() =>
                                    onInstallPlugin({
                                      ...(cfg ?? {
                                        id,
                                        integrateWithSystem: false,
                                        addToCreateMenu: true,
                                        syncWithInbuiltCalendar: true,
                                      }),
                                      disabled: !isDisabled,
                                    })
                                  }
                                >
                                  <Power size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn danger"
                                  disabled={lockedBySystem}
                                  title={
                                    lockedBySystem
                                      ? "Integrated with system (cannot uninstall)"
                                      : "Uninstall Plugin"
                                  }
                                  aria-label="Uninstall Plugin"
                                  onClick={() => requestUninstall(id)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {uninstallConfirm && (
        <div
          className="win-modal-backdrop"
          onClick={() => setUninstallConfirm(null)}
        >
          <div
            className="win-dialog setup-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="setup-dialog-header">
              <div className="setup-dialog-title">
                {uninstallConfirm.step === 1
                  ? `Uninstall ${uninstallConfirm.name}?`
                  : `Confirm Uninstall: ${uninstallConfirm.name}`}
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setUninstallConfirm(null)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="setup-dialog-body">
              {uninstallConfirm.step === 1 ? (
                <p className="muted-text" style={{ margin: 0 }}>
                  Are you sure you want to uninstall {uninstallConfirm.name}? Any open tabs for this plugin will be closed.
                </p>
              ) : (
                <p className="muted-text" style={{ margin: 0 }}>
                  Final confirmation: This will remove {uninstallConfirm.name} from your local plugin cache and profile.
                </p>
              )}
            </div>

            <div className="setup-dialog-footer">
              <button
                type="button"
                className="store-btn-ghost"
                onClick={() => setUninstallConfirm(null)}
              >
                Cancel
              </button>
              {uninstallConfirm.step === 1 ? (
                <button
                  type="button"
                  className="store-btn-danger"
                  onClick={() =>
                    setUninstallConfirm((prev) =>
                      prev ? { ...prev, step: 2 } : null
                    )
                  }
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-danger-outline"
                  onClick={() => handleUninstall(uninstallConfirm.id)}
                >
                  Yes, Uninstall
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {setupPlugin && (
        <div className="win-modal-backdrop" onClick={() => setSetupPlugin(null)}>
          <form
            className="win-dialog setup-dialog"
            onClick={(e) => e.stopPropagation()}
            onSubmit={confirmInstall}
          >
            <div className="setup-dialog-header">
              <div className="setup-dialog-identity">
                {(setupPlugin.icon ||
                  setupPlugin.id === "calendar" ||
                  setupPlugin.id === "tasks" ||
                  setupPlugin.id === "expense") && (
                  <div className="setup-dialog-icon-wrap">
                    <img
                      src={
                        setupPlugin.id === "calendar"
                          ? calendarIconUrl
                          : setupPlugin.id === "tasks"
                          ? tasksIconUrl
                          : setupPlugin.id === "expense"
                          ? expenseIconUrl
                          : `${GITHUB_PLUGINS_BASE}/${setupPlugin.id}/${setupPlugin.icon}`
                      }
                      alt={setupPlugin.name}
                      className="setup-dialog-icon"
                    />
                  </div>
                )}
                <div>
                  <div className="setup-dialog-title">Setup {setupPlugin.name}</div>
                  <div className="setup-dialog-sub">
                    by {setupPlugin.author}
                    {setupPlugin.verified && (
                      <BadgeCheck size={13} className="store-verified-icon" />
                    )}
                    <span>&middot; v{setupPlugin.version}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSetupPlugin(null)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="setup-dialog-body">
              <label className="setup-option-card">
                <input
                  type="checkbox"
                  checked={integrateWithSystem}
                  onChange={(e) => setIntegrateWithSystem(e.target.checked)}
                />
                <div className="setup-option-text">
                  <div className="setup-option-title">Integrate with app system</div>
                  <div className="setup-option-desc">
                    Locks this plugin as a core system module (cannot be uninstalled later). Leave unchecked for easy uninstall.
                  </div>
                </div>
              </label>

              <label className="setup-option-card">
                <input
                  type="checkbox"
                  checked={addToCreateMenu}
                  onChange={(e) => setAddToCreateMenu(e.target.checked)}
                />
                <div className="setup-option-text">
                  <div className="setup-option-title">Add path to Create menu</div>
                  <div className="setup-option-desc">
                    {setupPlugin.id === "tasks"
                      ? "Adds quick actions under Create > Task > New, Meeting, Assignment, Event, Exam."
                      : setupPlugin.id === "expense"
                      ? "Adds quick actions under Create > Expense > Income, Expenses, Subscription, Billing, Lending, Borrow."
                      : "Adds quick actions under Create > Calendar > Dates, Meetings, Deadlines."}
                  </div>
                </div>
              </label>

              <label className="setup-option-card locked">
                <input type="checkbox" checked={true} disabled />
                <div className="setup-option-text">
                  <div className="setup-option-title">
                    {setupPlugin.id === "tasks"
                      ? "Sync with inbuilt Tasks"
                      : setupPlugin.id === "expense"
                      ? "Sync with inbuilt Expense"
                      : "Sync with inbuilt Calendar"}
                    <span className="store-version-badge">Required</span>
                  </div>
                  <div className="setup-option-desc">
                    {setupPlugin.id === "tasks"
                      ? "Keeps your profile tasks synchronized with local storage."
                      : setupPlugin.id === "expense"
                      ? "Keeps your profile expense records synchronized with local storage."
                      : "Keeps your profile calendar events synchronized with local storage."}
                  </div>
                </div>
              </label>
            </div>

            <div className="setup-dialog-footer">
              <button
                type="button"
                className="store-btn-ghost"
                onClick={() => setSetupPlugin(null)}
              >
                Cancel
              </button>
              <button type="submit" className="store-btn-primary" disabled={busy}>
                {busy ? "Downloading..." : "Complete Setup"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

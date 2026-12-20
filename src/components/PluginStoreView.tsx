import React, { useMemo, useState } from "react";
import { Check, Search, ShoppingBag } from "lucide-react";

interface PluginCatalogItem {
  id: string;
  name: string;
  category: "Productivity" | "Media" | "Developer" | "Sync";
  description: string;
  version: string;
}

const STORE_PLUGINS: PluginCatalogItem[] = [
  {
    id: "cloud_sync",
    name: "Cloud Sync & Backup",
    category: "Sync",
    description: "Automatically sync profiles, tabs, and local files across devices.",
    version: "1.2.0",
  },
  {
    id: "ai_assistant",
    name: "AI Workspace Assistant",
    category: "Productivity",
    description: "Summarize documents, extract tasks, and draft notes inline.",
    version: "2.0.1",
  },
  {
    id: "pdf_pro",
    name: "PDF & Document Tools",
    category: "Media",
    description: "Annotations, page extraction, and fast text search inside PDF tabs.",
    version: "1.4.0",
  },
  {
    id: "code_highlight",
    name: "Syntax & Diff Viewer",
    category: "Developer",
    description: "Language-aware syntax highlighting and side-by-side file diffing.",
    version: "1.1.3",
  },
  {
    id: "calendar_bridge",
    name: "Calendar & Reminders Bridge",
    category: "Productivity",
    description: "Two-way calendar event sync with desktop notifications.",
    version: "1.0.4",
  },
  {
    id: "media_converter",
    name: "Image & Media Optimizer",
    category: "Media",
    description: "Resize, convert, and compress images opened in file tabs.",
    version: "1.3.0",
  },
];

interface PluginStoreViewProps {
  installedPlugins: string[];
  onTogglePlugin: (pluginId: string) => void;
}

export const PluginStoreView: React.FC<PluginStoreViewProps> = ({
  installedPlugins,
  onTogglePlugin,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STORE_PLUGINS.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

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
          return (
            <section key={plugin.id} className="panel goal-card">
              <div className="goal-card-header">
                <div>
                  <h2>{plugin.name}</h2>
                  <div className="task-meta" style={{ marginTop: 4 }}>
                    <span className="pill neutral">{plugin.category}</span>
                    <span className="muted-text">v{plugin.version}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className={isInstalled ? "btn-secondary" : "btn-primary"}
                  onClick={() => onTogglePlugin(plugin.id)}
                >
                  {isInstalled && <Check size={14} />}
                  {isInstalled ? "Installed" : "Install"}
                </button>
              </div>
              <p className="muted-text">{plugin.description}</p>
            </section>
          );
        })}
      </div>
    </div>
  );
};

import React, { useMemo, useState } from "react";
import { Compass, Search } from "lucide-react";
import { NavSection } from "../types";
import { FEATURE_CATALOG } from "../storage";

interface NewTabViewProps {
  onSelectSection: (section: NavSection) => void;
}

export const NewTabView: React.FC<NewTabViewProps> = ({ onSelectSection }) => {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FEATURE_CATALOG;
    return FEATURE_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matches.length > 0) {
      onSelectSection(matches[0].section);
    }
  };

  return (
    <div className="view-container">
      <div className="panel start-page">
        <div className="newtab-header">
          <Compass size={20} className="accent-text" />
          <div>
            <h2>New Tab</h2>
            <p className="view-subtitle">
              Search or pick a feature tab to open.
            </p>
          </div>
        </div>

        <form className="quick-capture" onSubmit={handleSubmit}>
          <Search size={16} className="muted-icon" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search which tab to open (e.g., tasks, habits, sheet, notes, focus)..."
          />
          {matches.length > 0 && (
            <button type="submit" className="btn-primary">
              Open {matches[0].title}
            </button>
          )}
        </form>

        {matches.length === 0 ? (
          <div className="empty-state">No matching feature tabs found.</div>
        ) : (
          <div className="launcher-grid">
            {matches.map((item) => (
              <button
                key={item.section}
                type="button"
                className="launcher-btn"
                onClick={() => onSelectSection(item.section)}
              >
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Home,
  Monitor,
  Search,
  StickyNote,
  Target,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { GoalItem, HabitItem, NavSection, NoteItem, TaskItem } from "../types";
import { calculateHabitStreak } from "../storage";

export type SearchScope = "all" | "tasks" | "habits" | "goals" | "notes";

interface SearchResultItem {
  id: string;
  section: NavSection;
  kindLabel: string;
  title: string;
  meta: string;
}

interface BrowserSearchBarProps {
  activeSectionLabel: string;
  activeFilePath?: string;
  usesInternet?: boolean;
  showHomeButton: boolean;
  tasks: TaskItem[];
  habits: HabitItem[];
  goals: GoalItem[];
  notes: NoteItem[];
  onNavigate: (section: NavSection) => void;
  onOpenFilePath?: (path: string) => void;
}

export const BrowserSearchBar: React.FC<BrowserSearchBarProps> = ({
  activeSectionLabel,
  activeFilePath,
  usesInternet = false,
  showHomeButton,
  tasks,
  habits,
  goals,
  notes,
  onNavigate,
  onOpenFilePath,
}) => {
  const [query, setQuery] = useState(activeFilePath ?? "");
  const scope: SearchScope = "all";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setQuery(activeFilePath ?? "");
    setOpen(false);
  }, [activeFilePath]);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "k" || e.key.toLowerCase() === "l")) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const list: SearchResultItem[] = [];

    if (scope === "all" || scope === "tasks") {
      for (const t of tasks) {
        if (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        ) {
          list.push({
            id: t.id,
            section: "tasks",
            kindLabel: "Task",
            title: t.title,
            meta: `${t.completed ? "Done" : "Open"} · ${t.priority} · ${t.category}`,
          });
        }
      }
    }

    if (scope === "all" || scope === "habits") {
      for (const h of habits) {
        if (
          h.name.toLowerCase().includes(q) ||
          h.category.toLowerCase().includes(q)
        ) {
          const streak = calculateHabitStreak(h.completedDates);
          list.push({
            id: h.id,
            section: "habits",
            kindLabel: "Habit",
            title: h.name,
            meta: `${h.category} · ${streak}d streak`,
          });
        }
      }
    }

    if (scope === "all" || scope === "goals") {
      for (const g of goals) {
        if (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
        ) {
          const done = g.milestones.filter((m) => m.completed).length;
          list.push({
            id: g.id,
            section: "goals",
            kindLabel: "Goal",
            title: g.title,
            meta: `${g.category} · ${done}/${g.milestones.length} milestones`,
          });
        }
      }
    }

    if (scope === "all" || scope === "notes") {
      for (const n of notes) {
        if (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tag.toLowerCase().includes(q)
        ) {
          list.push({
            id: n.id,
            section: "notes",
            kindLabel: "Note",
            title: n.title.trim() || "Untitled Note",
            meta: `${n.tag || "General"} · ${n.content.slice(0, 40)}`,
          });
        }
      }
    }

    return list.slice(0, 14);
  }, [query, scope, tasks, habits, goals, notes]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, scope]);

  const handleSelectResult = (item: SearchResultItem) => {
    onNavigate(item.section);
    setOpen(false);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlightIdx((i) => (results.length > 0 ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setHighlightIdx((i) =>
        results.length > 0 ? (i - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter") {
      if (activeFilePath && onOpenFilePath && query.trim() && query.trim() !== activeFilePath) {
        e.preventDefault();
        setOpen(false);
        onOpenFilePath(query.trim());
      } else if (results.length > 0) {
        e.preventDefault();
        handleSelectResult(results[highlightIdx] ?? results[0]);
      }
    }
  };

  const renderKindIcon = (section: NavSection) => {
    if (section === "tasks") return <CheckCircle2 size={14} className="accent-text" />;
    if (section === "habits") return <Flame size={14} className="success-text" />;
    if (section === "goals") return <Target size={14} className="accent-text" />;
    return <StickyNote size={14} className="muted-icon" />;
  };

  return (
    <div className="win-browser-navbar" ref={wrapRef}>
      {showHomeButton && (
        <button
          type="button"
          className="win-tool-btn"
          onClick={() => onNavigate("overview")}
          title="Home (Overview)"
        >
          <Home size={14} />
        </button>
      )}

      <div className="win-omnibar-wrap">
        <div className="win-omnibar">
          <span
            className={`omnibar-lock ${
              !usesInternet ? "muted-icon" : isOnline ? "success-text" : "muted-icon"
            }`}
            title={
              !usesInternet
                ? "Local device (Offline)"
                : isOnline
                ? "Online"
                : "Offline"
            }
          >
            {!usesInternet ? (
              <Monitor size={13} />
            ) : isOnline ? (
              <Wifi size={13} />
            ) : (
              <WifiOff size={13} />
            )}
          </span>

          <Search size={14} className="muted-icon" />
          <input
            ref={inputRef}
            type="text"
            className="omnibar-input"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={
              activeFilePath
                ? activeFilePath
                : `Search ${activeSectionLabel.toLowerCase()} or all tasks, habits, goals, notes... (Ctrl+K)`
            }
          />

          {query && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              title="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {open && query.trim().length > 0 && (
          <div className="win-dropdown omnibar-results">
            {results.length === 0 ? (
              <div className="omnibar-empty">
                No matches in {scope === "all" ? "Tasks, Habits, Goals, or Notes" : scope}.
              </div>
            ) : (
              results.map((item, idx) => (
                <button
                  key={`${item.section}_${item.id}`}
                  type="button"
                  className={`omnibar-result-row ${
                    idx === highlightIdx ? "highlighted" : ""
                  }`}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  onClick={() => handleSelectResult(item)}
                >
                  {renderKindIcon(item.section)}
                  <div className="omnibar-result-main">
                    <span className="omnibar-result-title">{item.title}</span>
                    <span className="omnibar-result-meta">{item.meta}</span>
                  </div>
                  <span className="pill neutral">{item.kindLabel}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

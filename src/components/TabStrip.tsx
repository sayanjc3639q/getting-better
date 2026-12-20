import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Compass,
  FileCode2,
  Flame,
  LayoutGrid,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  StickyNote,
  Table2,
  Target,
  Timer,
  X,
} from "lucide-react";
import { BrowserTab, NavSection } from "../types";

function renderTabFavicon(section: NavSection) {
  switch (section) {
    case "new_tab":
      return <Compass size={13} className="tab-favicon" />;
    case "overview":
      return <LayoutGrid size={13} className="tab-favicon" />;
    case "tasks":
      return <CheckCircle2 size={13} className="tab-favicon" />;
    case "task_sheet":
      return <Table2 size={13} className="tab-favicon" />;
    case "habits":
      return <Flame size={13} className="tab-favicon" />;
    case "goals":
      return <Target size={13} className="tab-favicon" />;
    case "notes":
      return <StickyNote size={13} className="tab-favicon" />;
    case "focus":
      return <Timer size={13} className="tab-favicon" />;
    case "settings":
      return <SlidersHorizontal size={13} className="tab-favicon" />;
    case "file_viewer":
      return <FileCode2 size={13} className="tab-favicon" />;
    case "plugin_store":
      return <ShoppingBag size={13} className="tab-favicon" />;
  }
}

interface TabStripProps {
  tabs: BrowserTab[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onTogglePinTab: (tabId: string) => void;
  onRefreshTab: (tabId: string) => void;
  onDuplicateTab: (tabId: string) => void;
  onOpenSplitTab: (tabId: string) => void;
  onToggleHibernateTab: (tabId: string) => void;
  onOpenNewTab: () => void;
  onCloseAllTabs: () => void;
}

export const TabStrip: React.FC<TabStripProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onTogglePinTab,
  onRefreshTab,
  onDuplicateTab,
  onOpenSplitTab,
  onToggleHibernateTab,
  onOpenNewTab,
  onCloseAllTabs,
}) => {
  const [contextMenu, setContextMenu] = useState<{
    tabId: string;
    x: number;
    y: number;
  } | null>(null);

  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeAll = () => {
      setContextMenu(null);
    };
    window.addEventListener("mousedown", closeAll);
    return () => window.removeEventListener("mousedown", closeAll);
  }, []);

  // Pinned tabs always stay on the left, just like browser tabs
  const orderedTabs = [
    ...tabs.filter((t) => t.pinned),
    ...tabs.filter((t) => !t.pinned),
  ];

  const contextTab = contextMenu
    ? tabs.find((t) => t.id === contextMenu.tabId) ?? null
    : null;

  return (
    <div className="win-tabstrip" ref={stripRef} role="tablist">
      <div className="win-tabs-scroll">
        {orderedTabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              className={`win-tab ${isActive ? "active" : ""} ${
                tab.pinned ? "pinned" : ""
              } ${tab.hibernated ? "hibernated" : ""}`}
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ tabId: tab.id, x: e.clientX, y: e.clientY });
              }}
              title={
                tab.pinned
                  ? `${tab.title} (Pinned — right-click for options)`
                  : `${tab.title} (Right-click for options)`
              }
            >
              <span className="win-tab-favicon">{renderTabFavicon(tab.section)}</span>

              <span className="win-tab-title">{tab.title}</span>

              {!tab.pinned && (
                <button
                  type="button"
                  className="tab-close-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  title="Close tab"
                  aria-label={`Close ${tab.title}`}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          );
        })}

        <div className="new-tab-wrapper">
          <button
            type="button"
            className="win-new-tab-btn"
            onClick={onOpenNewTab}
            title="New Tab"
            aria-label="Open new tab"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {contextMenu && contextTab && (
        <div
          className="win-dropdown tab-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onRefreshTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>Refresh Page</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onDuplicateTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onOpenSplitTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>Open in Split Screen</span>
          </button>
          <div className="win-dropdown-sep" />
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onTogglePinTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>{contextTab.pinned ? "Unpin Tab" : "Pin Tab"}</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onToggleHibernateTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>{contextTab.hibernated ? "Wake Tab" : "Hibernate"}</span>
          </button>
          <div className="win-dropdown-sep" />
          <button
            type="button"
            className="win-dropdown-item"
            disabled={contextTab.pinned}
            onClick={() => {
              onCloseTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>Close</span>
          </button>
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onCloseAllTabs();
              setContextMenu(null);
            }}
          >
            <span>Close All</span>
          </button>
        </div>
      )}
    </div>
  );
};

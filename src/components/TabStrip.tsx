import React, { useEffect, useRef, useState } from "react";
import { Pin, PinOff, Plus, X } from "lucide-react";
import { BrowserTab, NavSection } from "../types";
import { FEATURE_CATALOG } from "../storage";

interface TabStripProps {
  tabs: BrowserTab[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onTogglePinTab: (tabId: string) => void;
  onOpenSectionTab: (section: NavSection) => void;
  onCloseOtherUnpinned: (keepTabId: string) => void;
}

export const TabStrip: React.FC<TabStripProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onTogglePinTab,
  onOpenSectionTab,
  onCloseOtherUnpinned,
}) => {
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    tabId: string;
    x: number;
    y: number;
  } | null>(null);

  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeAll = (e: MouseEvent) => {
      if (stripRef.current && !stripRef.current.contains(e.target as Node)) {
        setLauncherOpen(false);
      }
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
              }`}
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ tabId: tab.id, x: e.clientX, y: e.clientY });
              }}
              title={
                tab.pinned
                  ? `${tab.title} (Pinned — right-click or click pin to unpin)`
                  : `${tab.title} (Right-click for options)`
              }
            >
              <button
                type="button"
                className={`tab-pin-btn ${tab.pinned ? "is-pinned" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePinTab(tab.id);
                }}
                title={tab.pinned ? "Unpin tab" : "Pin tab"}
                aria-label={tab.pinned ? `Unpin ${tab.title}` : `Pin ${tab.title}`}
              >
                {tab.pinned ? <Pin size={11} /> : <PinOff size={11} />}
              </button>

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
            onClick={() => setLauncherOpen((o) => !o)}
            title="Open feature tab"
            aria-label="Open new feature tab"
          >
            <Plus size={14} />
          </button>

          {launcherOpen && (
            <div className="win-dropdown new-tab-menu">
              <div className="win-dropdown-label">Open Feature Tab</div>
              {FEATURE_CATALOG.map((item) => {
                const alreadyOpen = tabs.some((t) => t.section === item.section);
                return (
                  <button
                    key={item.section}
                    type="button"
                    className="win-dropdown-item"
                    onClick={() => {
                      onOpenSectionTab(item.section);
                      setLauncherOpen(false);
                    }}
                  >
                    <span>
                      {alreadyOpen ? "● " : "+ "}
                      {item.title}
                    </span>
                    <span className="menu-accel">{item.description}</span>
                  </button>
                );
              })}
            </div>
          )}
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
              onTogglePinTab(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>{contextTab.pinned ? "Unpin Tab" : "Pin Tab"}</span>
          </button>
          {!contextTab.pinned && (
            <button
              type="button"
              className="win-dropdown-item"
              onClick={() => {
                onCloseTab(contextTab.id);
                setContextMenu(null);
              }}
            >
              <span>Close Tab</span>
            </button>
          )}
          <div className="win-dropdown-sep" />
          <button
            type="button"
            className="win-dropdown-item"
            onClick={() => {
              onCloseOtherUnpinned(contextTab.id);
              setContextMenu(null);
            }}
          >
            <span>Close Other Unpinned Tabs</span>
          </button>
        </div>
      )}
    </div>
  );
};

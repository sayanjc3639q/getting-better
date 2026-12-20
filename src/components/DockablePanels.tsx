import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Copy,
  Flame,
  PanelLeft,
  PanelRight,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  SquareArrowOutUpRight,
  Trash2,
  X,
} from "lucide-react";
import {
  ClipboardItem,
  GoalItem,
  HabitItem,
  PanelDockMode,
  PanelId,
  TaskItem,
  ToolPanelState,
} from "../types";
import { getTodayISO } from "../storage";

interface PanelContentProps {
  panelId: PanelId;
  tasks: TaskItem[];
  habits: HabitItem[];
  goals: GoalItem[];
  focusSessionsCompleted: number;
  focusMinutesCompleted: number;
  quickScratchpad: string;
  clipboardItems: ClipboardItem[];
  onToggleTask: (id: string) => void;
  onCompleteFocusSession: (minutes: number) => void;
  onUpdateScratchpad: (text: string) => void;
  onPromoteScratchpadToNote: () => void;
  onAddClipboardItem: (text: string) => void;
  onTogglePinClipboard: (id: string) => void;
  onDeleteClipboardItem: (id: string) => void;
  onStatus: (msg: string) => void;
}

const MiniDashboardBody: React.FC<PanelContentProps> = ({
  tasks,
  habits,
  goals,
  focusMinutesCompleted,
  onToggleTask,
}) => {
  const today = getTodayISO();
  const openTasks = tasks.filter((t) => !t.completed);
  const habitsDone = habits.filter((h) => h.completedDates.includes(today)).length;
  const totalMs = goals.reduce((a, g) => a + g.milestones.length, 0);
  const doneMs = goals.reduce(
    (a, g) => a + g.milestones.filter((m) => m.completed).length,
    0
  );
  const goalPct = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : 0;

  return (
    <div className="panel-mini-stack">
      <div className="mini-kpi-grid">
        <div className="mini-kpi">
          <span>Open Tasks</span>
          <strong>{openTasks.length}</strong>
        </div>
        <div className="mini-kpi">
          <span>Habits Today</span>
          <strong>
            {habitsDone}/{habits.length}
          </strong>
        </div>
        <div className="mini-kpi">
          <span>Goals</span>
          <strong>{goalPct}%</strong>
        </div>
        <div className="mini-kpi">
          <span>Focus</span>
          <strong>{focusMinutesCompleted}m</strong>
        </div>
      </div>

      <div className="mini-section-label">Next Tasks</div>
      {openTasks.length === 0 ? (
        <div className="muted-text">All tasks completed.</div>
      ) : (
        <div className="mini-task-list">
          {openTasks.slice(0, 5).map((t) => (
            <label key={t.id} className="mini-task-item">
              <input
                type="checkbox"
                checked={t.completed}
                onChange={() => onToggleTask(t.id)}
              />
              <span>{t.title}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

const MiniPomodoroBody: React.FC<{
  focusSessionsCompleted: number;
  onCompleteFocusSession: (minutes: number) => void;
}> = ({ focusSessionsCompleted, onCompleteFocusSession }) => {
  const [mode, setMode] = useState<"focus" | "short" | "long">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const durations = { focus: 25, short: 5, long: 15 };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === "focus") onCompleteFocusSession(25);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, onCompleteFocusSession]);

  const switchMode = (next: "focus" | "short" | "long") => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(durations[next] * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="panel-mini-stack center-align">
      <div className="mini-mode-row">
        {(["focus", "short", "long"] as const).map((m) => (
          <button
            key={m}
            type="button"
            className={`mini-chip ${mode === m ? "active" : ""}`}
            onClick={() => switchMode(m)}
          >
            {m === "focus" ? "25m" : m === "short" ? "5m" : "15m"}
          </button>
        ))}
      </div>
      <div className="mini-timer-readout">
        {mm}:{ss}
      </div>
      <div className="mini-btn-row">
        <button
          type="button"
          className="btn-primary"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? <Pause size={12} /> : <Play size={12} />}
          {running ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setRunning(false);
            setSecondsLeft(durations[mode] * 60);
          }}
        >
          <RotateCcw size={12} />
        </button>
      </div>
      <div className="muted-text">
        <Flame size={11} /> {focusSessionsCompleted} sessions completed
      </div>
    </div>
  );
};

const MiniCalendarBody: React.FC<{ tasks: TaskItem[] }> = ({ tasks }) => {
  const today = getTodayISO();
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedIso, setSelectedIso] = useState(today);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = cursor.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const toIso = (d: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const selectedTasks = tasks.filter((t) => t.dueDate === selectedIso);

  return (
    <div className="panel-mini-stack">
      <div className="cal-header">
        <button
          type="button"
          className="win-tool-btn"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
        >
          <ChevronLeft size={12} />
        </button>
        <strong>{monthLabel}</strong>
        <button
          type="button"
          className="win-tool-btn"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
        >
          <ChevronRight size={12} />
        </button>
      </div>

      <div className="cal-grid">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((wd) => (
          <div key={wd} className="cal-wd">
            {wd}
          </div>
        ))}
        {cells.map((day, idx) => {
          if (day === null) return <div key={`empty_${idx}`} />;
          const iso = toIso(day);
          const hasDue = tasks.some((t) => !t.completed && t.dueDate === iso);
          return (
            <button
              key={iso}
              type="button"
              className={`cal-day ${iso === today ? "today" : ""} ${
                iso === selectedIso ? "selected" : ""
              } ${hasDue ? "has-due" : ""}`}
              onClick={() => setSelectedIso(iso)}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="cal-selected-info">
        <div className="mini-section-label">{selectedIso}</div>
        {selectedTasks.length === 0 ? (
          <div className="muted-text">No tasks due on this date.</div>
        ) : (
          selectedTasks.slice(0, 3).map((t) => (
            <div key={t.id} className="cal-task-line">
              {t.completed ? "✓" : "•"} {t.title}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const MiniQuickNotesBody: React.FC<{
  text: string;
  onChange: (val: string) => void;
  onPromote: () => void;
}> = ({ text, onChange, onPromote }) => {
  return (
    <div className="panel-mini-stack full-height">
      <textarea
        className="mini-scratchpad"
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot down quick notes..."
      />
      <div className="mini-btn-row end-align">
        <button type="button" className="btn-secondary" onClick={onPromote}>
          Save to Notes Tab
        </button>
      </div>
    </div>
  );
};

const MiniClipboardBody: React.FC<{
  items: ClipboardItem[];
  onAdd: (text: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onStatus: (msg: string) => void;
}> = ({ items, onAdd, onTogglePin, onDelete, onStatus }) => {
  const [draft, setDraft] = useState("");

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onStatus("Copied snippet to clipboard");
    } catch {
      onStatus("Clipboard copy failed");
    }
  };

  const handlePasteOS = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) {
        onAdd(clip.trim());
        onStatus("Captured from OS clipboard");
      }
    } catch {
      onStatus("Clipboard read blocked — paste in the box below");
    }
  };

  const sorted = [...items].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="panel-mini-stack">
      <form
        className="mini-clip-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          onAdd(draft.trim());
          setDraft("");
        }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add snippet..."
        />
        <button type="submit" className="win-tool-btn" title="Save snippet">
          <Plus size={12} />
        </button>
        <button
          type="button"
          className="win-tool-btn"
          onClick={handlePasteOS}
          title="Capture from OS Clipboard"
        >
          <ClipboardCopy size={12} />
        </button>
      </form>

      <div className="mini-clip-list">
        {sorted.length === 0 ? (
          <div className="muted-text">No clipboard snippets yet.</div>
        ) : (
          sorted.map((item) => (
            <div key={item.id} className="mini-clip-row">
              <span className="mini-clip-text" title={item.text}>
                {item.text}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => handleCopy(item.text)}
                title="Copy"
              >
                <Copy size={12} />
              </button>
              <button
                type="button"
                className={`icon-btn ${item.pinned ? "accent-text" : ""}`}
                onClick={() => onTogglePin(item.id)}
                title={item.pinned ? "Unpin" : "Pin"}
              >
                <Pin size={12} />
              </button>
              <button
                type="button"
                className="icon-btn danger"
                onClick={() => onDelete(item.id)}
                title="Delete"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

interface PanelFrameProps extends PanelContentProps {
  panel: ToolPanelState;
  zIndex: number;
  workspaceRef: React.RefObject<HTMLDivElement | null>;
  onFocusPanel: (id: PanelId) => void;
  onUpdatePanel: (id: PanelId, patch: Partial<ToolPanelState>) => void;
  onSetDockDropHint: (hint: "left" | "right" | null) => void;
}

export const ToolPanelWindow: React.FC<PanelFrameProps> = (props) => {
  const {
    panel,
    zIndex,
    workspaceRef,
    onFocusPanel,
    onUpdatePanel,
    onSetDockDropHint,
  } = props;

  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    wasDocked: boolean;
    poppedOut: boolean;
  } | null>(null);

  const handleTitleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    onFocusPanel(panel.id);

    const rect = workspaceRef.current?.getBoundingClientRect();
    const initialX =
      panel.mode === "floating"
        ? panel.x
        : Math.max(12, e.clientX - (rect?.left ?? 0) - 90);
    const initialY =
      panel.mode === "floating"
        ? panel.y
        : Math.max(12, e.clientY - (rect?.top ?? 0) - 12);

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: initialX,
      origY: initialY,
      wasDocked: panel.mode !== "floating",
      poppedOut: panel.mode === "floating",
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;

      if (dragRef.current.wasDocked && !dragRef.current.poppedOut) {
        if (Math.hypot(dx, dy) < 16) return;
        dragRef.current.poppedOut = true;
        onUpdatePanel(panel.id, {
          mode: "floating",
          x: Math.max(8, dragRef.current.origX + dx),
          y: Math.max(8, dragRef.current.origY + dy),
        });
      } else {
        onUpdatePanel(panel.id, {
          x: Math.max(8, dragRef.current.origX + dx),
          y: Math.max(8, dragRef.current.origY + dy),
        });
      }

      if (rect) {
        const relX = ev.clientX - rect.left;
        if (relX < 64) onSetDockDropHint("left");
        else if (rect.width - relX < 64) onSetDockDropHint("right");
        else onSetDockDropHint(null);
      }
    };

    const onMouseUp = (ev: MouseEvent) => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (dragRef.current?.poppedOut && rect) {
        const relX = ev.clientX - rect.left;
        if (relX < 64) {
          onUpdatePanel(panel.id, { mode: "dock-left" });
        } else if (rect.width - relX < 64) {
          onUpdatePanel(panel.id, { mode: "dock-right" });
        }
      }
      onSetDockDropHint(null);
      dragRef.current = null;
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = panel.width;
    const startH = panel.height;

    const onMove = (ev: MouseEvent) => {
      onUpdatePanel(panel.id, {
        width: Math.max(210, startW + (ev.clientX - startX)),
        height: Math.max(150, startH + (ev.clientY - startY)),
      });
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const setMode = (mode: PanelDockMode) => {
    onUpdatePanel(panel.id, { mode, collapsed: false });
  };

  const isFloating = panel.mode === "floating";

  return (
    <div
      className={`ai-panel ${isFloating ? "ai-floating" : "ai-docked"}`}
      style={
        isFloating
          ? {
              left: panel.x,
              top: panel.y,
              width: panel.width,
              height: panel.collapsed ? "auto" : panel.height,
              zIndex,
            }
          : undefined
      }
      onMouseDown={() => onFocusPanel(panel.id)}
    >
      <div
        className="ai-panel-titlebar"
        onMouseDown={handleTitleMouseDown}
        title="Drag to float or drop onto Left/Right dock"
      >
        <button
          type="button"
          className="ai-title-btn"
          onClick={() => onUpdatePanel(panel.id, { collapsed: !panel.collapsed })}
          title={panel.collapsed ? "Expand" : "Collapse"}
        >
          {panel.collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
        </button>

        <span className="ai-panel-title">{panel.title}</span>

        <div className="ai-title-actions">
          {panel.mode !== "dock-left" && (
            <button
              type="button"
              className="ai-title-btn"
              onClick={() => setMode("dock-left")}
              title="Dock to Left"
            >
              <PanelLeft size={11} />
            </button>
          )}
          {panel.mode !== "floating" && (
            <button
              type="button"
              className="ai-title-btn"
              onClick={() => setMode("floating")}
              title="Undock / Float Window"
            >
              <SquareArrowOutUpRight size={11} />
            </button>
          )}
          {panel.mode !== "dock-right" && (
            <button
              type="button"
              className="ai-title-btn"
              onClick={() => setMode("dock-right")}
              title="Dock to Right"
            >
              <PanelRight size={11} />
            </button>
          )}
          <button
            type="button"
            className="ai-title-btn close"
            onClick={() => onUpdatePanel(panel.id, { visible: false })}
            title="Close Panel"
          >
            <X size={11} />
          </button>
        </div>
      </div>

      {!panel.collapsed && (
        <div className="ai-panel-body">
          {panel.id === "dashboard" && <MiniDashboardBody {...props} />}
          {panel.id === "pomodoro" && (
            <MiniPomodoroBody
              focusSessionsCompleted={props.focusSessionsCompleted}
              onCompleteFocusSession={props.onCompleteFocusSession}
            />
          )}
          {panel.id === "calendar" && <MiniCalendarBody tasks={props.tasks} />}
          {panel.id === "quick_notes" && (
            <MiniQuickNotesBody
              text={props.quickScratchpad}
              onChange={props.onUpdateScratchpad}
              onPromote={props.onPromoteScratchpadToNote}
            />
          )}
          {panel.id === "clipboard" && (
            <MiniClipboardBody
              items={props.clipboardItems}
              onAdd={props.onAddClipboardItem}
              onTogglePin={props.onTogglePinClipboard}
              onDelete={props.onDeleteClipboardItem}
              onStatus={props.onStatus}
            />
          )}
        </div>
      )}

      {isFloating && !panel.collapsed && (
        <div
          className="ai-resize-grip"
          onMouseDown={handleResizeMouseDown}
          title="Drag to resize"
        />
      )}
    </div>
  );
};

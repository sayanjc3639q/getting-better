import React, { useMemo, useState } from "react";
import { CheckCircle2, Circle, Search, Trash2 } from "lucide-react";
import { Priority, TaskItem } from "../../src/types";
import { getTodayISO } from "../../src/storage";

interface TasksPluginViewProps {
  tasks: TaskItem[];
  initialCategory?: string;
  onAddTask: (title: string, priority: Priority, category: string, dueDate: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

type TaskFilter = "all" | "today" | "high" | "completed";
type SortMode = "dueDate" | "priority" | "title";

const PRIORITY_RANK: Record<Priority, number> = { high: 3, medium: 2, low: 1 };

export const TasksPluginView: React.FC<TasksPluginViewProps> = ({
  tasks,
  onToggleTask,
  onDeleteTask,
}) => {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [sortBy, setSortBy] = useState<SortMode>("dueDate");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");

  const today = getTodayISO();

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (filter === "today") return !t.completed && t.dueDate === today;
        if (filter === "high") return !t.completed && t.priority === "high";
        if (filter === "completed") return t.completed;
        return true;
      })
      .filter((t) => (catFilter === "all" ? true : t.category === catFilter))
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          (t.description ?? "").toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "title") return a.title.localeCompare(b.title);
        if (sortBy === "priority") return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        return (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99");
      });
  }, [tasks, filter, catFilter, search, sortBy, today]);

  const selectedTask = tasks.find((t) => t.id === selectedId) ?? filteredTasks[0] ?? null;
  const openCount = tasks.filter((t) => !t.completed).length;
  const doneCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="cal3-layout">
      {/* Column 1 (Left): Full-Height Task List */}
      <section className="cal3-grid-pane panel">
        <div className="cal3-grid-header">
          <span className="cal3-month-label">Tasks</span>
          <span className="muted-text">{filteredTasks.length} shown</span>
        </div>

        <div className="cal3-schedule-list">
          {filteredTasks.length === 0 ? (
            <div className="empty-state">No tasks match this filter.</div>
          ) : (
            filteredTasks.map((task) => (
              <div
                key={task.id}
                className={`cal-apple-row ${selectedTask?.id === task.id ? "active" : ""}`}
                onClick={() => setSelectedId(task.id)}
              >
                <button
                  type="button"
                  className="check-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTask(task.id);
                  }}
                  aria-label={`Toggle ${task.title}`}
                >
                  {task.completed ? (
                    <CheckCircle2 size={18} className="accent-text" />
                  ) : (
                    <Circle size={18} className="muted-icon" />
                  )}
                </button>

                <div className="cal-apple-row-main">
                  <div
                    className={`cal-apple-row-title ${
                      task.completed ? "completed-text" : ""
                    }`}
                  >
                    {task.title}
                  </div>
                  {task.description && (
                    <div className="cal-apple-row-desc">{task.description}</div>
                  )}
                  <div className="task-meta" style={{ marginTop: 4 }}>
                    <span className="pill neutral">{task.category}</span>
                    <span className={`pill priority-${task.priority}`}>
                      {task.priority}
                    </span>
                    {task.dueDate && <span className="muted-text">{task.dueDate}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteTask(task.id);
                  }}
                  title="Delete task"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Column 2 (Middle): Search & Selected Task Details */}
      <section className="cal3-schedule-pane panel">
        <div className="cal3-pane-title">Task Details</div>

        <div className="store-search" style={{ minWidth: 0 }}>
          <Search size={14} className="muted-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
          />
        </div>

        {selectedTask ? (
          <div className="detail-list" style={{ marginTop: 6 }}>
            <div className="detail-row">
              <span className="muted-text">Title</span>
              <span>{selectedTask.title}</span>
            </div>
            <div className="detail-row">
              <span className="muted-text">Status</span>
              <span>{selectedTask.completed ? "Completed" : "Open"}</span>
            </div>
            <div className="detail-row">
              <span className="muted-text">Category</span>
              <span>{selectedTask.category}</span>
            </div>
            <div className="detail-row">
              <span className="muted-text">Priority</span>
              <span style={{ textTransform: "capitalize" }}>{selectedTask.priority}</span>
            </div>
            <div className="detail-row">
              <span className="muted-text">Due Date</span>
              <span>{selectedTask.dueDate || "None"}</span>
            </div>
            {selectedTask.description && (
              <div className="detail-row">
                <span className="muted-text">Description</span>
                <span>{selectedTask.description}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="empty-state">Select a task to view details.</div>
        )}
      </section>

      {/* Column 3 (Right): Access Bar */}
      <aside className="cal3-access-pane panel">
        <div className="cal3-today-card">
          <div className="muted-text">Open Tasks</div>
          <div className="cal3-today-num">{openCount}</div>
          <div className="muted-text">{doneCount} completed</div>
        </div>

        <div className="cal3-access-group">
          <div className="mini-section-label">View</div>
          <div className="cal3-toggle-col">
            {(
              [
                ["all", "All"],
                ["today", "Due Today"],
                ["high", "High Priority"],
                ["completed", "Completed"],
              ] as [TaskFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`chrome-sidebar-item ${filter === key ? "active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="cal3-access-group">
          <div className="mini-section-label">Sort By</div>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortMode)}>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority</option>
            <option value="title">Title</option>
          </select>
        </div>

        <div className="cal3-access-group">
          <div className="mini-section-label">Category</div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All Categories</option>
            {["Personal", "Work", "Meeting", "Assignment", "Event", "Exam", "Health", "Learning", "Finance"].map(
              (c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              )
            )}
          </select>
        </div>
      </aside>
    </div>
  );
};

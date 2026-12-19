import React, { useMemo, useState } from "react";
import { CheckCircle2, Circle, Plus, Search, Trash2 } from "lucide-react";
import { Priority, TaskItem } from "../types";
import { getTodayISO } from "../storage";

interface TasksViewProps {
  tasks: TaskItem[];
  onAddTask: (title: string, priority: Priority, category: string, dueDate: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

type TaskFilter = "all" | "today" | "high" | "completed";

const CATEGORIES = ["Personal", "Work", "Health", "Learning", "Finance"];

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [category, setCategory] = useState("Personal");
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [search, setSearch] = useState("");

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
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [tasks, filter, search, today]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask(trimmed, priority, category, dueDate);
    setTitle("");
  };

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1>Tasks &amp; Projects</h1>
          <p className="view-subtitle">
            {tasks.filter((t) => !t.completed).length} active,{" "}
            {tasks.filter((t) => t.completed).length} completed
          </p>
        </div>
      </header>

      <form className="task-form panel" onSubmit={handleSubmit}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a new task..."
          className="task-input-main"
        />
        <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
          <option value="low">Low Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="high">High Priority</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          title="Due date"
        />
        <button type="submit" className="btn-primary">
          <Plus size={16} /> Add
        </button>
      </form>

      <div className="toolbar">
        <div className="filter-tabs">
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
              className={`tab-btn ${filter === key ? "active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="search-box">
          <Search size={15} className="muted-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
          />
        </div>
      </div>

      <section className="panel">
        {filteredTasks.length === 0 ? (
          <div className="empty-state">No tasks match this filter.</div>
        ) : (
          <ul className="item-list">
            {filteredTasks.map((task) => (
              <li key={task.id} className="task-row">
                <button
                  type="button"
                  className="check-btn"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={`Toggle ${task.title}`}
                >
                  {task.completed ? (
                    <CheckCircle2 size={19} className="accent-text" />
                  ) : (
                    <Circle size={19} className="muted-icon" />
                  )}
                </button>
                <div className="task-main">
                  <span className={`row-title ${task.completed ? "completed-text" : ""}`}>
                    {task.title}
                  </span>
                  <div className="task-meta">
                    <span className="pill neutral">{task.category}</span>
                    <span className={`pill priority-${task.priority}`}>{task.priority}</span>
                    {task.dueDate && <span className="muted-text">{task.dueDate}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteTask(task.id)}
                  title="Delete task"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

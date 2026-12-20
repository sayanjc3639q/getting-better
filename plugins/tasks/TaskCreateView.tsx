import React, { useEffect, useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { Priority, TaskItem } from "../../src/types";
import { getTodayISO } from "../../src/storage";

interface TaskCreateViewProps {
  category: string;
  tasks: TaskItem[];
  onSaveTask: (task: Omit<TaskItem, "id" | "createdAt"> & { id?: string }) => string;
  onDeleteTask: (id: string) => void;
}

const TITLE_MAX = 80;
const DESC_MAX = 400;

export const TaskCreateView: React.FC<TaskCreateViewProps> = ({
  category,
  tasks,
  onSaveTask,
  onDeleteTask,
}) => {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState(getTodayISO());

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => (category === "Personal" ? true : t.category === category))
      .filter((t) =>
        !q
          ? true
          : t.title.toLowerCase().includes(q) ||
            (t.description ?? "").toLowerCase().includes(q)
      );
  }, [tasks, category, search]);

  useEffect(() => {
    const found = items.find((i) => i.id === selectedId);
    if (found) {
      setTitle(found.title);
      setDescription(found.description ?? "");
      setPriority(found.priority);
      setDueDate(found.dueDate);
    }
  }, [selectedId, items]);

  const startNew = () => {
    setSelectedId("");
    setTitle("");
    setDescription("");
    setPriority("medium");
    setDueDate(getTodayISO());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const savedId = onSaveTask({
      id: selectedId || undefined,
      title: title.trim().slice(0, TITLE_MAX),
      description: description.trim().slice(0, DESC_MAX),
      completed: false,
      priority,
      category,
      dueDate,
    });
    setSelectedId(savedId);
  };

  const headingLabel = category === "Personal" ? "Tasks" : `${category}s`;

  return (
    <div className="cal-create-layout">
      {/* Left Column (Bigger): List of Tasks */}
      <section className="panel cal-create-list-pane">
        <div className="cal-create-list-top">
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>{headingLabel}</h2>
            <span className="muted-text">{items.length} saved</span>
          </div>

          <div className="store-search" style={{ minWidth: 220 }}>
            <Search size={14} className="muted-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${headingLabel.toLowerCase()}...`}
            />
          </div>
        </div>

        <div className="cal3-schedule-list">
          {items.length === 0 ? (
            <div className="empty-state">
              No {headingLabel.toLowerCase()} yet. Use the inspector on the right to add one.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`cal-apple-row ${selectedId === item.id ? "active" : ""}`}
                onClick={() => setSelectedId(item.id)}
              >
                <div className="cal-apple-row-main">
                  <div className="cal-apple-row-title">{item.title}</div>
                  {item.description && (
                    <div className="cal-apple-row-desc">{item.description}</div>
                  )}
                  <div className="task-meta" style={{ marginTop: 4 }}>
                    <span className="pill neutral">{item.category}</span>
                    <span className={`pill priority-${item.priority}`}>
                      {item.priority}
                    </span>
                    {item.dueDate && <span className="muted-text">{item.dueDate}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteTask(item.id);
                    if (selectedId === item.id) startNew();
                  }}
                  aria-label="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Right Column (480px Inspector): Create / Edit */}
      <aside className="panel cal-create-editor-pane">
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <h2>{selectedId ? "Edit Task" : `New ${category === "Personal" ? "Task" : category}`}</h2>
          {selectedId && (
            <button type="button" className="btn-link" onClick={startNew}>
              Reset
            </button>
          )}
        </div>

        <form className="cal-create-form" onSubmit={handleSubmit}>
          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="task-create-title">
                Title
              </label>
              <span className="cal-char-count">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <input
              id="task-create-title"
              type="text"
              maxLength={TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title..."
              autoFocus
            />
          </div>

          <div className="cal-create-row">
            <div className="cal-create-field">
              <label className="muted-text" htmlFor="task-create-date">
                Due Date
              </label>
              <input
                id="task-create-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="cal-create-field">
              <label className="muted-text" htmlFor="task-create-prio">
                Priority
              </label>
              <select
                id="task-create-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="task-create-desc">
                Description (optional)
              </label>
              <span className="cal-char-count">
                {description.length}/{DESC_MAX}
              </span>
            </div>
            <textarea
              id="task-create-desc"
              maxLength={DESC_MAX}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, steps, or details..."
            />
          </div>

          <div className="chrome-row-actions" style={{ marginTop: 4 }}>
            <button
              type="submit"
              className="store-btn-primary"
              style={{ flex: 1, justifyContent: "center" }}
            >
              {selectedId ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import { MapPin, Search, Trash2 } from "lucide-react";
import { CalendarEvent, CalendarEventKind } from "../../src/types";
import { getTodayISO } from "../../src/storage";

interface CalendarCreateViewProps {
  kind: CalendarEventKind;
  events: CalendarEvent[];
  onSaveEvent: (event: Omit<CalendarEvent, "id"> & { id?: string }) => string;
  onDeleteEvent: (id: string) => void;
}

const KIND_TITLES: Record<CalendarEventKind, string> = {
  important_date: "Dates",
  meeting: "Meetings",
  deadline: "Deadlines",
  task: "Tasks",
};

const TITLE_MAX = 80;
const TIME_MAX = 16;
const LOCATION_MAX = 120;
const DESC_MAX = 400;

export const CalendarCreateView: React.FC<CalendarCreateViewProps> = ({
  kind,
  events,
  onSaveEvent,
  onDeleteEvent,
}) => {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(getTodayISO());
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [priority, setPriority] = useState<"low" | "normal" | "high">("normal");
  const [reminder, setReminder] = useState<"none" | "15m" | "1h" | "1d">("none");

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events
      .filter((ev) => ev.kind === kind)
      .filter((ev) =>
        !q
          ? true
          : ev.title.toLowerCase().includes(q) ||
            (ev.description ?? "").toLowerCase().includes(q) ||
            (ev.location ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, kind, search]);

  useEffect(() => {
    const found = items.find((i) => i.id === selectedId);
    if (found) {
      setTitle(found.title);
      setDate(found.date);
      setTime(found.time ?? "");
      setDescription(found.description ?? "");
      setLocation(found.location ?? "");
      setPriority(found.priority ?? "normal");
      setReminder(found.reminder ?? "none");
    }
  }, [selectedId, items]);

  const startNew = () => {
    setSelectedId("");
    setTitle("");
    setDate(getTodayISO());
    setTime("");
    setDescription("");
    setLocation("");
    setPriority("normal");
    setReminder("none");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const savedId = onSaveEvent({
      id: selectedId || undefined,
      title: title.trim().slice(0, TITLE_MAX),
      kind,
      date,
      time: time.trim().slice(0, TIME_MAX),
      description: description.trim().slice(0, DESC_MAX),
      location: location.trim().slice(0, LOCATION_MAX),
      priority,
      reminder,
    });
    setSelectedId(savedId);
  };

  const label = KIND_TITLES[kind];
  const singular = label.slice(0, -1);

  return (
    <div className="cal-create-layout">
      {/* Left Column (Bigger): List of All Items */}
      <section className="panel cal-create-list-pane">
        <div className="cal-create-list-top">
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>{label}</h2>
            <span className="muted-text">{items.length} saved</span>
          </div>

          <div className="store-search" style={{ minWidth: 220 }}>
            <Search size={14} className="muted-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
            />
          </div>
        </div>

        <div className="cal3-schedule-list">
          {items.length === 0 ? (
            <div className="empty-state">
              No {label.toLowerCase()} yet. Use the inspector on the right to add one.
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
                    <span className="pill neutral">{item.date}</span>
                    {item.time && <span className="muted-text">{item.time}</span>}
                    {item.location && (
                      <span className="muted-text" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <MapPin size={11} /> {item.location}
                      </span>
                    )}
                    {item.priority && item.priority !== "normal" && (
                      <span className={`pill priority-${item.priority}`}>
                        {item.priority}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteEvent(item.id);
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

      {/* Right Column (Smaller Inspector): Create / Edit */}
      <aside className="panel cal-create-editor-pane">
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <h2>{selectedId ? `Edit ${singular}` : `New ${singular}`}</h2>
          {selectedId && (
            <button type="button" className="btn-link" onClick={startNew}>
              Reset
            </button>
          )}
        </div>

        <form className="cal-create-form" onSubmit={handleSubmit}>
          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="cal-create-title">
                Title
              </label>
              <span className="cal-char-count">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <input
              id="cal-create-title"
              type="text"
              maxLength={TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Enter ${singular.toLowerCase()} title...`}
              autoFocus
            />
          </div>

          <div className="cal-create-row">
            <div className="cal-create-field">
              <label className="muted-text" htmlFor="cal-create-date">
                Date
              </label>
              <input
                id="cal-create-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="cal-create-field">
              <div className="cal-field-label-row">
                <label className="muted-text" htmlFor="cal-create-time">
                  Time (optional)
                </label>
                <span className="cal-char-count">
                  {time.length}/{TIME_MAX}
                </span>
              </div>
              <input
                id="cal-create-time"
                type="text"
                maxLength={TIME_MAX}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 14:30"
              />
            </div>
          </div>

          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="cal-create-loc">
                Location / Link (optional)
              </label>
              <span className="cal-char-count">
                {location.length}/{LOCATION_MAX}
              </span>
            </div>
            <input
              id="cal-create-loc"
              type="text"
              maxLength={LOCATION_MAX}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Room, address, or meeting URL..."
            />
          </div>

          <div className="cal-create-row">
            <div className="cal-create-field">
              <label className="muted-text" htmlFor="cal-create-prio">
                Priority (optional)
              </label>
              <select
                id="cal-create-prio"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as "low" | "normal" | "high")
                }
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="cal-create-field">
              <label className="muted-text" htmlFor="cal-create-rem">
                Reminder (optional)
              </label>
              <select
                id="cal-create-rem"
                value={reminder}
                onChange={(e) =>
                  setReminder(e.target.value as "none" | "15m" | "1h" | "1d")
                }
              >
                <option value="none">None</option>
                <option value="15m">15 min before</option>
                <option value="1h">1 hour before</option>
                <option value="1d">1 day before</option>
              </select>
            </div>
          </div>

          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="cal-create-desc">
                Description (optional)
              </label>
              <span className="cal-char-count">
                {description.length}/{DESC_MAX}
              </span>
            </div>
            <textarea
              id="cal-create-desc"
              maxLength={DESC_MAX}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, agenda, or details..."
            />
          </div>

          <div className="chrome-row-actions" style={{ marginTop: 4 }}>
            <button type="submit" className="store-btn-primary" style={{ flex: 1, justifyContent: "center" }}>
              {selectedId ? "Save Changes" : `Create ${singular}`}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};

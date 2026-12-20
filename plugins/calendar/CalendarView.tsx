import React, { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { CalendarEvent, CalendarEventKind } from "../../src/types";
import { getTodayISO } from "../../src/storage";

interface CalendarViewProps {
  events: CalendarEvent[];
  initialKind?: CalendarEventKind;
  onAddEvent: (title: string, kind: CalendarEventKind, date: string, time: string) => void;
  onDeleteEvent: (id: string) => void;
}

type ViewMode = "year" | "month" | "week" | "day";

const KIND_LABELS: Record<CalendarEventKind, string> = {
  task: "Task",
  meeting: "Meeting",
  important_date: "Important Date",
  deadline: "Deadline",
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  initialKind = "task",
  onAddEvent,
  onDeleteEvent,
}) => {
  const today = getTodayISO();
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<CalendarEventKind>(initialKind);
  const [time, setTime] = useState("");

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const toIso = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddEvent(title.trim(), kind, selectedDate, time);
    setTitle("");
    setTime("");
  };

  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const list: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) list.push(null);
    for (let d = 1; d <= totalDays; d++) list.push(d);
    return list;
  }, [year, month]);

  const weekDays = useMemo(() => {
    const base = new Date(selectedDate + "T00:00:00");
    const dayOfWeek = base.getDay();
    const list: { iso: string; label: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const dt = new Date(base);
      dt.setDate(base.getDate() - dayOfWeek + i);
      list.push({
        iso: toIso(dt.getFullYear(), dt.getMonth(), dt.getDate()),
        label: dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
      });
    }
    return list;
  }, [selectedDate]);

  const selectedEvents = events.filter((ev) => ev.date === selectedDate);

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1 className="sheet-heading">
            <CalendarIcon size={18} className="accent-text" /> Calendar
          </h1>
          <p className="view-subtitle">
            {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </p>
        </div>

        <div className="filter-tabs">
          {(["year", "month", "week", "day"] as ViewMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`tab-btn ${viewMode === m ? "active" : ""}`}
              onClick={() => setViewMode(m)}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </header>

      <form className="task-form panel" onSubmit={handleSubmit}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`Add ${KIND_LABELS[kind].toLowerCase()} for ${selectedDate}...`}
          className="task-input-main"
        />
        <select value={kind} onChange={(e) => setKind(e.target.value as CalendarEventKind)}>
          <option value="task">Task</option>
          <option value="meeting">Meeting</option>
          <option value="important_date">Important Date</option>
          <option value="deadline">Deadline</option>
        </select>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
        <input
          type="text"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          placeholder="Time (e.g. 14:00)"
          style={{ width: 120 }}
        />
        <button type="submit" className="btn-primary">
          <Plus size={15} /> Add
        </button>
      </form>

      {viewMode === "month" && (
        <section className="panel">
          <div className="panel-header">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <h2>{cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>

          <div className="cal-full-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="cal-wd">
                {d}
              </div>
            ))}
            {monthCells.map((day, i) => {
              if (day === null) return <div key={`e_${i}`} className="cal-full-cell empty" />;
              const iso = toIso(year, month, day);
              const dayEvents = events.filter((ev) => ev.date === iso);
              return (
                <button
                  key={iso}
                  type="button"
                  className={`cal-full-cell ${iso === today ? "today" : ""} ${
                    iso === selectedDate ? "selected" : ""
                  }`}
                  onClick={() => setSelectedDate(iso)}
                >
                  <span>{day}</span>
                  {dayEvents.length > 0 && (
                    <span className="pill neutral">{dayEvents.length}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {viewMode === "year" && (
        <section className="panel">
          <div className="panel-header">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCursor(new Date(year - 1, month, 1))}
            >
              <ChevronLeft size={14} /> {year - 1}
            </button>
            <h2>{year}</h2>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCursor(new Date(year + 1, month, 1))}
            >
              {year + 1} <ChevronRight size={14} />
            </button>
          </div>
          <div className="launcher-grid">
            {Array.from({ length: 12 }, (_, m) => {
              const label = new Date(year, m, 1).toLocaleDateString(undefined, { month: "long" });
              const prefix = `${year}-${String(m + 1).padStart(2, "0")}`;
              const count = events.filter((ev) => ev.date.startsWith(prefix)).length;
              return (
                <button
                  key={m}
                  type="button"
                  className="launcher-btn"
                  onClick={() => {
                    setCursor(new Date(year, m, 1));
                    setViewMode("month");
                  }}
                >
                  <span>{label}</span>
                  <span className="muted-text">{count} events</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {viewMode === "week" && (
        <section className="panel">
          <div className="cal-week-grid">
            {weekDays.map((wd) => {
              const dayEvs = events.filter((ev) => ev.date === wd.iso);
              return (
                <div
                  key={wd.iso}
                  className={`cal-week-col ${wd.iso === selectedDate ? "selected" : ""}`}
                  onClick={() => setSelectedDate(wd.iso)}
                >
                  <div className="cal-wd">{wd.label}</div>
                  {dayEvs.length === 0 ? (
                    <div className="muted-text">No events</div>
                  ) : (
                    dayEvs.map((ev) => (
                      <div key={ev.id} className="cal-week-item">
                        <span>{ev.title}</span>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2>Schedule for {selectedDate}</h2>
        </div>
        {selectedEvents.length === 0 ? (
          <div className="empty-state">No tasks, meetings, or important dates on {selectedDate}.</div>
        ) : (
          <ul className="item-list">
            {selectedEvents.map((ev) => (
              <li key={ev.id} className="task-row">
                <div className="task-main">
                  <span className="row-title">{ev.title}</span>
                  <div className="task-meta">
                    <span className="pill neutral">{KIND_LABELS[ev.kind]}</span>
                    {ev.time && <span className="muted-text">{ev.time}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteEvent(ev.id)}
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

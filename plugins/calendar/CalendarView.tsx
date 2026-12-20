import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, Trash2 } from "lucide-react";
import { CalendarEvent, CalendarEventKind } from "../../src/types";
import { getTodayISO } from "../../src/storage";

interface CalendarViewProps {
  events: CalendarEvent[];
  initialKind?: CalendarEventKind;
  onAddEvent: (title: string, kind: CalendarEventKind, date: string, time: string) => void;
  onDeleteEvent: (id: string) => void;
}

type ViewMode = "year" | "month" | "week" | "day";
type SortMode = "time" | "title" | "kind";
type CalAnim = "zoom-in" | "zoom-out" | "slide-next" | "slide-prev";

const VIEW_RANK: Record<ViewMode, number> = {
  year: 0,
  month: 1,
  week: 2,
  day: 3,
};

const KIND_LABELS: Record<CalendarEventKind, string> = {
  task: "Task",
  meeting: "Meeting",
  important_date: "Important Date",
  deadline: "Deadline",
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  initialKind: _initialKind = "task",
  onAddEvent: _onAddEvent,
  onDeleteEvent,
}) => {
  const today = getTodayISO();
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [calAnim, setCalAnim] = useState<CalAnim>("zoom-in");
  const [animSeq, setAnimSeq] = useState(0);
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("time");
  const [kindFilter, setKindFilter] = useState<CalendarEventKind | "all">("all");

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const toIso = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const list: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) list.push(null);
    for (let d = 1; d <= totalDays; d++) list.push(d);
    while (list.length < 42) list.push(null);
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
        label: dt.toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
      });
    }
    return list;
  }, [selectedDate]);

  const scheduleEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events
      .filter((ev) => (q ? ev.title.toLowerCase().includes(q) : ev.date === selectedDate))
      .filter((ev) => (kindFilter === "all" ? true : ev.kind === kindFilter))
      .sort((a, b) => {
        if (sortBy === "title") return a.title.localeCompare(b.title);
        if (sortBy === "kind") return a.kind.localeCompare(b.kind);
        return (a.time || "99:99").localeCompare(b.time || "99:99");
      });
  }, [events, search, selectedDate, kindFilter, sortBy]);

  const todayObj = new Date();
  const todayDayName = todayObj.toLocaleDateString(undefined, { weekday: "long" });
  const todayMonthName = todayObj.toLocaleDateString(undefined, { month: "long" });

  const switchView = (next: ViewMode) => {
    if (next === viewMode) return;
    setCalAnim(VIEW_RANK[next] > VIEW_RANK[viewMode] ? "zoom-in" : "zoom-out");
    setAnimSeq((s) => s + 1);
    setViewMode(next);
  };

  const stepPeriod = (dir: -1 | 1) => {
    setCalAnim(dir === 1 ? "slide-next" : "slide-prev");
    setAnimSeq((s) => s + 1);
    if (viewMode === "year") {
      setCursor(new Date(year + dir, month, 1));
    } else if (viewMode === "month") {
      setCursor(new Date(year, month + dir, 1));
    } else if (viewMode === "week") {
      const dt = new Date(selectedDate + "T00:00:00");
      dt.setDate(dt.getDate() + dir * 7);
      setSelectedDate(toIso(dt.getFullYear(), dt.getMonth(), dt.getDate()));
      setCursor(new Date(dt.getFullYear(), dt.getMonth(), 1));
    } else {
      const dt = new Date(selectedDate + "T00:00:00");
      dt.setDate(dt.getDate() + dir);
      setSelectedDate(toIso(dt.getFullYear(), dt.getMonth(), dt.getDate()));
      setCursor(new Date(dt.getFullYear(), dt.getMonth(), 1));
    }
  };

  const headerTitle = useMemo(() => {
    if (viewMode === "year") return String(year);
    if (viewMode === "month") {
      return cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    }
    if (viewMode === "week" && weekDays.length === 7) {
      return `${weekDays[0].label} – ${weekDays[6].label}, ${year}`;
    }
    const dt = new Date(selectedDate + "T00:00:00");
    return dt.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [viewMode, year, cursor, weekDays, selectedDate]);

  return (
    <div className="cal3-layout">
      {/* Column 1: 100%-Height Calendar Grid */}
      <section className="cal3-grid-pane panel">
        <div className="cal3-grid-header">
          <button
            type="button"
            className="icon-btn"
            onClick={() => stepPeriod(-1)}
            aria-label="Previous"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="cal3-month-label">{headerTitle}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => stepPeriod(1)}
            aria-label="Next"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div key={`${viewMode}_${animSeq}`} className={`cal3-view-stage anim-${calAnim}`}>
        {viewMode === "month" && (
          <div className="cal3-month-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="cal-wd">
                {d}
              </div>
            ))}
            {monthCells.map((day, i) => {
              if (day === null) return <div key={`e_${i}`} className="cal3-cell empty" />;
              const iso = toIso(year, month, day);
              const count = events.filter((ev) => ev.date === iso).length;
              return (
                <button
                  key={iso}
                  type="button"
                  className={`cal3-cell ${iso === today ? "today" : ""} ${
                    iso === selectedDate ? "selected" : ""
                  }`}
                  onClick={() => setSelectedDate(iso)}
                >
                  <span>{day}</span>
                  {count > 0 && <span className="pill neutral">{count}</span>}
                </button>
              );
            })}
          </div>
        )}

        {viewMode === "year" && (
          <div className="cal3-year-grid">
            {Array.from({ length: 12 }, (_, m) => {
              const label = new Date(year, m, 1).toLocaleDateString(undefined, {
                month: "long",
              });
              const firstDay = new Date(year, m, 1).getDay();
              const totalDays = new Date(year, m + 1, 0).getDate();
              const miniCells: (number | null)[] = [];
              for (let i = 0; i < firstDay; i++) miniCells.push(null);
              for (let d = 1; d <= totalDays; d++) miniCells.push(d);

              return (
                <button
                  key={m}
                  type="button"
                  className="cal3-year-card"
                  onClick={() => {
                    setCursor(new Date(year, m, 1));
                    switchView("month");
                  }}
                >
                  <div className="cal3-year-card-title">{label}</div>
                  <div className="cal3-mini-grid">
                    {["S", "M", "T", "W", "T", "F", "S"].map((w, idx) => (
                      <span key={idx} className="cal3-mini-wd">
                        {w}
                      </span>
                    ))}
                    {miniCells.map((d, idx) => {
                      if (d === null) return <span key={`me_${idx}`} />;
                      const iso = toIso(year, m, d);
                      return (
                        <span
                          key={iso}
                          className={`cal3-mini-day ${iso === today ? "today" : ""} ${
                            iso === selectedDate ? "selected" : ""
                          }`}
                        >
                          {d}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {viewMode === "week" && (
          <div className="cal3-week-grid">
            {weekDays.map((wd) => {
              const dayEvs = events.filter((ev) => ev.date === wd.iso);
              return (
                <div
                  key={wd.iso}
                  className={`cal-week-col ${wd.iso === selectedDate ? "selected" : ""}`}
                  onClick={() => setSelectedDate(wd.iso)}
                >
                  <div className="cal-wd">{wd.label}</div>
                  {dayEvs.map((ev) => (
                    <div key={ev.id} className="cal-week-item">
                      {ev.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {viewMode === "day" && (
          <div className="cal3-day-box">
            <div className="muted-text">Selected Day</div>
            <div className="cal3-day-big">{selectedDate}</div>
            <div className="muted-text">{scheduleEvents.length} scheduled items</div>
          </div>
        )}
        </div>
      </section>

      {/* Column 2: Schedule View + Search */}
      <section className="cal3-schedule-pane panel">
        <div className="cal3-pane-title">
          {search.trim() ? "Search Results" : `Schedule · ${selectedDate}`}
        </div>

        <div className="store-search" style={{ minWidth: 0 }}>
          <Search size={14} className="muted-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search schedule..."
          />
        </div>

        <div className="cal3-schedule-list">
          {scheduleEvents.length === 0 ? (
            <div className="empty-state">No scheduled items.</div>
          ) : (
            scheduleEvents.map((ev) => (
              <div key={ev.id} className="task-row">
                <div className="task-main">
                  <span className="row-title">{ev.title}</span>
                  <div className="task-meta">
                    <span className="pill neutral">{KIND_LABELS[ev.kind]}</span>
                    {ev.time && <span className="muted-text">{ev.time}</span>}
                    {search.trim() && <span className="muted-text">{ev.date}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onDeleteEvent(ev.id)}
                  aria-label="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Column 3: Access Bar (Today, View Toggle, Sorting) */}
      <aside className="cal3-access-pane panel">
        <div className="cal3-today-card">
          <div className="muted-text">{todayDayName}</div>
          <div className="cal3-today-num">{todayObj.getDate()}</div>
          <div className="muted-text">
            {todayMonthName} {todayObj.getFullYear()}
          </div>
          <button
            type="button"
            className="store-btn-ghost"
            style={{ marginTop: 8, width: "100%", justifyContent: "center" }}
            onClick={() => {
              setCursor(new Date());
              setSelectedDate(today);
            }}
          >
            Today
          </button>
        </div>

        <div className="cal3-access-group">
          <div className="mini-section-label">View</div>
          <div className="cal3-toggle-col">
            {(["year", "month", "week", "day"] as ViewMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`chrome-sidebar-item ${viewMode === m ? "active" : ""}`}
                onClick={() => switchView(m)}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="cal3-access-group">
          <div className="mini-section-label">Sort By</div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
          >
            <option value="time">Time</option>
            <option value="title">Title</option>
            <option value="kind">Type</option>
          </select>
        </div>

        <div className="cal3-access-group">
          <div className="mini-section-label">Filter Type</div>
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as CalendarEventKind | "all")}
          >
            <option value="all">All Types</option>
            <option value="task">Tasks</option>
            <option value="meeting">Meetings</option>
            <option value="important_date">Important Dates</option>
            <option value="deadline">Deadlines</option>
          </select>
        </div>
      </aside>
    </div>
  );
};

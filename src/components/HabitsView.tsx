import React, { useState } from "react";
import { Check, Flame, Plus, Trash2 } from "lucide-react";
import { HabitItem } from "../types";
import { calculateHabitStreak, getLastNDays } from "../storage";

interface HabitsViewProps {
  habits: HabitItem[];
  onAddHabit: (name: string, category: string, targetPerWeek: number) => void;
  onToggleHabitDate: (id: string, isoDate: string) => void;
  onDeleteHabit: (id: string) => void;
}

const HABIT_CATEGORIES = ["Health", "Work", "Learning", "Mindfulness", "Personal"];

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  onAddHabit,
  onToggleHabitDate,
  onDeleteHabit,
}) => {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Health");
  const [targetPerWeek, setTargetPerWeek] = useState(5);

  const last7Days = getLastNDays(7);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddHabit(trimmed, category, targetPerWeek);
    setName("");
  };

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1>Habits &amp; Streaks</h1>
          <p className="view-subtitle">Check in daily to build momentum over the last 7 days.</p>
        </div>
      </header>

      <form className="task-form panel" onSubmit={handleSubmit}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New habit (e.g., Exercise 30m, No sugar, Journal)..."
          className="task-input-main"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {HABIT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={targetPerWeek}
          onChange={(e) => setTargetPerWeek(Number(e.target.value))}
          title="Weekly target"
        >
          {[3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={n}>
              {n} days / week
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary">
          <Plus size={16} /> Add Habit
        </button>
      </form>

      <section className="panel">
        {habits.length === 0 ? (
          <div className="empty-state">No habits yet. Add one above to start tracking.</div>
        ) : (
          <div className="habit-table">
            <div className="habit-header-row">
              <div>Habit</div>
              <div className="habit-days-header">
                {last7Days.map((d) => (
                  <div key={d.iso} className="day-col" title={d.label}>
                    <span>{d.shortDay}</span>
                    <small>{d.iso.slice(8)}</small>
                  </div>
                ))}
              </div>
              <div className="center-text">Streak</div>
              <div />
            </div>

            {habits.map((habit) => {
              const streak = calculateHabitStreak(habit.completedDates);
              const weekDone = last7Days.filter((d) =>
                habit.completedDates.includes(d.iso)
              ).length;

              return (
                <div key={habit.id} className="habit-row">
                  <div className="habit-info">
                    <div className="row-title">{habit.name}</div>
                    <div className="task-meta">
                      <span className="pill neutral">{habit.category}</span>
                      <span className="muted-text">
                        {weekDone}/{habit.targetPerWeek} this week
                      </span>
                    </div>
                  </div>

                  <div className="habit-days-cells">
                    {last7Days.map((d) => {
                      const checked = habit.completedDates.includes(d.iso);
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          className={`habit-cell ${checked ? "checked" : ""}`}
                          onClick={() => onToggleHabitDate(habit.id, d.iso)}
                          title={`${habit.name} - ${d.label}`}
                        >
                          {checked && <Check size={14} />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="center-text">
                    <span className="streak-pill">
                      <Flame size={13} /> {streak}d
                    </span>
                  </div>

                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => onDeleteHabit(habit.id)}
                    title="Delete habit"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

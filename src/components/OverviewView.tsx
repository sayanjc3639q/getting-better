import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  Target,
  Timer,
  ArrowRight,
} from "lucide-react";
import { GoalItem, HabitItem, NavSection, TaskItem } from "../types";
import { calculateHabitStreak, getTodayISO } from "../storage";

interface OverviewViewProps {
  tasks: TaskItem[];
  habits: HabitItem[];
  goals: GoalItem[];
  focusSessionsCompleted: number;
  focusMinutesCompleted: number;
  onQuickAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onToggleHabitToday: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  tasks,
  habits,
  goals,
  focusSessionsCompleted,
  focusMinutesCompleted,
  onQuickAddTask,
  onToggleTask,
  onToggleHabitToday,
  onNavigate,
}) => {
  const [quickTitle, setQuickTitle] = useState("");
  const today = getTodayISO();

  const openTasks = tasks.filter((t) => !t.completed);
  const dueTodayTasks = openTasks.filter((t) => t.dueDate === today || t.dueDate === "");
  const habitsDoneToday = habits.filter((h) => h.completedDates.includes(today)).length;

  const totalMilestones = goals.reduce((acc, g) => acc + g.milestones.length, 0);
  const doneMilestones = goals.reduce(
    (acc, g) => acc + g.milestones.filter((m) => m.completed).length,
    0
  );
  const goalProgress =
    totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask(trimmed);
    setQuickTitle("");
  };

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1>Overview</h1>
          <p className="view-subtitle">{todayFormatted}</p>
        </div>
      </header>

      <form className="quick-capture" onSubmit={handleQuickSubmit}>
        <Plus size={18} className="muted-icon" />
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick capture a task for today..."
        />
        <button type="submit" className="btn-primary">
          Add Task
        </button>
      </form>

      <div className="stats-grid">
        <button type="button" className="stat-card" onClick={() => onNavigate("tasks")}>
          <div className="stat-label">Open Tasks</div>
          <div className="stat-value">{openTasks.length}</div>
          <div className="stat-meta">{dueTodayTasks.length} due today or unscheduled</div>
        </button>

        <button type="button" className="stat-card" onClick={() => onNavigate("habits")}>
          <div className="stat-label">Daily Habits</div>
          <div className="stat-value">
            {habitsDoneToday}/{habits.length}
          </div>
          <div className="stat-meta">Completed today</div>
        </button>

        <button type="button" className="stat-card" onClick={() => onNavigate("goals")}>
          <div className="stat-label">Goal Milestones</div>
          <div className="stat-value">{goalProgress}%</div>
          <div className="stat-meta">
            {doneMilestones} of {totalMilestones} completed
          </div>
        </button>

        <button type="button" className="stat-card" onClick={() => onNavigate("focus")}>
          <div className="stat-label">Focus Time</div>
          <div className="stat-value">{focusMinutesCompleted}m</div>
          <div className="stat-meta">{focusSessionsCompleted} sessions logged</div>
        </button>
      </div>

      <div className="overview-columns">
        <section className="panel">
          <div className="panel-header">
            <h2>Today&apos;s Focus Tasks</h2>
            <button type="button" className="btn-link" onClick={() => onNavigate("tasks")}>
              All tasks <ArrowRight size={14} />
            </button>
          </div>
          {dueTodayTasks.length === 0 ? (
            <div className="empty-state">All caught up on tasks for today.</div>
          ) : (
            <ul className="compact-list">
              {dueTodayTasks.slice(0, 6).map((task) => (
                <li key={task.id} className="compact-row">
                  <button
                    type="button"
                    className="check-btn"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Mark ${task.title} complete`}
                  >
                    {task.completed ? (
                      <CheckCircle2 size={18} className="accent-text" />
                    ) : (
                      <Circle size={18} className="muted-icon" />
                    )}
                  </button>
                  <span className="row-title">{task.title}</span>
                  <span className={`pill priority-${task.priority}`}>{task.priority}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Today&apos;s Habits</h2>
            <button type="button" className="btn-link" onClick={() => onNavigate("habits")}>
              Habit grid <ArrowRight size={14} />
            </button>
          </div>
          {habits.length === 0 ? (
            <div className="empty-state">No habits configured yet.</div>
          ) : (
            <ul className="compact-list">
              {habits.map((habit) => {
                const done = habit.completedDates.includes(today);
                const streak = calculateHabitStreak(habit.completedDates);
                return (
                  <li key={habit.id} className="compact-row">
                    <button
                      type="button"
                      className="check-btn"
                      onClick={() => onToggleHabitToday(habit.id)}
                      aria-label={`Toggle ${habit.name} for today`}
                    >
                      {done ? (
                        <CheckCircle2 size={18} className="success-text" />
                      ) : (
                        <Circle size={18} className="muted-icon" />
                      )}
                    </button>
                    <span className={`row-title ${done ? "completed-text" : ""}`}>
                      {habit.name}
                    </span>
                    <span className="streak-pill">
                      <Flame size={13} /> {streak}d
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="overview-columns">
        <section className="panel">
          <div className="panel-header">
            <h2>Active Goals</h2>
            <button type="button" className="btn-link" onClick={() => onNavigate("goals")}>
              Manage goals <ArrowRight size={14} />
            </button>
          </div>
          {goals.length === 0 ? (
            <div className="empty-state">No goals added yet.</div>
          ) : (
            <div className="goal-mini-list">
              {goals.slice(0, 3).map((goal) => {
                const total = goal.milestones.length;
                const done = goal.milestones.filter((m) => m.completed).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <div key={goal.id} className="goal-mini-item">
                    <div className="goal-mini-top">
                      <span className="goal-mini-title">
                        <Target size={14} className="accent-text" /> {goal.title}
                      </span>
                      <span className="muted-text">{pct}%</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel focus-callout">
          <div>
            <h2>Need deep focus?</h2>
            <p className="muted-text">
              Start a distraction-free 25-minute Pomodoro block and link it to any open task.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => onNavigate("focus")}>
            <Timer size={16} /> Open Focus Timer
          </button>
        </section>
      </div>
    </div>
  );
};

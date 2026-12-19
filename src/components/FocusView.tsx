import React, { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, CheckCircle2 } from "lucide-react";
import { TaskItem } from "../types";

interface FocusViewProps {
  tasks: TaskItem[];
  focusSessionsCompleted: number;
  focusMinutesCompleted: number;
  onCompleteSession: (minutes: number) => void;
}

type TimerMode = "focus" | "short" | "long";

const PRESETS: Record<TimerMode, { label: string; minutes: number }> = {
  focus: { label: "Focus (25m)", minutes: 25 },
  short: { label: "Short Break (5m)", minutes: 5 },
  long: { label: "Long Break (15m)", minutes: 15 },
};

export const FocusView: React.FC<FocusViewProps> = ({
  tasks,
  focusSessionsCompleted,
  focusMinutesCompleted,
  onCompleteSession,
}) => {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(PRESETS.focus.minutes * 60);
  const [running, setRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState("");

  const openTasks = tasks.filter((t) => !t.completed);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === "focus") {
            onCompleteSession(PRESETS.focus.minutes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, onCompleteSession]);

  const switchMode = (nextMode: TimerMode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(PRESETS[nextMode].minutes * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(PRESETS[mode].minutes * 60);
  };

  const totalSeconds = PRESETS[mode].minutes * 60;
  const pct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1>Focus Timer</h1>
          <p className="view-subtitle">
            {focusSessionsCompleted} focus sessions &middot; {focusMinutesCompleted} total minutes logged
          </p>
        </div>
      </header>

      <section className="panel focus-card">
        <div className="filter-tabs">
          {(Object.keys(PRESETS) as TimerMode[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`tab-btn ${mode === key ? "active" : ""}`}
              onClick={() => switchMode(key)}
            >
              {PRESETS[key].label}
            </button>
          ))}
        </div>

        <div className="timer-display">{mins}:{secs}</div>

        <div className="progress-track timer-progress">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="timer-controls">
          <button
            type="button"
            className="btn-primary timer-main-btn"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? <Pause size={18} /> : <Play size={18} />}
            {running ? "Pause" : "Start"}
          </button>
          <button type="button" className="btn-secondary" onClick={resetTimer}>
            <RotateCcw size={16} /> Reset
          </button>
          {mode === "focus" && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                onCompleteSession(PRESETS.focus.minutes);
                resetTimer();
              }}
            >
              <CheckCircle2 size={16} /> Log 25m
            </button>
          )}
        </div>

        <div className="focus-task-picker">
          <label htmlFor="focus-task-select" className="muted-text">
            Focusing on:
          </label>
          <select
            id="focus-task-select"
            value={linkedTaskId}
            onChange={(e) => setLinkedTaskId(e.target.value)}
          >
            <option value="">General Deep Work</option>
            {openTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </section>
    </div>
  );
};

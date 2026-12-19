import React, { useState } from "react";
import { CheckCircle2, Circle, Plus, Target, Trash2 } from "lucide-react";
import { GoalItem } from "../types";

interface GoalsViewProps {
  goals: GoalItem[];
  onAddGoal: (title: string, description: string, category: string, targetDate: string) => void;
  onDeleteGoal: (id: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
}

const GOAL_CATEGORIES = ["Personal", "Career", "Health", "Learning", "Finance"];

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  onAddGoal,
  onDeleteGoal,
  onAddMilestone,
  onToggleMilestone,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Personal");
  const [targetDate, setTargetDate] = useState("");
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal(title.trim(), description.trim(), category, targetDate);
    setTitle("");
    setDescription("");
    setTargetDate("");
  };

  const handleAddMilestone = (e: React.FormEvent, goalId: string) => {
    e.preventDefault();
    const text = (milestoneInputs[goalId] ?? "").trim();
    if (!text) return;
    onAddMilestone(goalId, text);
    setMilestoneInputs((prev) => ({ ...prev, [goalId]: "" }));
  };

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1>Goals &amp; Milestones</h1>
          <p className="view-subtitle">
            Break long-term ambitions into concrete, trackable milestones.
          </p>
        </div>
      </header>

      <form className="panel goal-create-form" onSubmit={handleAddGoal}>
        <div className="goal-form-row">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Goal title (e.g., Ship v1.0, Run a 10K, Learn Rust)..."
            className="task-input-main"
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {GOAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            title="Target date"
          />
          <button type="submit" className="btn-primary">
            <Plus size={16} /> Add Goal
          </button>
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description or why this goal matters..."
        />
      </form>

      {goals.length === 0 ? (
        <section className="panel">
          <div className="empty-state">No goals yet. Create your first goal above.</div>
        </section>
      ) : (
        <div className="goals-grid">
          {goals.map((goal) => {
            const total = goal.milestones.length;
            const done = goal.milestones.filter((m) => m.completed).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <section key={goal.id} className="panel goal-card">
                <div className="goal-card-header">
                  <div>
                    <div className="goal-title-row">
                      <Target size={17} className="accent-text" />
                      <h2>{goal.title}</h2>
                    </div>
                    {goal.description && (
                      <p className="muted-text goal-desc">{goal.description}</p>
                    )}
                    <div className="task-meta">
                      <span className="pill neutral">{goal.category}</span>
                      {goal.targetDate && (
                        <span className="muted-text">Target: {goal.targetDate}</span>
                      )}
                      <span className="muted-text">
                        {done}/{total} milestones ({pct}%)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => onDeleteGoal(goal.id)}
                    title="Delete goal"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>

                <ul className="milestone-list">
                  {goal.milestones.map((m) => (
                    <li key={m.id} className="milestone-row">
                      <button
                        type="button"
                        className="check-btn"
                        onClick={() => onToggleMilestone(goal.id, m.id)}
                      >
                        {m.completed ? (
                          <CheckCircle2 size={17} className="accent-text" />
                        ) : (
                          <Circle size={17} className="muted-icon" />
                        )}
                      </button>
                      <span className={m.completed ? "completed-text" : ""}>{m.title}</span>
                    </li>
                  ))}
                </ul>

                <form
                  className="milestone-add"
                  onSubmit={(e) => handleAddMilestone(e, goal.id)}
                >
                  <input
                    type="text"
                    value={milestoneInputs[goal.id] ?? ""}
                    onChange={(e) =>
                      setMilestoneInputs((prev) => ({
                        ...prev,
                        [goal.id]: e.target.value,
                      }))
                    }
                    placeholder="Add milestone..."
                  />
                  <button type="submit" className="btn-secondary">
                    Add
                  </button>
                </form>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

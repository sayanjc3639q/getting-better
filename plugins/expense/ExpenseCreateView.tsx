import React, { useEffect, useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { ExpenseEntry, ExpenseKind } from "../../src/types";
import { getTodayISO } from "../../src/storage";

interface ExpenseCreateViewProps {
  kind: ExpenseKind;
  entries: ExpenseEntry[];
  onSaveEntry: (entry: Omit<ExpenseEntry, "id"> & { id?: string }) => string;
  onDeleteEntry: (id: string) => void;
}

const KIND_TITLES: Record<ExpenseKind, string> = {
  income: "Income",
  expenses: "Expenses",
  subscription: "Subscription",
  billing: "Billing",
  lending: "Lending",
  borrow: "Borrow",
};

const TITLE_MAX = 80;
const DESC_MAX = 400;

export const ExpenseCreateView: React.FC<ExpenseCreateViewProps> = ({
  kind,
  entries,
  onSaveEntry,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState("");

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries
      .filter((e) => e.kind === kind)
      .filter((e) =>
        !q
          ? true
          : e.title.toLowerCase().includes(q) ||
            (e.description ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, kind, search]);

  useEffect(() => {
    const found = items.find((i) => i.id === selectedId);
    if (found) {
      setTitle(found.title);
      setAmount(String(found.amount));
      setDate(found.date);
      setDescription(found.description ?? "");
    }
  }, [selectedId, items]);

  const startNew = () => {
    setSelectedId("");
    setTitle("");
    setAmount("");
    setDate(getTodayISO());
    setDescription("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || Number.isNaN(num)) return;
    const savedId = onSaveEntry({
      id: selectedId || undefined,
      title: title.trim().slice(0, TITLE_MAX),
      kind,
      amount: num,
      date,
      description: description.trim().slice(0, DESC_MAX),
    });
    setSelectedId(savedId);
  };

  const label = KIND_TITLES[kind];

  return (
    <div className="cal-create-layout">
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
              No {label.toLowerCase()} entries yet. Use the inspector on the right to add one.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`cal-apple-row ${selectedId === item.id ? "active" : ""}`}
                onClick={() => setSelectedId(item.id)}
              >
                <div className="cal-apple-row-main">
                  <div className="cal-apple-row-title">
                    {item.title} · ${item.amount.toFixed(2)}
                  </div>
                  {item.description && (
                    <div className="cal-apple-row-desc">{item.description}</div>
                  )}
                  <div className="task-meta" style={{ marginTop: 4 }}>
                    <span className="pill neutral">{item.date}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteEntry(item.id);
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

      <aside className="panel cal-create-editor-pane">
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <h2>{selectedId ? `Edit ${label}` : `New ${label}`}</h2>
          {selectedId && (
            <button type="button" className="btn-link" onClick={startNew}>
              Reset
            </button>
          )}
        </div>

        <form className="cal-create-form" onSubmit={handleSubmit}>
          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="exp-create-title">
                Title
              </label>
              <span className="cal-char-count">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <input
              id="exp-create-title"
              type="text"
              maxLength={TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Enter ${label.toLowerCase()} title...`}
              autoFocus
            />
          </div>

          <div className="cal-create-row">
            <div className="cal-create-field">
              <label className="muted-text" htmlFor="exp-create-amount">
                Amount ($)
              </label>
              <input
                id="exp-create-amount"
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="cal-create-field">
              <label className="muted-text" htmlFor="exp-create-date">
                Date
              </label>
              <input
                id="exp-create-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="cal-create-field">
            <div className="cal-field-label-row">
              <label className="muted-text" htmlFor="exp-create-desc">
                Description (optional)
              </label>
              <span className="cal-char-count">
                {description.length}/{DESC_MAX}
              </span>
            </div>
            <textarea
              id="exp-create-desc"
              maxLength={DESC_MAX}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, invoice #, or details..."
            />
          </div>

          <div className="chrome-row-actions" style={{ marginTop: 4 }}>
            <button
              type="submit"
              className="store-btn-primary"
              style={{ flex: 1, justifyContent: "center" }}
            >
              {selectedId ? "Save Changes" : `Create ${label}`}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};

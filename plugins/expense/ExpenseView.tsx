import React, { useMemo, useState } from "react";
import { Download, Search, Trash2 } from "lucide-react";
import { ExpenseEntry, ExpenseKind } from "../../src/types";

interface ExpenseViewProps {
  entries: ExpenseEntry[];
  onDeleteEntry: (id: string) => void;
}

const KIND_LABELS: Record<ExpenseKind, string> = {
  income: "Income",
  expenses: "Expenses",
  subscription: "Subscription",
  billing: "Billing",
  lending: "Lending",
  borrow: "Borrow",
};

export const ExpenseView: React.FC<ExpenseViewProps> = ({
  entries,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<ExpenseKind | "all">("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries
      .filter((e) => (kindFilter === "all" ? true : e.kind === kindFilter))
      .filter((e) =>
        !q
          ? true
          : e.title.toLowerCase().includes(q) ||
            (e.description ?? "").toLowerCase().includes(q) ||
            e.kind.toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, kindFilter, search]);

  const totalIncome = entries
    .filter((e) => e.kind === "income" || e.kind === "borrow")
    .reduce((acc, e) => acc + e.amount, 0);
  const totalOut = entries
    .filter((e) => e.kind !== "income" && e.kind !== "borrow")
    .reduce((acc, e) => acc + e.amount, 0);
  const net = totalIncome - totalOut;

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ["#", "Date", "Title", "Type", "Amount", "Description"];
    const rows = filtered.map((e, idx) => [
      String(idx + 1),
      e.date,
      e.title,
      KIND_LABELS[e.kind],
      String(e.amount),
      e.description ?? "",
    ]);
    const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expense-sheet-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="cal-create-layout" style={{ gridTemplateColumns: "1fr 280px" }}>
      <section className="panel cal-create-list-pane">
        <div className="toolbar">
          <div className="filter-tabs">
            <button
              type="button"
              className={`tab-btn ${kindFilter === "all" ? "active" : ""}`}
              onClick={() => setKindFilter("all")}
            >
              All
            </button>
            {(Object.keys(KIND_LABELS) as ExpenseKind[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`tab-btn ${kindFilter === k ? "active" : ""}`}
                onClick={() => setKindFilter(k)}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>

          <div className="chrome-row-actions">
            <div className="store-search" style={{ minWidth: 180 }}>
              <Search size={14} className="muted-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entries..."
              />
            </div>
            <button type="button" className="store-btn-ghost" onClick={exportCsv}>
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        <div className="excel-sheet-wrap" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          <table className="excel-sheet">
            <thead>
              <tr>
                <th className="excel-row-num">#</th>
                <th>Date</th>
                <th>Title</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Description</th>
                <th style={{ width: 44 }} />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="excel-empty">
                    No expense entries yet. Use Create &gt; Expense to add entries.
                  </td>
                </tr>
              ) : (
                filtered.map((entry, idx) => (
                  <tr key={entry.id}>
                    <td className="excel-row-num">{idx + 1}</td>
                    <td>{entry.date}</td>
                    <td className="excel-title-cell">{entry.title}</td>
                    <td>
                      <span className="pill neutral">{KIND_LABELS[entry.kind]}</span>
                    </td>
                    <td className={entry.kind === "income" ? "success-text" : ""}>
                      ${entry.amount.toFixed(2)}
                    </td>
                    <td className="muted-text">{entry.description || "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => onDeleteEntry(entry.id)}
                        title="Delete entry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="cal3-access-pane" style={{ gap: 12 }}>
        <div className="stat-card">
          <div className="stat-label">Total Inflow (Income / Borrow)</div>
          <div className="stat-value success-text">${totalIncome.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Outflow (Expenses / Bills / Lending)</div>
          <div className="stat-value">${totalOut.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Net Balance</div>
          <div className={`stat-value ${net >= 0 ? "success-text" : ""}`}>
            ${net.toFixed(2)}
          </div>
        </div>
      </aside>
    </div>
  );
};

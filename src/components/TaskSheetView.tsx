import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Search, Table } from "lucide-react";
import { TaskItem } from "../types";

interface TaskSheetViewProps {
  tasks: TaskItem[];
}

type SortField = "status" | "title" | "category" | "priority" | "dueDate" | "createdAt";
type GroupBy = "none" | "category" | "priority" | "status" | "dueDate";
type StatusFilter = "all" | "open" | "completed";

const PRIORITY_RANK: Record<string, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export const TaskSheetView: React.FC<TaskSheetViewProps> = ({ tasks }) => {
  const [sortField, setSortField] = useState<SortField>("priority");
  const [sortAsc, setSortAsc] = useState(false);
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const arrangedTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = tasks.filter((t) => {
      if (statusFilter === "open" && t.completed) return false;
      if (statusFilter === "completed" && !t.completed) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.priority.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "status") {
        cmp = Number(a.completed) - Number(b.completed);
      } else if (sortField === "priority") {
        cmp = (PRIORITY_RANK[a.priority] ?? 0) - (PRIORITY_RANK[b.priority] ?? 0);
      } else if (sortField === "dueDate") {
        cmp = (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99");
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]));
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [tasks, statusFilter, search, sortField, sortAsc]);

  const groupedEntries = useMemo(() => {
    if (groupBy === "none") {
      return [{ label: "", items: arrangedTasks }];
    }
    const map = new Map<string, TaskItem[]>();
    for (const t of arrangedTasks) {
      let key = "Unspecified";
      if (groupBy === "category") key = t.category || "Uncategorized";
      else if (groupBy === "priority") key = t.priority.toUpperCase();
      else if (groupBy === "status") key = t.completed ? "Completed" : "Open";
      else if (groupBy === "dueDate") key = t.dueDate || "No Due Date";

      const list = map.get(key) ?? [];
      list.push(t);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }, [arrangedTasks, groupBy]);

  const exportCsv = () => {
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const header = ["Row", "Status", "Task", "Category", "Priority", "Due Date", "Created"];
    const rows = arrangedTasks.map((t, idx) => [
      String(idx + 1),
      t.completed ? "Done" : "Open",
      t.title,
      t.category,
      t.priority,
      t.dueDate || "-",
      t.createdAt.slice(0, 10),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map(escapeCell).join(","))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tasks-sheet-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? <ArrowUp size={11} /> : <ArrowDown size={11} />;
  };

  let runningRowNumber = 0;

  return (
    <div className="view-container">
      <header className="view-header">
        <div>
          <h1 className="sheet-heading">
            <Table size={17} /> Task Sheet (Read-Only Arrangement)
          </h1>
          <p className="view-subtitle">
            Spreadsheet view for sorting, grouping, and reviewing {arrangedTasks.length} tasks.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={exportCsv}>
          <Download size={14} /> Export CSV (Excel)
        </button>
      </header>

      <div className="toolbar panel sheet-toolbar">
        <div className="sheet-controls">
          <label htmlFor="sheet-group-by" className="muted-text">
            Arrange by:
          </label>
          <select
            id="sheet-group-by"
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as GroupBy)}
          >
            <option value="none">Flat Sheet (No Grouping)</option>
            <option value="category">Category</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
            <option value="dueDate">Due Date</option>
          </select>

          <label htmlFor="sheet-status" className="muted-text">
            Filter:
          </label>
          <select
            id="sheet-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          >
            <option value="all">All Tasks</option>
            <option value="open">Open Only</option>
            <option value="completed">Completed Only</option>
          </select>
        </div>

        <div className="search-box">
          <Search size={14} className="muted-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter sheet..."
          />
        </div>
      </div>

      <div className="excel-sheet-wrap">
        <table className="excel-sheet">
          <thead>
            <tr>
              <th className="excel-row-num">#</th>
              <th onClick={() => handleSort("status")}>
                <span className="th-inner">A · Status {renderSortIcon("status")}</span>
              </th>
              <th onClick={() => handleSort("title")}>
                <span className="th-inner">B · Task Title {renderSortIcon("title")}</span>
              </th>
              <th onClick={() => handleSort("category")}>
                <span className="th-inner">C · Category {renderSortIcon("category")}</span>
              </th>
              <th onClick={() => handleSort("priority")}>
                <span className="th-inner">D · Priority {renderSortIcon("priority")}</span>
              </th>
              <th onClick={() => handleSort("dueDate")}>
                <span className="th-inner">E · Due Date {renderSortIcon("dueDate")}</span>
              </th>
              <th onClick={() => handleSort("createdAt")}>
                <span className="th-inner">F · Created {renderSortIcon("createdAt")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {arrangedTasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="excel-empty">
                  No tasks match the current filter.
                </td>
              </tr>
            ) : (
              groupedEntries.map((group) => (
                <React.Fragment key={group.label || "flat"}>
                  {group.label && (
                    <tr className="excel-group-row">
                      <td colSpan={7}>
                        {group.label} ({group.items.length})
                      </td>
                    </tr>
                  )}
                  {group.items.map((task) => {
                    runningRowNumber += 1;
                    return (
                      <tr key={task.id} className={task.completed ? "excel-done-row" : ""}>
                        <td className="excel-row-num">{runningRowNumber}</td>
                        <td>{task.completed ? "Done" : "Open"}</td>
                        <td className="excel-title-cell">{task.title}</td>
                        <td>{task.category}</td>
                        <td className={`excel-prio-${task.priority}`}>
                          {task.priority.toUpperCase()}
                        </td>
                        <td>{task.dueDate || "—"}</td>
                        <td>{task.createdAt.slice(0, 10)}</td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

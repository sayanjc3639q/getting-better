import React, { useMemo, useState } from "react";
import { Pin, Plus, Search, Trash2 } from "lucide-react";
import { NoteItem } from "../types";

interface NotesViewProps {
  notes: NoteItem[];
  onAddNote: () => string;
  onUpdateNote: (id: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (id: string) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}) => {
  const [selectedId, setSelectedId] = useState<string>(notes[0]?.id ?? "");
  const [search, setSearch] = useState("");

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tag.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [notes, search]);

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? null;

  const handleCreate = () => {
    const newId = onAddNote();
    setSelectedId(newId);
  };

  const handleDelete = (id: string) => {
    onDeleteNote(id);
    if (selectedId === id) {
      const remaining = notes.filter((n) => n.id !== id);
      setSelectedId(remaining[0]?.id ?? "");
    }
  };

  return (
    <div className="view-container notes-view">
      <header className="view-header">
        <div>
          <h1>Notes &amp; Journal</h1>
          <p className="view-subtitle">Quick capture, daily reflections, and project specs.</p>
        </div>
        <button type="button" className="btn-primary" onClick={handleCreate}>
          <Plus size={16} /> New Note
        </button>
      </header>

      <div className="notes-workspace">
        <aside className="panel notes-sidebar">
          <div className="search-box full-width">
            <Search size={15} className="muted-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
            />
          </div>

          <div className="notes-list">
            {filteredNotes.length === 0 ? (
              <div className="empty-state">No notes found.</div>
            ) : (
              filteredNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  className={`note-list-item ${
                    activeNote?.id === note.id ? "active" : ""
                  }`}
                  onClick={() => setSelectedId(note.id)}
                >
                  <div className="note-item-top">
                    <span className="note-item-title">
                      {note.title.trim() || "Untitled Note"}
                    </span>
                    {note.pinned && <Pin size={13} className="accent-text" />}
                  </div>
                  <div className="note-item-preview">
                    {note.content.trim().slice(0, 60) || "Empty note"}
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        <section className="panel note-editor">
          {activeNote ? (
            <>
              <div className="note-editor-toolbar">
                <input
                  type="text"
                  className="note-title-input"
                  value={activeNote.title}
                  onChange={(e) =>
                    onUpdateNote(activeNote.id, { title: e.target.value })
                  }
                  placeholder="Note title..."
                />
                <input
                  type="text"
                  className="note-tag-input"
                  value={activeNote.tag}
                  onChange={(e) =>
                    onUpdateNote(activeNote.id, { tag: e.target.value })
                  }
                  placeholder="Tag"
                />
                <button
                  type="button"
                  className={`icon-btn ${activeNote.pinned ? "accent-text" : ""}`}
                  onClick={() =>
                    onUpdateNote(activeNote.id, { pinned: !activeNote.pinned })
                  }
                  title={activeNote.pinned ? "Unpin note" : "Pin note"}
                >
                  <Pin size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => handleDelete(activeNote.id)}
                  title="Delete note"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <textarea
                className="note-textarea"
                value={activeNote.content}
                onChange={(e) =>
                  onUpdateNote(activeNote.id, { content: e.target.value })
                }
                placeholder="Write your thoughts, meeting notes, or daily journal..."
              />
            </>
          ) : (
            <div className="empty-state">Select a note or create a new one.</div>
          )}
        </section>
      </div>
    </div>
  );
};

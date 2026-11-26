
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import "./../notes-manager.css";

const emptyForm = {
  title: "",
  subject: "JavaScript",
  rawContent: "",
  category: "Memo",
  priority: "Medium",
  reminderDate: "",
};

// Convert a saved date into YYYY-MM-DD using the local timezone.
const toDateInputValue = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Save the selected reminder date at the end of that local day.
const toReminderISOString = (value) => {
  if (!value) return null;

  const date = new Date(`${value}T23:59:59`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const isNoteCompleted = (note) =>
  note?.isCompleted ?? note?.status === "completed";

export default function NotesPage({ onOpenQuizForNote, onDataChange }) {
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [activeTab, setActiveTab] = useState("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchNotes = async () => {
    try {
      const { data } = await api.get("/notes");
      const updatedNotes = data.notes || [];

      setNotes(updatedNotes);

      setSelectedNote((current) => {
        if (!current) return null;

        return (
          updatedNotes.find((note) => note._id === current._id) || null
        );
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load notes");
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...form,
        reminderDate: toReminderISOString(form.reminderDate),
      };

      let savedNote;

      if (editingId) {
        const { data } = await api.patch(`/notes/${editingId}`, payload);
        savedNote = data.note;
        setSuccess("Note updated successfully.");
      } else {
        const { data } = await api.post("/notes/summarize", payload);
        savedNote = data.note;
        setSuccess("Note created and summarized successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);

      if (savedNote) {
        setSelectedNote(savedNote);
      }

      await fetchNotes();
      onDataChange?.();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save note. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const editNote = (note) => {
    setEditingId(note._id);
    setSelectedNote(note);

    setForm({
      title: note.title || "",
      subject: note.subject || "JavaScript",
      rawContent: note.rawContent || "",
      category: note.category || "Memo",
      priority: note.priority || "Medium",
      reminderDate: toDateInputValue(note.reminderDate),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Use the generic update route for editable note fields only.
  const updateNote = async (id, changes) => {
    setError("");
    setSuccess("");

    try {
      const { data } = await api.patch(`/notes/${id}`, changes);

      if (data.note) {
        setSelectedNote(data.note);
      }

      await fetchNotes();
      onDataChange?.();
    } catch (err) {
      setError(err.response?.data?.message || "Update failed.");
    }
  };

  // These actions use the dedicated backend toggle routes.
  const runNoteAction = async (id, action) => {
    setError("");
    setSuccess("");

    try {
      await api.patch(`/notes/${id}/${action}`);
      await fetchNotes();
      onDataChange?.();
    } catch (err) {
      setError(
        err.response?.data?.message || `Unable to update note ${action}.`
      );
    }
  };

  const deleteNote = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await api.delete(`/notes/${id}`);

      if (selectedNote?._id === id) {
        setSelectedNote(null);
      }

      await fetchNotes();
      onDataChange?.();
      setSuccess("Note deleted successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Delete failed.");
    }
  };

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const searchText =
        `${note.title || ""} ${note.subject || ""} ${
          note.rawContent || ""
        }`.toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" || note.category === categoryFilter;

      const matchesPriority =
        priorityFilter === "All" || note.priority === priorityFilter;

      const completed = isNoteCompleted(note);

      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Pinned" && note.isPinned) ||
        (activeTab === "Archived" && note.isArchived) ||
        (activeTab === "Completed" && completed) ||
        (activeTab === "Active" && !note.isArchived && !completed);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesPriority &&
        matchesTab
      );
    });
  }, [notes, search, categoryFilter, priorityFilter, activeTab]);

  const now = Date.now();

  const activeCount = notes.filter(
    (note) => !note.isArchived && !isNoteCompleted(note)
  ).length;

  const pinnedCount = notes.filter((note) => note.isPinned).length;

  const completedCount = notes.filter(isNoteCompleted).length;

  const overdueCount = notes.filter(
    (note) =>
      note.reminderDate &&
      new Date(note.reminderDate).getTime() < now &&
      !isNoteCompleted(note) &&
      !note.isArchived
  ).length;

  return (
    <div className="notes-manager">
      <div className="nm-heading">
        <div>
          <span className="nm-eyebrow">YOUR KNOWLEDGE SPACE</span>
          <h1>Notes Manager</h1>
          <p>Capture ideas, organize tasks and manage your learning.</p>
        </div>
      </div>

      {error && <div className="nm-alert nm-alert-error">{error}</div>}
      {success && <div className="nm-alert nm-alert-success">{success}</div>}

      <div className="nm-stats">
        {[
          ["Total Notes", notes.length, "▤"],
          ["Active", activeCount, "◷"],
          ["Pinned", pinnedCount, "📌"],
          ["Completed", completedCount, "✓"],
          ["Overdue", overdueCount, "◴"],
        ].map(([label, count, icon]) => (
          <div className="nm-stat-card" key={label}>
            <div className="nm-stat-top">
              {label}
              <span className="nm-stat-icon">{icon}</span>
            </div>
            <strong>{count}</strong>
            <small>Across your workspace</small>
          </div>
        ))}
      </div>

      <div className="nm-main-grid">
        <section className="nm-panel">
          <div className="nm-panel-heading">
            <div>
              <span className="nm-eyebrow">
                {editingId ? "UPDATE YOUR NOTE" : "CREATE SOMETHING"}
              </span>
              <h2>{editingId ? "Edit Note" : "Create New Note"}</h2>
            </div>
          </div>

          <form className="nm-form" onSubmit={handleSave}>
            <label>
              Note Title
              <input
                value={form.title}
                onChange={(e) => updateForm("title", e.target.value)}
                placeholder="Enter note title"
                required
              />
            </label>

            <div className="nm-form-two">
              <label>
                Subject
                <input
                  value={form.subject}
                  onChange={(e) => updateForm("subject", e.target.value)}
                  placeholder="JavaScript"
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => updateForm("category", e.target.value)}
                >
                  <option>Memo</option>
                  <option>To-Do</option>
                  <option>Reminder</option>
                </select>
              </label>
            </div>

            <div className="nm-form-two">
              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={(e) => updateForm("priority", e.target.value)}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>

              <label>
                Reminder Date
                <input
                  type="date"
                  value={form.reminderDate}
                  onChange={(e) =>
                    updateForm("reminderDate", e.target.value)
                  }
                />
              </label>
            </div>

            <label>
              Note Content
              <textarea
                rows={8}
                value={form.rawContent}
                onChange={(e) => updateForm("rawContent", e.target.value)}
                placeholder="Write or paste your study notes here..."
                required
              />
            </label>

            <div className="nm-form-actions">
              <button
                className="nm-button nm-button-primary"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : editingId
                  ? "Update Note"
                  : "✦ Save & Generate AI Summary"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="nm-button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(emptyForm);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>

            <p className="nm-helper">
              New notes are automatically summarized using Gemini AI. Editing
              a note updates its content without automatically regenerating
              its previous summary.
            </p>
          </form>
        </section>

        <section className="nm-panel">
          <div className="nm-panel-heading">
            <div>
              <span className="nm-eyebrow">YOUR COLLECTION</span>
              <h2>
                All Notes <span className="nm-count">{filteredNotes.length}</span>
              </h2>
            </div>
          </div>

          <div className="nm-search-wrap">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your notes..."
            />
          </div>

          <div className="nm-tabs">
            {["All", "Active", "Pinned", "Completed", "Archived"].map((tab) => (
              <button
                key={tab}
                type="button"
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="nm-filters">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Memo">Memo</option>
              <option value="To-Do">To-Do</option>
              <option value="Reminder">Reminder</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="nm-note-list">
            {filteredNotes.length === 0 ? (
              <div className="nm-empty">
                <div className="nm-empty-icon">▤</div>
                <h3>No notes found</h3>
                <p>Create a new note or change your filters.</p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const completed = isNoteCompleted(note);

                return (
                  <article
                    key={note._id}
                    className={`nm-note-card ${
                      selectedNote?._id === note._id ? "selected" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="nm-note-open"
                      onClick={() => setSelectedNote(note)}
                    >
                      <div className="nm-note-card-top">
                        <span className="nm-category">
                          {note.category || "Memo"}
                        </span>
                        <span
                          className={`nm-priority nm-priority-${(
                            note.priority || "medium"
                          ).toLowerCase()}`}
                        >
                          {note.priority || "Medium"} Priority
                        </span>
                      </div>

                      <h3>{note.title}</h3>

                      <p className="nm-note-preview">
                        {note.summary || note.rawContent}
                      </p>

                      <div className="nm-note-meta">
                        <span>{note.subject}</span>
                        <span>
                          {note.createdAt
                            ? new Date(note.createdAt).toLocaleDateString()
                            : ""}
                        </span>
                      </div>
                    </button>

                    <div className="nm-note-actions">
                      <button
                        type="button"
                        onClick={() => runNoteAction(note._id, "pin")}
                      >
                        {note.isPinned ? "Unpin" : "📌 Pin"}
                      </button>

                      <button
                        type="button"
                        onClick={() => runNoteAction(note._id, "status")}
                      >
                        {completed ? "Reopen" : "✓ Complete"}
                      </button>

                      <button
                        type="button"
                        onClick={() => runNoteAction(note._id, "archive")}
                      >
                        {note.isArchived ? "Restore" : "Archive"}
                      </button>

                      <button type="button" onClick={() => editNote(note)}>
                        Edit
                      </button>

                      <button
                        type="button"
                        className="nm-delete-action"
                        onClick={() => deleteNote(note._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      {selectedNote && (
        <section className="nm-panel nm-detail-panel">
          <div className="nm-panel-heading">
            <div>
              <span className="nm-eyebrow">NOTE DETAILS</span>
              <h2>Selected Note</h2>
            </div>

            <div className="nm-detail-actions">
              <button
                type="button"
                className="nm-button nm-button-ai"
                onClick={() => onOpenQuizForNote?.(selectedNote)}
              >
                Generate Quiz
              </button>

              <button
                type="button"
                className="nm-button"
                onClick={() => editNote(selectedNote)}
              >
                Edit
              </button>
            </div>
          </div>

          <div className="nm-detail-title">
            <h3>{selectedNote.title}</h3>
            <span>{selectedNote.subject}</span>
          </div>

          <div className="nm-detail-columns">
            <div>
              <h4>Original Notes</h4>
              <p className="nm-content-text">{selectedNote.rawContent}</p>
            </div>

            <div>
              <h4>✦ AI Simplified Explanation</h4>
              <p className="nm-content-text">
                {selectedNote.summary || "No AI summary available yet."}
              </p>
            </div>
          </div>

          {selectedNote.keyTakeaways?.length > 0 && (
            <>
              <h4 className="nm-takeaway-heading">Key Takeaways</h4>
              <ul className="nm-takeaways">
                {selectedNote.keyTakeaways.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}

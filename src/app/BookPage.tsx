"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Book } from "./book";
import { byline, capitalize, hue, noteKey, status, yearLabel } from "./format";

// Unsaved edits, kept while the site is open in case you leave the page mid-note.
const drafts = new Map<string, string>();

export default function BookPage({
  book,
  onClose,
}: {
  book: Book;
  onClose: () => void;
}) {
  const key = noteKey(book);
  const url = `/api/notes/${key}`;
  const [note, setNote] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const r = await fetch(url);
      if (!r.ok && r.status !== 404) throw new Error();
      setNote(r.ok ? (await r.text()).trim() : "");
    } catch {
      setFailed(true); // never offer an empty editor over a note that didn't load
    }
  }, [url]);

  useEffect(() => {
    load();
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d) => setAdmin(d.ok))
      .catch(() => {});
  }, [load]);

  const editing = draft !== null;

  useEffect(() => {
    if (!editing) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editing]);

  const edit = (text: string) => {
    drafts.set(key, text);
    setDraft(text);
  };
  const stopEditing = () => {
    drafts.delete(key);
    setDraft(null);
    setSaveError("");
  };
  const save = async () => {
    if (draft === null) return;
    setSaving(true);
    setSaveError("");
    try {
      const r = await fetch(url, { method: "PUT", body: draft });
      if (r.status === 401) {
        setAdmin(false);
        setLoginOpen(true);
        setSaveError("Log in again to save. Your text is still here.");
      } else if (!r.ok) throw new Error();
      else {
        setNote(draft.trim());
        stopEditing();
      }
    } catch {
      setSaveError("Couldn't save. Your text is still here.");
    }
    setSaving(false);
  };
  const lock = async () => {
    if (!admin) return setLoginOpen(!loginOpen);
    const r = await fetch("/api/auth", { method: "DELETE" }).catch(() => null);
    if (r?.ok) setAdmin(false);
  };

  // eslint-disable-next-line @next/next/no-img-element
  const cover = book.cover ? <img src={book.cover} alt={`Cover of ${book.title}`} /> : (
    <span className="nocover" style={hue(book)}>{book.title}</span>
  );

  return (
    <main className="book">
      <nav className="bar">
        <button className="link" onClick={onClose}>
          ‹ Reading List
        </button>
        {admin && !editing && note !== null && (
          <button className="link" onClick={() => edit(drafts.get(key) ?? note)}>
            {drafts.has(key) ? "Continue editing" : "Edit"}
          </button>
        )}
        {editing && (
          <span className="bar-actions">
            <button className="link quiet" onClick={stopEditing} disabled={saving}>
              Cancel
            </button>
            <button className="chip" aria-pressed="true" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
          </span>
        )}
      </nav>

      <header className="book-head">
        {book.link ? (
          <a className="cover" href={book.link} target="_blank" rel="noopener noreferrer">
            {cover}
          </a>
        ) : (
          <div className="cover">{cover}</div>
        )}
        <h1>{book.title}</h1>
        <p>
          {byline(book)} · {yearLabel(book.year)}
        </p>
        <p className="tags">
          {capitalize(book.category)} · {book.genre} · {status(book)}
        </p>
        {book.rating && (
          <div className="stars" role="img" aria-label={`${book.rating} out of 5 stars`}>
            ★★★★★
            <span style={{ width: `${(book.rating / 5) * 100}%` }}>★★★★★</span>
          </div>
        )}
      </header>

      {saveError && <p className="error" role="alert">{saveError}</p>}
      {editing ? (
        <textarea
          autoFocus
          aria-label={`Notes on ${book.title}`}
          value={draft}
          onChange={(e) => edit(e.target.value)}
        />
      ) : (
        <article className="note">
          {failed ? (
            <p className="empty">
              The notes didn&rsquo;t load.{" "}
              <button className="link" onClick={load}>Try again</button>
            </p>
          ) : note === null ? (
            <p className="empty">Loading notes…</p>
          ) : note ? (
            <ReactMarkdown>{note}</ReactMarkdown>
          ) : (
            <p className="empty">No notes yet.</p>
          )}
        </article>
      )}

      <footer>
        <button className="link quiet" onClick={lock}>
          {admin ? "Log out" : "Admin"}
        </button>
        {loginOpen && !admin && (
          <Login
            onDone={() => {
              setAdmin(true);
              setLoginOpen(false);
              setSaveError("");
            }}
          />
        )}
      </footer>
    </main>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    const r = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    if (r?.ok) onDone();
    else setError(r?.status === 401 ? "Incorrect password" : "Couldn't log in");
  };
  return (
    <form className="login" onSubmit={submit}>
      <input
        autoFocus
        type="password"
        name="password"
        aria-label="Admin password"
        placeholder="Password"
        autoComplete="current-password"
      />
      <button className="chip">Log in</button>
      {error && <span className="error" role="alert">{error}</span>}
    </form>
  );
}

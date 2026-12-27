"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Book } from "./book";
import BookPage from "./BookPage";
import { byline, capitalize, hue, slug, status, yearLabel } from "./format";
import { READING_LIST } from "./readingList";

const STATUSES = ["to read", "reading", "read"];
const GENRES = [...new Set(READING_LIST.map((b) => b.genre))];
const CATEGORIES = [...new Set(READING_LIST.map((b) => b.category))];

type Filters = { status: string; genre: string; category: string };
const NO_FILTERS: Filters = { status: "", genre: "", category: "" };

const matches = (b: Book, f: Filters) =>
  (!f.status || status(b) === f.status) &&
  (!f.genre || b.genre === f.genre) &&
  (!f.category || b.category === f.category);

export default function ReadingListApp() {
  // The open book lives in the address (#the-iliad), so the back button works
  // and a book can be linked to.
  const [active, setActive] = useState<Book | null>(null);
  const shelfScroll = useRef(0);

  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      setActive(READING_LIST.find((b) => slug(b) === id) ?? null);
    };
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);

  // A plain "#" link would jump to the top; this returns to your place.
  const close = () => {
    window.history.pushState(null, "", window.location.pathname);
    setActive(null);
  };

  useLayoutEffect(() => {
    window.scrollTo(0, active ? 0 : shelfScroll.current);
    document.title = active
      ? `${active.title} · Leo's Reading List`
      : "Leo's Reading List";
  }, [active]);

  return (
    <>
      {/* stays mounted so filters and search survive opening a book */}
      <div hidden={!!active}>
        <Shelf onOpen={() => (shelfScroll.current = window.scrollY)} />
      </div>
      {active && (
        <BookPage key={slug(active)} book={active} onClose={close} />
      )}
    </>
  );
}

function Shelf({ onOpen }: { onOpen: () => void }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const [photos, setPhotos] = useState(false);
  const [copied, setCopied] = useState("");

  // remembered on this device
  useEffect(() => {
    try {
      if (localStorage.getItem("plainSpines") === "0") setPhotos(true);
    } catch {}
  }, []);
  const togglePhotos = () => {
    try {
      localStorage.setItem("plainSpines", photos ? "1" : "0");
    } catch {}
    setPhotos(!photos);
  };

  // progress covers everything in the chosen genre and category
  const scope = READING_LIST.filter((b) =>
    matches(b, { ...filters, status: "" }),
  );
  const read = scope.filter((b) => b.done).length;
  const percent = scope.length ? Math.round((read / scope.length) * 100) : 0;
  const now = READING_LIST.filter((b) => status(b) === "reading");

  const q = query.trim().toLowerCase();
  const shown = READING_LIST.filter(
    (b) =>
      matches(b, filters) &&
      `${b.title} ${byline(b)}`.toLowerCase().includes(q),
  );
  const sections = CATEGORIES.map((category) => ({
    category,
    books: shown.filter((b) => b.category === category),
    all: scope.filter((b) => b.category === category),
  })).filter((s) => s.books.length);

  const copy = async () => {
    const text = shown
      .map(
        (b) =>
          `${b.title} by ${byline(b)} [${capitalize(b.category)}] [${capitalize(b.genre)}] (${yearLabel(b.year)})`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Copied");
    } catch {
      setCopied("Couldn't copy");
    }
    setTimeout(() => setCopied(""), 1500);
  };

  // each menu's numbers respect the other two filters
  const menu = (key: keyof Filters, options: string[]) => {
    const others = READING_LIST.filter((b) =>
      matches(b, { ...filters, [key]: "" }),
    );
    return (
      <select
        aria-label={capitalize(key)}
        className={filters[key] ? "on" : undefined}
        value={filters[key]}
        onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
      >
        <option value="">{capitalize(key)}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {capitalize(o)} (
            {others.filter((b) => (key === "status" ? status(b) : b[key]) === o).length})
          </option>
        ))}
      </select>
    );
  };

  return (
    <main className="shelf">
      <header className="head">
        <h1>Leo&rsquo;s Reading List</h1>
        <button
          className="chip"
          aria-pressed={photos}
          title={photos ? "Show plain spines" : "Show spine photos"}
          onClick={togglePhotos}
        >
          Spines
        </button>
        <button className="chip" onClick={copy} aria-live="polite">
          {copied || "Copy list"}
        </button>
      </header>

      <div className="track" aria-hidden="true">
        <div style={{ width: `${percent}%` }} />
      </div>
      <div className="under">
        <span>
          {read} of {scope.length} read ({percent}%)
        </span>
        {now.length > 0 && (
          <span>
            Reading now:{" "}
            {now.map((b, i) => (
              <span key={b.title}>
                {i > 0 && ", "}
                <a className="link" href={`#${slug(b)}`} onClick={onOpen}>
                  {b.title}
                </a>
              </span>
            ))}
          </span>
        )}
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="Search books and authors"
          aria-label="Search books and authors"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {menu("status", STATUSES)}
        {menu("genre", GENRES)}
        {menu("category", CATEGORIES)}
        {(filters.status || filters.genre || filters.category) && (
          <button className="link" onClick={() => setFilters(NO_FILTERS)}>
            Clear
          </button>
        )}
      </div>

      {sections.length === 0 && <p className="empty">No books match.</p>}
      {sections.map((s) => (
        <section key={s.category}>
          <h2>
            {capitalize(s.category)}
            <span>
              {s.all.filter((b) => b.done).length} of {s.all.length}
            </span>
          </h2>
          {s.books.map((b) => (
            <Spine key={b.title} book={b} photo={photos} onOpen={onOpen} />
          ))}
        </section>
      ))}
    </main>
  );
}

function Spine({
  book,
  photo,
  onOpen,
}: {
  book: Book;
  photo: boolean;
  onOpen: () => void;
}) {
  const href = `#${slug(book)}`;
  if (photo && book.spine) {
    return (
      <a className="spine" href={href} onClick={onOpen}>
        {/* width and height only hold the space until the photo arrives */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={book.spine}
          alt={`${book.title} by ${book.author}`}
          width={1600}
          height={200}
          loading="lazy"
        />
      </a>
    );
  }
  return (
    <a className="spine cloth" href={href} onClick={onOpen} style={hue(book)}>
      <span className="c-title">{book.title}</span>
      <span className="c-by">{book.author}</span>
      <span className="c-year">{yearLabel(book.year)}</span>
      <span className="c-mark">
        {book.rating ? `★ ${book.rating}` : status(book) === "reading" ? "reading" : ""}
      </span>
    </a>
  );
}

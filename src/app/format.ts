import type { CSSProperties } from "react";
import { Book } from "./book";

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const yearLabel = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`);

export const status = (b: Book) =>
  b.done ? "read" : b.reading ? "reading" : "to read";

// "(translated by Emily Wilson)" reads as "Homer, translated by Emily Wilson"
export const byline = (b: Book) =>
  b.author +
  (b.translation ? `, ${b.translation.replace(/^\(|\)$/g, "")}` : "");

export const slug = (b: Book) =>
  b.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Where the note is stored. Changing this would disconnect existing notes.
export const noteKey = (b: Book) =>
  b.notesPath?.replace(/^\/notes\//, "") ??
  b.title.toLowerCase().replace(/\s+/g, "-") + ".md";

// One steady colour per category, so books without a photo look like a set.
export const hue = (b: Book) =>
  ({
    "--h": [...b.category].reduce(
      (h, c) => (h * 31 + c.charCodeAt(0)) % 360,
      7,
    ),
  }) as CSSProperties;

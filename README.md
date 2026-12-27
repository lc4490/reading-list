# Leo's Reading List

https://leos-reading-list.vercel.app. Pushing to `main` updates the site.

    npm install
    npm run dev

- **Books** are in `src/app/readingList.ts`. Mark one `done: true` or `reading: true`; `rating` goes in halves.
- **Notes** are edited on the site after logging in (the Admin link at the bottom of a book). They are
  stored in Vercel Blob, with `public/notes/` as the fallback.
- **Spine photos** go in `public/spines/`. iPhone photos are HEIC, which only Safari can show, even
  when the file is named `.jpg`. Convert them first:

      sips -s format jpeg -Z 1600 photo.heic --out public/spines/name.jpg

  The untouched photos are in `originals/spines/`.

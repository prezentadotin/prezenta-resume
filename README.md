# Prezenta Resume

A free, open-source resume builder that runs entirely in your browser. No account, no server.

- **Start from what you have:** import a [Prezenta](https://www.prezenta.in) portfolio or any
  [JSON Resume](https://jsonresume.org) file.
- **Four templates**, all one column with standard section names and real, selectable text.
- **Match a job:** paste a job description to see which skills it asks for, then make a copy with
  your matching skills, points and projects first. It reorders; it never invents.
- **Download a PDF** or **share a link**. The link holds the resume itself, so nothing is uploaded.

## Run it

Needs Node 22 or later.

    npm install
    npm run dev      # start the app
    npm test         # logic, plus every template read back from its PDF
    npm run build    # static files in dist/, host them anywhere

To import from a different Prezenta server, copy `.env.example` to `.env`.

## How it works

| File | Does |
|---|---|
| `src/model.ts` | The resume format. Everything from outside is checked here |
| `src/jsonresume.ts` | Reads and writes JSON Resume |
| `src/tailor.ts` | Finds skills in a job description and reorders the resume |
| `src/share.ts` | Packs a resume into a link and back |
| `src/templates.ts`, `src/pdf.tsx` | The templates and the PDF |
| `src/Preview.tsx` | Shows the actual PDF, so the preview matches the download |

**Add a template:** add an entry in `src/templates.ts` and its id to `TEMPLATE_IDS` in
`src/model.ts`. The tests then check that its text reads back whole and in order.

**Teach it a skill:** add it to the list in `src/tailor.ts`.

## Limits

- "Scanner-friendly" means the PDF's text reads back complete and in order. It has not been tested
  against commercial hiring systems, and no tool can promise how each one behaves.
- Importing by Prezenta username needs an update to prezenta.in that is not live yet. Until then, start
  from a JSON Resume file or from scratch.
- The fonts cover Latin, Greek and Cyrillic. The app warns about anything else, such as Tamil or
  Hindi text and emoji.
- Share links are snapshots. They can't be edited or switched off after you send them.
- Job matching uses a fixed list of skills plus the ones in your resume, so it can miss niche ones.

## Planned

AI help with wording, cover letters, more scripts.

## Licence

MIT. The bundled fonts (Inter, IBM Plex Sans, Source Serif 4, Outfit, Bricolage Grotesque) are
under the SIL Open Font License.

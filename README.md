# VedaAI — Assessment Mapper

A tool for teachers: upload a question paper and a student's handwritten answer sheet, and it automatically extracts the questions, reads the handwriting, matches each answer to the question it belongs to, and grades it — with an interactive side-by-side viewer to check the AI's work.

## How it works

The pipeline runs in four stages, each a separate OpenAI vision call:

1. **Extract questions** — every page of the question paper is sent to the model, which pulls out each question (and sub-part) with its label, text, and max marks.
2. **Extract answers** — every page of the answer sheet is sent to the model along with the extracted questions for context. It returns handwritten "blocks" (bounding box + transcription + a tentative guess at which question it answers).
3. **Map answers to questions** — a reconciliation pass assigns each answer block to the question it actually answers (or to "unmatched" if it doesn't belong to any listed question), using both the tentative guess and the block's content.
4. **Grade** — each question is graded against its matched answer text, producing a score, a status (correct / partial / incorrect / unanswered), and short feedback.

The results land on the **Mapping** screen: a question list on one side, and the answer sheet — with matched blocks highlighted — on the other. Clicking a question scrolls the answer sheet to its matched block, and vice versa.

Sessions (including page images) are kept entirely in the **browser's IndexedDB** (`lib/sessionDb.ts`) — there's no database or server-side session store, so exams are local to the browser that created them and clearing site data wipes them. The API routes are stateless: each pipeline stage receives whatever data it needs in the request body and returns a result, which the client then persists locally. This also makes the app deployable to stateless serverless platforms (e.g. Vercel), where a server-side in-memory store wouldn't survive between requests. There's also no auth; a session's id is only a local IndexedDB key.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + React + TypeScript
- [Zustand](https://github.com/pmndrs/zustand) for client-side UI state
- [Zod](https://zod.dev) for schema validation, shared between the API routes and the client
- [OpenAI Responses API](https://platform.openai.com/docs/api-reference/responses) (structured outputs) for every extraction/mapping/grading call
- [pdfjs-dist](https://mozilla.github.io/pdf.js/) to rasterize uploaded PDFs into page images client-side
- Tailwind CSS + shadcn/ui components

## Setup

**Prerequisites:** Node.js 20+ and an OpenAI API key.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the env example and fill in your OpenAI key:
   ```bash
   cp .env.local.example .env.local
   ```
   ```
   OPENAI_API_KEY=sk-...
   OPENAI_MODEL=gpt-5.6-luna   # optional, defaults to gpt-5.6-luna
   ```
3. Run the dev server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Project structure

```
app/                    Next.js routes
  api/                  Stateless API routes — the 4 pipeline stages
  page.tsx              Single-page app shell; screen switching lives in client state
components/
  layout/                Sidebar, top bar, app shell, mobile nav
  home/                  Exams list
  upload/                File upload screen
  extracting/            Loading screen while the pipeline runs
  mapping/               Question list + answer viewer (the core UI)
  ui/                    shadcn/ui primitives
lib/
  store.ts               Zustand store — screen state, pipeline results, UI state
  pipeline.ts             Client-side orchestration of the 4 API calls + local persistence
  sessionDb.ts             Browser IndexedDB session store (client-only)
  schemas.ts              Zod schemas — domain types + LLM response contracts
  prompts.ts               System prompts for each pipeline stage
  openai.ts                OpenAI client + structured-output helper (server-only)
  pdf.ts                    Client-side PDF/image rasterization
  bbox.ts                   Bounding-box sanitization
```

# EmmaStudy

> Personal AI-powered study hub — built for a client.

A full-stack web app that helps students study smarter with AI. Upload your notes, and the app extracts text, generates quizzes, flashcards, video explanations, and a personalized study timetable — all powered by AI.

![EmmaStudy](https://img.shields.io/badge/EmmaStudy-AI%20Study%20Hub-E8B4B8?style=for-the-badge)

## Features

### 📝 Smart Note Upload
- Upload **PDF, DOCX, images, TXT, Markdown**
- Auto text extraction via `pdftotext`
- **AI vision fallback** for scanned/image-based PDFs (converts pages to images → Claude vision OCR)
- Re-upload & re-extract for failed notes
- Manual edit support

### 🧠 AI Quiz Generation
- Generates **10 MCQs** from your notes using AI
- Interactive quiz-taking UI with instant feedback
- Explanations for each answer
- Score tracking & attempt history

### 🃏 Flashcard Decks
- Generates **15 flashcards** (front/back/hint) from notes
- Flip-to-reveal study interface
- Spaced repetition tracking (Got It / Review Again)
- Progress saved per card

### 🎬 Video Explanations
- AI generates a **slide-by-slide lesson** from your notes
- Slide types: intro, concept, example, diagram, summary
- Narration text for each slide
- Interactive slide viewer with progress bar

### 💬 AI Chat Tutor
- Streaming chat with **Claude AI**
- Context-aware: attach a note for targeted Q&A
- Quick-start prompts
- Markdown-formatted responses

### 📅 Smart Timetable
- Add upcoming exams with dates
- AI generates a **day-by-day study plan** through exam dates
- Prioritizes subjects with sooner exams
- Toggle sessions as done
- Weekly calendar view with navigation

### 📊 Dashboard & Progress
- Notes count, quizzes taken, avg score, cards mastered
- Today's study plan
- Upcoming exams countdown
- Recent notes
- Notes-by-subject breakdown

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, Vite, Tailwind CSS, wouter, shadcn/ui |
| Backend | Hono (API routes), Cloudflare Workers runtime |
| Database | D1 (SQLite), Drizzle ORM |
| AI | AI SDK (Vercel), Claude Haiku 4.5 via OpenAI-compatible gateway |
| File Processing | `pdftotext`, `pdftoppm`, LibreOffice (headless), AI vision |
| Styling | Custom design system — rose, sage, lavender, peach palette |

## Project Structure

```
src/
├── api/
│   ├── routes/          # API endpoints
│   │   ├── notes.ts     # Upload, CRUD, re-extract
│   │   ├── quizzes.ts   # Generate & take quizzes
│   │   ├── flashcards.ts# Generate & study flashcards
│   │   ├── videos.ts    # Video explanation generation
│   │   ├── agent.ts     # AI chat streaming
│   │   ├── timetable.ts # AI timetable generation
│   │   ├── exams.ts     # Exam CRUD
│   │   ├── subjects.ts  # Subject CRUD
│   │   └── dashboard.ts # Stats aggregation
│   ├── database/
│   │   └── schema.ts    # Drizzle schema (9 tables)
│   └── lib/
│       ├── ai.ts        # AI provider setup
│       └── parse-json.ts# Strip markdown fences from AI JSON
├── web/
│   ├── pages/           # All page components
│   ├── components/      # UI components + sidebar
│   └── styles.css       # Custom animations & design tokens
└── file-processor.ts    # Standalone Bun sidecar for file extraction
```

## Setup

### Prerequisites
- Node.js 20+ or Bun
- `pdftotext` and `pdftoppm` (from `poppler-utils`)
- LibreOffice (headless, for DOCX)

### Install & Run

```bash
# Install dependencies
bun install

# Set up environment
cp .env.example .env.local
# Add your AI_GATEWAY_BASE_URL and AI_GATEWAY_API_KEY

# Run database migrations
bun run migrations:apply

# Start the file processor sidecar
bun --env-file .env.local file-processor.ts &

# Start dev server
vite --port 3016
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `AI_GATEWAY_BASE_URL` | OpenAI-compatible API base URL |
| `AI_GATEWAY_API_KEY` | API key for the AI gateway |

## Architecture Notes

- **File extraction runs as a separate Bun HTTP service** (port 3017) because the Cloudflare Workers runtime doesn't support `child_process`. The main API calls `http://localhost:3017/extract` to process uploads.
- **AI JSON parsing** strips markdown code fences (` ```json ``` `) that models sometimes wrap around JSON responses.
- **Chat uses `streamText` + `toUIMessageStreamResponse()`** for real-time streaming with the AI SDK v6 `useChat` hook via `DefaultChatTransport`.

## License

MIT

---

*Built with care for a client who needed a personal AI study companion.*

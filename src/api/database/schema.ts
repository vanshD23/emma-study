import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const subjects = sqliteTable("subjects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  colorTag: text("color_tag").notNull().default("rose"),
  createdAt: integer("created_at").notNull(),
});

export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id").references(() => subjects.id),
  filename: text("filename").notNull(),
  fileType: text("file_type").notNull(),
  extractedText: text("extracted_text").notNull().default(""),
  createdAt: integer("created_at").notNull(),
});

export const quizzes = sqliteTable("quizzes", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id),
  title: text("title").notNull(),
  questionsJson: text("questions_json").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const quizAttempts = sqliteTable("quiz_attempts", {
  id: text("id").primaryKey(),
  quizId: text("quiz_id").references(() => quizzes.id),
  score: integer("score").notNull(),
  total: integer("total").notNull(),
  answersJson: text("answers_json").notNull(),
  takenAt: integer("taken_at").notNull(),
});

export const flashcardDecks = sqliteTable("flashcard_decks", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id),
  title: text("title").notNull(),
  cardsJson: text("cards_json").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const flashcardProgress = sqliteTable("flashcard_progress", {
  id: text("id").primaryKey(),
  deckId: text("deck_id").references(() => flashcardDecks.id),
  cardIndex: integer("card_index").notNull(),
  status: text("status").notNull().default("unseen"), // unseen | got_it | review
  nextReview: integer("next_review"),
  interval: integer("interval").notNull().default(1),
});

export const exams = sqliteTable("exams", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id").references(() => subjects.id),
  examName: text("exam_name").notNull(),
  examDate: integer("exam_date").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const timetable = sqliteTable("timetable", {
  id: text("id").primaryKey(),
  date: integer("date").notNull(),
  subjectId: text("subject_id").references(() => subjects.id),
  topic: text("topic").notNull(),
  durationMins: integer("duration_mins").notNull().default(60),
  isDone: integer("is_done", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull(),
});

export const videoExplanations = sqliteTable("video_explanations", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id),
  title: text("title").notNull(),
  scriptJson: text("script_json").notNull(),
  createdAt: integer("created_at").notNull(),
});

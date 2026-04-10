import { Hono } from 'hono';
import { cors } from "hono/cors";
import { notesRoutes } from "./routes/notes";
import { quizzesRoutes } from "./routes/quizzes";
import { flashcardsRoutes } from "./routes/flashcards";
import { subjectsRoutes } from "./routes/subjects";
import { examsRoutes } from "./routes/exams";
import { timetableRoutes } from "./routes/timetable";
import { agentRoutes } from "./routes/agent";
import { videosRoutes } from "./routes/videos";
import { dashboardRoutes } from "./routes/dashboard";

const app = new Hono().basePath('api');

app.use(cors({ origin: "*" }));

app.get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }));

app.route('/subjects', subjectsRoutes);
app.route('/notes', notesRoutes);
app.route('/quizzes', quizzesRoutes);
app.route('/flashcards', flashcardsRoutes);
app.route('/exams', examsRoutes);
app.route('/timetable', timetableRoutes);
app.route('/videos', videosRoutes);
app.route('/agent', agentRoutes);
app.route('/dashboard', dashboardRoutes);

export default app;

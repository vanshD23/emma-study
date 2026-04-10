import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { Sidebar } from "./components/layout/Sidebar";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import Dashboard from "./pages/index";
import NotesPage from "./pages/notes";
import NoteDetailPage from "./pages/note-detail";
import QuizzesPage from "./pages/quizzes";
import QuizTakePage from "./pages/quiz-take";
import FlashcardsPage from "./pages/flashcards";
import FlashcardStudyPage from "./pages/flashcard-study";
import TimetablePage from "./pages/timetable";
import ChatPage from "./pages/chat";
import ProgressPage from "./pages/progress";

function App() {
  return (
    <Provider>
      <div className="flex min-h-screen bg-[#FAFAF8]">
        <Sidebar />
        <main className="flex-1 md:ml-60 min-h-screen">
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/notes" component={NotesPage} />
            <Route path="/notes/:id" component={NoteDetailPage} />
            <Route path="/quizzes" component={QuizzesPage} />
            <Route path="/quizzes/:id/take" component={QuizTakePage} />
            <Route path="/flashcards" component={FlashcardsPage} />
            <Route path="/flashcards/:id/study" component={FlashcardStudyPage} />
            <Route path="/timetable" component={TimetablePage} />
            <Route path="/chat" component={ChatPage} />
            <Route path="/progress" component={ProgressPage} />
          </Switch>
        </main>
      </div>
      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;

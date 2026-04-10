import { useEffect, useState, useRef } from "react";
import { Link } from "wouter";
import { Upload, BookOpen, Trash2, Plus, FileText, Image, File, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Note { id: string; filename: string; fileType: string; subjectId: string | null; createdAt: number; extractedText: string; }
interface Subject { id: string; name: string; colorTag: string; }

const COLOR_OPTIONS = ["rose", "sage", "lavender", "peach"];
const COLOR_MAP: Record<string, string> = {
  rose: "bg-[#F7E8EA] text-[#D4949A]",
  sage: "bg-[#E8F2ED] text-[#6BA88A]",
  lavender: "bg-[#F0EDFB] text-[#8B7EC8]",
  peach: "bg-[#FBF0ED] text-[#C87E6B]",
};

function fileIcon(type: string) {
  if (type.startsWith("image/")) return <Image size={16} className="text-[#C5B8E8]" />;
  if (type === "application/pdf") return <FileText size={16} className="text-[#E8B4B8]" />;
  return <File size={16} className="text-[#A8C5B5]" />;
}

function noteHasContent(note: Note) {
  return note.extractedText && note.extractedText.length > 30 && !note.extractedText.startsWith("[Text extraction failed");
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadCount, setUploadCount] = useState(0); // track concurrent uploads
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState("rose");
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploading = uploadCount > 0;

  const load = () => {
    Promise.all([
      fetch("/api/notes").then(r => r.json()),
      fetch("/api/subjects").then(r => r.json()),
    ]).then(([n, s]) => { setNotes(n); setSubjects(s); setLoading(false); });
  };
  useEffect(load, []);

  const uploadFile = async (file: File) => {
    setUploadError("");
    setUploadCount(c => c + 1);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (selectedSubject) fd.append("subjectId", selectedSubject);
      const res = await fetch("/api/notes/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Upload failed" }));
        setUploadError(err.error || "Upload failed");
      }
      load();
    } catch {
      setUploadError("Network error — upload failed");
    } finally {
      setUploadCount(c => c - 1);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    Array.from(e.dataTransfer.files).forEach(uploadFile);
  };

  const deleteNote = async (id: string) => {
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setNotes(n => n.filter(x => x.id !== id));
  };

  const addSubject = async () => {
    if (!newSubjectName.trim()) return;
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newSubjectName, colorTag: newSubjectColor }),
    });
    const { id } = await res.json();
    setSubjects(s => [...s, { id, name: newSubjectName, colorTag: newSubjectColor }]);
    setNewSubjectName("");
    setShowSubjectModal(false);
  };

  const filtered = selectedSubject ? notes.filter(n => n.subjectId === selectedSubject) : notes;

  return (
    <div className="px-6 py-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 animate-fade-up">
        <div>
          <h1 className="text-3xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>My Notes</h1>
          <p className="text-sm text-[#7A7A7A] mt-1">{notes.length} {notes.length === 1 ? "note" : "notes"} uploaded</p>
        </div>
        <Button onClick={() => setShowSubjectModal(true)} variant="outline" size="sm" className="gap-2 rounded-xl">
          <Plus size={14} /> Add Subject
        </Button>
      </div>

      {/* Subject filter */}
      {subjects.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-5 animate-fade-up-delay-1">
          <button
            onClick={() => setSelectedSubject(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${!selectedSubject ? "bg-[#E8B4B8] text-white" : "bg-[#F5F5F3] text-[#7A7A7A] hover:bg-[#F7E8EA]"}`}
          >
            All
          </button>
          {subjects.map(s => (
            <button
              key={s.id}
              onClick={() => setSelectedSubject(s.id === selectedSubject ? null : s.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${s.id === selectedSubject ? "bg-[#E8B4B8] text-white" : `${COLOR_MAP[s.colorTag] || COLOR_MAP.rose}`}`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Upload error */}
      {uploadError && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-sm text-red-600">
          <AlertCircle size={14} />
          {uploadError}
          <button onClick={() => setUploadError("")} className="ml-auto text-red-400 hover:text-red-600">✕</button>
        </div>
      )}

      {/* Upload zone */}
      <div
        className={`drop-zone rounded-2xl p-8 text-center mb-6 cursor-pointer transition-all animate-fade-up-delay-1 ${dragOver ? "drag-over" : ""} ${uploading ? "opacity-60 pointer-events-none" : ""}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.docx,.png,.jpg,.jpeg"
          className="hidden"
          onChange={e => { Array.from(e.target.files || []).forEach(uploadFile); e.target.value = ""; }}
        />
        <div className="w-12 h-12 bg-[#F7E8EA] rounded-2xl flex items-center justify-center mx-auto mb-3">
          {uploading ? (
            <div className="w-5 h-5 border-2 border-[#E8B4B8] border-t-transparent rounded-full animate-spin" />
          ) : (
            <Upload size={20} className="text-[#E8B4B8]" />
          )}
        </div>
        <p className="text-sm font-medium text-[#2D2D2D]">
          {uploading ? `Extracting text from ${uploadCount} file${uploadCount > 1 ? "s" : ""}...` : "Drop notes here or click to upload"}
        </p>
        <p className="text-xs text-[#7A7A7A] mt-1">PDF, images, DOCX, TXT, Markdown</p>
      </div>

      {/* Notes grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="bg-white rounded-2xl p-5 h-32 border border-[#EBEBEB] animate-pulse-soft" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen size={32} className="text-[#EBEBEB] mx-auto mb-3" />
          <p className="text-[#7A7A7A]" style={{ fontFamily: "Fraunces, serif" }}>
            {notes.length === 0 ? "Upload your first note to get started" : "No notes in this subject"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((note, i) => {
            const subject = subjects.find(s => s.id === note.subjectId);
            const hasContent = noteHasContent(note);
            return (
              <div key={note.id} className="bg-white rounded-2xl border border-[#EBEBEB] p-5 hover-card group animate-fade-up"
                style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${hasContent ? "bg-[#F7E8EA]" : "bg-amber-50"}`}>
                    {fileIcon(note.fileType)}
                  </div>
                  <button
                    onClick={(e) => { e.preventDefault(); deleteNote(note.id); }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-[#7A7A7A] hover:text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <Link href={`/notes/${note.id}`}>
                  <a>
                    <h3 className="font-medium text-[#2D2D2D] text-sm truncate mb-1">{note.filename}</h3>
                    <p className="text-xs text-[#7A7A7A] line-clamp-2 mb-3">
                      {hasContent
                        ? note.extractedText.slice(0, 100) + "..."
                        : <span className="text-amber-500 italic">⚠ No text extracted — click to fix</span>
                      }
                    </p>
                    <div className="flex items-center justify-between">
                      {subject && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${COLOR_MAP[subject.colorTag] || COLOR_MAP.rose}`}>
                          {subject.name}
                        </span>
                      )}
                      <span className="text-xs text-[#7A7A7A] ml-auto">{format(note.createdAt, "MMM d")}</span>
                    </div>
                  </a>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Subject Dialog */}
      <Dialog open={showSubjectModal} onOpenChange={setShowSubjectModal}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Fraunces, serif" }}>Add Subject</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-sm">Subject name</Label>
              <Input
                className="mt-1 rounded-xl"
                placeholder="e.g. Data Structures"
                value={newSubjectName}
                onChange={e => setNewSubjectName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addSubject()}
              />
            </div>
            <div>
              <Label className="text-sm">Color</Label>
              <div className="flex gap-2 mt-1">
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewSubjectColor(c)}
                    className={`w-8 h-8 rounded-full transition-all ${COLOR_MAP[c].split(" ")[0]} ${newSubjectColor === c ? "ring-2 ring-[#E8B4B8] ring-offset-2" : ""}`}
                  />
                ))}
              </div>
            </div>
            <Button
              onClick={addSubject}
              className="w-full rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0"
            >
              Create Subject
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

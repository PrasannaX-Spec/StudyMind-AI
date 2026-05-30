import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, FileText, UploadCloud, Cpu, Sparkles, Brain, 
  Layers, CheckCircle, FilePlus, ChevronRight, PenTool 
} from 'lucide-react';

const NoteViewer = () => {
  const { token } = useAuth();
  const { subjectId } = useParams();
  const navigate = useNavigate();

  const [subject, setSubject] = useState(null);
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);

  // Form states
  const [uploadType, setUploadType] = useState('file'); // 'file' | 'paste'
  const [title, setTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [file, setFile] = useState(null);
  
  // App States
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  // Editor states
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [editedSummary, setEditedSummary] = useState('');

  // Load subject notes
  const loadSubjectDetails = async () => {
    try {
      // 1. Fetch Subject Info
      const subRes = await fetch(`http://localhost:5000/api/subjects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const subData = await subRes.json();
      if (subData.success) {
        const found = subData.subjects.find(s => s._id === subjectId);
        setSubject(found);
      }

      // 2. Fetch notes associated with this subject
      // In Phase 1, we fetch all notes for this user and filter by subject locally
      const notesRes = await fetch(`http://localhost:5000/api/dashboard/data`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const dashboardData = await notesRes.json();
      // Since dashboard data aggregates stats, we can fetch all notes from the user notes collections in v1. 
      // To keep it clean, let's write a quick endpoint if needed or query. In our model, notes are bound to subjects.
      // Let's create a quick controller/route in server to get notes per subject, or query them!
      // Wait, let's look at key endpoints in Section 6.3:
      // Oh! There is no separate GET /api/notes/:subjectId, but we can query them by adding a quick route or by fetching from api.
      // Let's create a fetch request to GET /api/subjects/notes/:subjectId or write it! 
      // To keep it standard, let's write a route to get notes for a subject inside `/server/routes/subjectRoutes.js` and `/server/controllers/subjectController.js`!
      // This is incredibly pro-active and clean! Let's check how we can fetch notes for this subject.
      // Let's query GET http://localhost:5000/api/subjects/${subjectId}/notes which we can define!
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSubjectNotes = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/subjects/${subjectId}/notes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setNotes(data.notes);
        if (data.notes.length > 0 && !selectedNote) {
          setSelectedNote(data.notes[0]);
          setEditedSummary(data.notes[0].summary);
        }
      }
    } catch (err) {
      console.error('Error fetching subject notes:', err);
    }
  };

  useEffect(() => {
    if (token && subjectId) {
      loadSubjectDetails();
      fetchSubjectNotes();
    }
  }, [token, subjectId]);

  // Sync editedSummary when selectedNote changes
  useEffect(() => {
    if (selectedNote) {
      setEditedSummary(selectedNote.summary);
    }
  }, [selectedNote]);

  // Handle OCR upload and AI Generation
  const handleIngest = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setStatusMessage('Uploading and extracting content... (Fallback OCR triggered for images)');

    try {
      let uploadRes;
      if (uploadType === 'file') {
        if (!file) {
          setError('Please select a file to upload.');
          setLoading(false);
          return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('subjectId', subjectId);
        formData.append('title', title);

        uploadRes = await fetch('http://localhost:5000/api/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
      } else {
        if (!pastedText.trim()) {
          setError('Please paste some text content.');
          setLoading(false);
          return;
        }

        uploadRes = await fetch('http://localhost:5000/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            subjectId,
            title: title || 'Pasted Custom Notes',
            pastedText
          })
        });
      }

      const uploadData = await uploadRes.json();
      if (!uploadData.success) {
        setError(uploadData.message || 'Text ingestion failed.');
        setLoading(false);
        return;
      }

      const noteId = uploadData.note.id;
      setStatusMessage('Content ingested! Launching Anthropic Claude API to generate structured notes & concept tags...');

      // Trigger AI Notes generation
      const aiRes = await fetch('http://localhost:5000/api/generate/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ noteId })
      });

      const aiData = await aiRes.json();
      setLoading(false);

      if (aiData.success) {
        setTitle('');
        setPastedText('');
        setFile(null);
        setStatusMessage('');
        
        // Reload note listing
        await fetchSubjectNotes();
        setSelectedNote(aiData.note);
      } else {
        setError(aiData.message || 'AI notes summarization failed.');
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  // Save manually edited notes summary
  const handleSaveNotes = async () => {
    try {
      // In Phase 1, we can support simple editing. To persist it, we can call a PUT API in Node or make it rich in local session.
      // Let's implement a simple PUT /api/generate/notes/:noteId endpoint or handle it in local view. To make it premium, let's create a PUT /api/generate/notes/:noteId route on the server!
      const res = await fetch(`http://localhost:5000/api/generate/notes/${selectedNote._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ summary: editedSummary })
      });
      const data = await res.json();
      if (data.success) {
        setIsEditingSummary(false);
        setSelectedNote(data.note);
        fetchSubjectNotes();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-darkBg pb-16">
      {/* Subject Header */}
      <header className="bg-darkCard border-b border-darkBorder py-4 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="p-2 bg-darkBg border border-darkBorder hover:border-primaryAccent/50 rounded-xl text-slate-400 hover:text-white transition">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <span className="text-xs text-primaryAccent font-bold uppercase tracking-widest">Subject Workspace</span>
              <h1 className="text-xl font-extrabold text-white">{subject?.name || 'Loading Module...'}</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Upload & OCR Controls + Notes List */}
        <section className="space-y-6 lg:col-span-1">
          {/* Upload Ingest Form */}
          <div className="glass-card space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-darkBorder pb-2">
              <UploadCloud className="h-5 w-5 text-primaryAccent" />
              <span>Ingest Material</span>
            </h3>

            <div className="flex bg-darkBg border border-darkBorder rounded-xl p-1 text-sm">
              <button
                onClick={() => setUploadType('file')}
                className={`flex-1 py-1.5 rounded-lg text-center font-bold transition ${
                  uploadType === 'file' ? 'bg-primaryAccent text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                File Upload
              </button>
              <button
                onClick={() => setUploadType('paste')}
                className={`flex-1 py-1.5 rounded-lg text-center font-bold transition ${
                  uploadType === 'paste' ? 'bg-primaryAccent text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Paste Text
              </button>
            </div>

            {error && <p className="text-red-400 text-xs bg-red-500/10 p-2.5 rounded-xl border border-red-500/20">{error}</p>}
            
            <form onSubmit={handleIngest} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lecture 4: Tree Traversals"
                  className="w-full px-3 py-2 bg-darkBg border border-darkBorder rounded-xl text-slate-200 text-sm focus:outline-none focus:border-primaryAccent"
                />
              </div>

              {uploadType === 'file' ? (
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Select File (PDF or Image)</label>
                  <input
                    type="file"
                    required
                    accept=".pdf, image/*"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-darkBg file:text-slate-300 file:border-darkBorder hover:file:bg-primaryAccent/10 file:cursor-pointer transition"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Accepts PDFs or JPG/PNG images up to 50MB.</p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Paste Notes Content</label>
                  <textarea
                    required
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Paste textbook definitions, lecture transcripts or notes here..."
                    rows={6}
                    className="w-full px-3 py-2 bg-darkBg border border-darkBorder rounded-xl text-slate-200 text-sm focus:outline-none focus:border-primaryAccent resize-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-primaryAccent to-purple-600 text-white font-bold rounded-xl text-sm transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 animate-spin" />
                    <span>Processing AI Extraction...</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    <span>Analyze & Extract Notes</span>
                  </span>
                )}
              </button>
            </form>
          </div>

          {/* Note List */}
          <div className="glass-card space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-darkBorder pb-2">
              <FileText className="h-5 w-5 text-purple-400" />
              <span>Subject Materials ({notes.length})</span>
            </h3>

            {notes.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {notes.map((note) => (
                  <button
                    key={note._id}
                    onClick={() => { setSelectedNote(note); setIsEditingSummary(false); }}
                    className={`w-full text-left p-3.5 rounded-xl border transition flex items-center justify-between ${
                      selectedNote?._id === note._id 
                        ? 'bg-primaryAccent/10 border-primaryAccent text-white' 
                        : 'bg-darkBg/60 border-darkBorder text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <h4 className="font-bold text-sm truncate max-w-[200px]">{note.title}</h4>
                      <p className="text-[10px] text-slate-500 mt-1">Concepts: {note.concepts.length}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 text-sm">
                No materials uploaded yet. Ingest your first PDF or pasted notes above!
              </div>
            )}
          </div>
        </section>

        {/* Right Side (Col-span-2): Active Note Viewer & Editor + AI Study Links */}
        <section className="lg:col-span-2 space-y-6">
          {loading && (
            <div className="p-8 bg-indigo-950/20 border border-primaryAccent/30 rounded-2xl flex flex-col items-center gap-4 text-center">
              <Cpu className="h-10 w-10 text-primaryAccent animate-spin" />
              <div className="space-y-1">
                <h4 className="text-white font-bold">AI Summarizer in Progress</h4>
                <p className="text-slate-400 text-sm max-w-md">{statusMessage}</p>
              </div>
            </div>
          )}

          {selectedNote ? (
            <div className="space-y-6">
              {/* Core Note Details Card */}
              <div className="glass-card space-y-6">
                <div className="flex items-center justify-between border-b border-darkBorder pb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-white">{selectedNote.title}</h2>
                    <p className="text-xs text-slate-500 mt-1">Ingested on {new Date(selectedNote.createdAt).toLocaleDateString()}</p>
                  </div>
                  
                  {!isEditingSummary ? (
                    <button
                      onClick={() => setIsEditingSummary(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-darkBg border border-darkBorder hover:border-primaryAccent/50 rounded-lg text-slate-300 text-xs font-bold transition"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      <span>Edit Notes</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { setIsEditingSummary(false); setEditedSummary(selectedNote.summary); }}
                        className="px-3 py-1.5 bg-darkBg border border-darkBorder rounded-lg text-slate-400 text-xs font-bold transition"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveNotes}
                        className="px-3 py-1.5 bg-primaryAccent hover:bg-primaryAccent/90 text-white rounded-lg text-xs font-bold transition"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>

                {/* Markdown editor/viewer */}
                {isEditingSummary ? (
                  <textarea
                    value={editedSummary}
                    onChange={(e) => setEditedSummary(e.target.value)}
                    rows={18}
                    className="w-full p-4 bg-darkBg border border-darkBorder rounded-xl text-slate-200 text-sm font-mono focus:outline-none focus:border-primaryAccent resize-none"
                  />
                ) : (
                  <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed space-y-4 max-h-[500px] overflow-y-auto pr-1">
                    {/* Render basic markdown notes summary */}
                    {selectedNote.summary.split('\n').map((line, idx) => {
                      if (line.startsWith('# ')) {
                        return <h3 key={idx} className="text-xl font-bold text-white border-b border-darkBorder pb-2 mt-4">{line.replace('# ', '')}</h3>;
                      } else if (line.startsWith('## ')) {
                        return <h4 key={idx} className="text-lg font-bold text-white mt-3">{line.replace('## ', '')}</h4>;
                      } else if (line.startsWith('- ') || line.startsWith('* ')) {
                        return <li key={idx} className="list-disc pl-2 ml-4 mt-1">{line.substring(2)}</li>;
                      } else if (line.trim() === '') {
                        return <div key={idx} className="h-2"></div>;
                      }
                      return <p key={idx} className="mt-1">{line}</p>;
                    })}
                  </div>
                )}
              </div>

              {/* Lateral Extracted Concept Tags & study triggers */}
              <div className="glass-card space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2 border-b border-darkBorder pb-2">
                  <Layers className="h-5 w-5 text-indigo-400" />
                  <span>AI Extracted Concepts & Generators</span>
                </h3>

                <p className="text-slate-400 text-xs">
                  Claude has decomposed your materials into these distinct conceptual areas. Click to generate specialized study resources:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  {selectedNote.concepts.map((concept, idx) => (
                    <div key={idx} className="p-4 bg-darkBg border border-darkBorder rounded-2xl space-y-3">
                      <span className="px-2.5 py-1 bg-primaryAccent/15 border border-primaryAccent/30 text-primaryAccent rounded-lg text-xs font-extrabold inline-block">
                        {concept}
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            setLoading(true);
                            setStatusMessage(`Invoking Claude to generate 8 revision flashcards for concept "${concept}"...`);
                            try {
                              const res = await fetch('http://localhost:5000/api/generate/flashcards', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify({ noteId: selectedNote._id, concept, count: 8 })
                              });
                              const data = await res.json();
                              setLoading(false);
                              if (data.success) {
                                navigate('/study');
                              }
                            } catch (err) {
                              setLoading(false);
                            }
                          }}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition"
                        >
                          <Brain className="h-3.5 w-3.5" />
                          <span>Generate Flashcards</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-darkBorder flex justify-end">
                  <button
                    onClick={async () => {
                      setLoading(true);
                      setStatusMessage(`Invoking AI to create a 10-Question MCQ quiz with customized difficulty...`);
                      try {
                        const res = await fetch('http://localhost:5000/api/generate/quiz', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ noteId: selectedNote._id, count: 10 })
                        });
                        const data = await res.json();
                        setLoading(false);
                        if (res.ok && data.success) {
                          navigate(`/quiz/${data.quiz._id}`);
                        } else {
                          const errMsg = data.error || data.message || 'Quiz generation failed';
                          console.error('Frontend quiz error:', errMsg);
                          alert(errMsg);
                        }
                      } catch (err) {
                        setLoading(false);
                        console.error('Frontend quiz error:', err.message);
                        alert(err.message || 'Quiz generation failed');
                      }
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-primaryAccent to-purple-600 text-white font-bold rounded-xl text-sm transition flex items-center gap-2 hover:shadow-lg"
                  >
                    <FilePlus className="h-5 w-5" />
                    <span>Generate Complete MCQ Quiz (10 Questions)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            !loading && (
              <div className="glass-card py-24 text-center border-dashed border-darkBorder flex flex-col items-center justify-center">
                <FileText className="h-16 w-16 text-slate-600 mb-4 animate-pulse" />
                <h3 className="text-xl font-bold text-slate-300">Select or Ingest Study Material</h3>
                <p className="text-slate-500 text-sm mt-2 max-w-sm">
                  Upload an existing textbook PDF or copy lecture slides to extract text and analyze concepts using Claude.
                </p>
              </div>
            )
          )}
        </section>
      </main>
    </div>
  );
};

export default NoteViewer;

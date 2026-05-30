import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { 
  GraduationCap, BookOpen, Brain, BookMarked, BarChart3, AlertTriangle, 
  Settings, LogOut, CheckCircle, HelpCircle, Sparkles, FolderPlus, ArrowRight 
} from 'lucide-react';

const Dashboard = () => {
  const { user, token, logout, updatePreferences } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectDesc, setNewSubjectDesc] = useState('');
  const [showPrefModal, setShowPrefModal] = useState(false);
  const [difficulty, setDifficulty] = useState('');
  const [style, setStyle] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Load Dashboard Data & Subjects
  const fetchDashboardData = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/dashboard/data', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const resData = await res.json();
      if (resData.success) {
        setDashboard(resData.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/subjects', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setSubjects(data.subjects);
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
    }
  };

  useEffect(() => {
    if (token) {
      setLoading(true);
      Promise.all([fetchDashboardData(), fetchSubjects()]).finally(() => setLoading(false));
    }
  }, [token]);

  // Initializing preference inputs once user loads
  useEffect(() => {
    if (user && user.preferences) {
      setDifficulty(user.preferences.difficultyLevel);
      setStyle(user.preferences.preferredStyle);
    }
  }, [user]);

  // Save Learning Settings
  const handleSavePreferences = async (e) => {
    e.preventDefault();
    const res = await updatePreferences(difficulty, style);
    if (res.success) {
      setShowPrefModal(false);
      fetchDashboardData();
    }
  };

  // Create Subject
  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    try {
      const res = await fetch('http://localhost:5000/api/subjects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newSubjectName, description: newSubjectDesc })
      });
      const data = await res.json();
      if (data.success) {
        setNewSubjectName('');
        setNewSubjectDesc('');
        fetchSubjects();
        fetchDashboardData(); // update stats
      }
    } catch (err) {
      console.error('Error creating subject:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-darkBg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <GraduationCap className="h-16 w-16 text-primaryAccent animate-bounce" />
          <h2 className="text-xl font-bold text-slate-300">Synchronizing learning profile...</h2>
        </div>
      </div>
    );
  }

  const overall = dashboard?.overallStats;

  return (
    <div className="min-h-screen bg-darkBg pb-16">
      {/* 1. Header Layout */}
      <header className="sticky top-0 z-40 bg-darkCard/80 backdrop-blur-md border-b border-darkBorder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primaryAccent/10 rounded-xl">
              <GraduationCap className="h-8 w-8 text-primaryAccent" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-wide">StudyMind<span className="text-primaryAccent">.AI</span></h1>
              <p className="text-xs text-slate-400 font-medium">Adaptive MERN Study System</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowPrefModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-darkBg border border-darkBorder hover:border-primaryAccent/50 rounded-xl text-slate-300 text-sm font-semibold transition"
            >
              <Settings className="h-4 w-4 text-slate-400" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button 
              onClick={logout}
              className="flex items-center gap-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-xl text-red-400 text-sm font-semibold transition"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-8 glass-card bg-gradient-to-r from-darkCard to-indigo-950/20 relative overflow-hidden">
          <div className="z-10">
            <h2 className="text-3xl font-extrabold text-white">Hi, {user?.name || 'Student'} 👋</h2>
            <p className="text-slate-400 mt-2 max-w-xl">
              Your AI profile is initialized. Ready to generate notes, study customized flashcards, or take MCQ quizzes to boost your knowledge gaps?
            </p>
            <div className="flex flex-wrap gap-3 mt-4">
              <span className="px-3 py-1 bg-primaryAccent/15 text-primaryAccent border border-primaryAccent/30 rounded-full text-xs font-bold">
                Difficulty: {user?.preferences?.difficultyLevel || 'Beginner'}
              </span>
              <span className="px-3 py-1 bg-secondaryAccent/15 text-secondaryAccent border border-secondaryAccent/30 rounded-full text-xs font-bold">
                Style: {user?.preferences?.preferredStyle || 'Mixed'}
              </span>
            </div>
          </div>
          <div className="z-10 shrink-0">
            {overall?.dueRevisionsCount > 0 ? (
              <Link 
                to="/study"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-bold rounded-xl shadow-lg transition duration-200"
              >
                <Brain className="h-5 w-5 animate-pulse" />
                <span>Revise {overall.dueRevisionsCount} Due Cards</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <span className="inline-block px-5 py-3 bg-green-500/10 border border-green-500/30 text-green-400 font-bold rounded-xl text-sm">
                🎉 Flashcards fully caught up!
              </span>
            )}
          </div>
        </div>

        {/* 2. Key Statistics Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="glass-card flex items-center gap-4">
            <div className="p-3.5 bg-indigo-500/10 rounded-2xl text-indigo-400">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-semibold">Average Accuracy</p>
              <h3 className="text-2xl font-black text-white mt-1">{overall?.overallAccuracy || 0}%</h3>
            </div>
          </div>

          <div className="glass-card flex items-center gap-4">
            <div className="p-3.5 bg-pink-500/10 rounded-2xl text-pink-400">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-semibold">Quizzes Taken</p>
              <h3 className="text-2xl font-black text-white mt-1">{overall?.totalQuizzesAttempted || 0}</h3>
            </div>
          </div>

          <div className="glass-card flex items-center gap-4">
            <div className="p-3.5 bg-amber-500/10 rounded-2xl text-amber-400">
              <Brain className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-semibold">Due Flashcards</p>
              <h3 className="text-2xl font-black text-white mt-1">{overall?.dueRevisionsCount || 0}</h3>
            </div>
          </div>

          <div className="glass-card flex items-center gap-4">
            <div className="p-3.5 bg-green-500/10 rounded-2xl text-green-400">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-semibold">Study Subjects</p>
              <h3 className="text-2xl font-black text-white mt-1">{overall?.totalSubjectsCount || 0}</h3>
            </div>
          </div>
        </section>

        {/* 3. Adaptive Weak-Area Booster Section */}
        {dashboard?.weakConcepts && dashboard.weakConcepts.length > 0 && (
          <section className="p-6 bg-amber-500/5 border border-amber-500/20 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <AlertTriangle className="h-24 w-24 text-amber-500" />
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500 shrink-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-2 w-full">
                <h4 className="text-lg font-bold text-amber-400 flex items-center gap-2">
                  <span>Adaptive Weak-Area Booster Flagged</span>
                  <span className="px-2 py-0.5 bg-amber-500/15 rounded-md text-xs font-medium">Attention Required</span>
                </h4>
                <p className="text-slate-300 text-sm">
                  You are scoring below 50% on key concepts. Let's practice flashcards focused entirely on these weak spots to build retention:
                </p>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {dashboard.weakConcepts.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs font-bold text-amber-200">
                      <span>{item.concept}</span>
                      <span className="px-1.5 py-0.5 bg-red-500/20 text-red-300 border border-red-500/30 rounded-md text-[10px]">{item.accuracy}% Accuracy</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3">
                  <Link 
                    to="/study" 
                    className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-darkBg font-extrabold text-sm rounded-xl transition duration-200 shadow-md"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Trigger Weak-Area Flashcard Booster</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. AI Misconception Diagnosis Engine Panel */}
        {dashboard?.recentMisconceptions && dashboard.recentMisconceptions.length > 0 && (
          <section className="glass-card space-y-4 border-primaryAccent/20 bg-indigo-950/5">
            <div className="flex items-center gap-2.5 text-white font-extrabold text-xl">
              <Sparkles className="h-6 w-6 text-primaryAccent animate-pulse" />
              <h3>AI Misconception Diagnostic Log</h3>
            </div>
            <p className="text-slate-400 text-sm">
              The misconception diagnosis engine automatically tracks details of incorrect answers in past quiz sessions:
            </p>
            <div className="space-y-4 mt-4">
              {dashboard.recentMisconceptions.map((item, idx) => (
                <div key={idx} className="p-5 bg-darkBg/60 border border-darkBorder/80 rounded-2xl hover:border-primaryAccent/20 transition space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-red-400 font-bold text-sm bg-red-500/5 px-2.5 py-1 border border-red-500/20 rounded-lg">
                      Confusion: {item.title}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">{new Date(item.timestamp).toLocaleDateString()} • {item.subjectName}</span>
                  </div>
                  <p className="text-slate-300 text-sm italic">"{item.description}"</p>
                  <div className="flex items-center gap-2 text-xs text-primaryAccent font-bold pt-1">
                    <CheckCircle className="h-4 w-4 shrink-0" />
                    <span>Fix: {item.remedialAction}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 5. Concept Analytics (Accuracy Bar Dashboard) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass-card space-y-6">
            <div className="flex items-center justify-between border-b border-darkBorder pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-indigo-400" />
                <span>Concept-Level Accuracy Analytics</span>
              </h3>
              <span className="text-xs text-slate-400 font-medium">Adaptive Metrics</span>
            </div>

            {dashboard?.conceptStats && dashboard.conceptStats.length > 0 ? (
              <div className="space-y-5">
                {dashboard.conceptStats.map((item, idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-300 font-semibold">{item.concept}</span>
                      <span className={`font-bold ${item.accuracy >= 70 ? 'text-green-400' : item.accuracy >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                        {item.accuracy}% ({item.correct}/{item.total} MCQs)
                      </span>
                    </div>
                    <div className="w-full bg-darkBg border border-darkBorder/40 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.accuracy >= 70 ? 'bg-green-500' : item.accuracy >= 50 ? 'bg-amber-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${item.accuracy}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 border border-dashed border-darkBorder rounded-2xl text-slate-500">
                <HelpCircle className="h-12 w-12 mx-auto text-slate-600 mb-3" />
                <p>No concepts tested yet. Complete a quiz to analyze topic strengths.</p>
              </div>
            )}
          </div>

          {/* Subject & Document Manager Panel */}
          <div className="space-y-6">
            {/* Create Subject Card */}
            <div className="glass-card space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FolderPlus className="h-5 w-5 text-pink-400" />
                <span>Create Subject</span>
              </h3>
              <form onSubmit={handleCreateSubject} className="space-y-4">
                <div>
                  <input
                    type="text"
                    required
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Subject e.g. Data Structures"
                    className="w-full px-4 py-2.5 bg-darkBg border border-darkBorder rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-primaryAccent text-sm transition"
                  />
                </div>
                <div>
                  <textarea
                    value={newSubjectDesc}
                    onChange={(e) => setNewSubjectDesc(e.target.value)}
                    placeholder="Description (Optional)"
                    rows={2}
                    className="w-full px-4 py-2.5 bg-darkBg border border-darkBorder rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-primaryAccent text-sm transition resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-bold rounded-xl text-sm transition duration-200"
                >
                  Create Module
                </button>
              </form>
            </div>

            {/* Subjects List */}
            <div className="glass-card space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BookMarked className="h-5 w-5 text-purple-400" />
                <span>Your Subjects ({subjects.length})</span>
              </h3>
              
              {subjects.length > 0 ? (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {subjects.map((sub) => (
                    <Link
                      key={sub._id}
                      to={`/subject/${sub._id}`}
                      className="block p-3.5 bg-darkBg/60 border border-darkBorder hover:border-primaryAccent/30 rounded-xl transition text-left"
                    >
                      <h4 className="text-slate-200 font-bold text-sm">{sub.name}</h4>
                      {sub.description && (
                        <p className="text-slate-400 text-xs mt-1 truncate">{sub.description}</p>
                      )}
                      <div className="flex items-center gap-1.5 text-xs text-primaryAccent font-semibold mt-2.5">
                        <span>Upload & Study</span>
                        <ArrowRight className="h-3 w-3" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-500 text-sm">
                  Create a subject module to begin uploads.
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* 6. Settings preferences Modal */}
      {showPrefModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-darkCard border border-darkBorder rounded-2xl p-6 space-y-4 relative">
            <h3 className="text-xl font-bold text-white flex items-center gap-2 border-b border-darkBorder pb-2">
              <Settings className="h-5 w-5 text-primaryAccent" />
              <span>Update AI Settings</span>
            </h3>

            <form onSubmit={handleSavePreferences} className="space-y-4 pt-2">
              <div>
                <label className="block text-slate-300 text-sm font-semibold mb-1.5">Target Difficulty Level</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full py-2.5 px-3 bg-darkBg border border-darkBorder rounded-xl text-slate-200 focus:outline-none focus:border-primaryAccent"
                >
                  <option value="Beginner">Beginner (Concept definitions)</option>
                  <option value="Intermediate">Intermediate (Logic, medium questions)</option>
                  <option value="Advanced">Advanced (Scenarios, math, analysis)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 text-sm font-semibold mb-1.5">Preferred MCQ Style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full py-2.5 px-3 bg-darkBg border border-darkBorder rounded-xl text-slate-200 focus:outline-none focus:border-primaryAccent"
                >
                  <option value="Definitions">Definitions & Details</option>
                  <option value="Scenario-based">Scenario-based Cases</option>
                  <option value="Numerical">Formulas & Numericals</option>
                  <option value="Mixed">Mixed Modes</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4 border-t border-darkBorder">
                <button
                  type="button"
                  onClick={() => setShowPrefModal(false)}
                  className="flex-1 py-2.5 bg-darkBg border border-darkBorder rounded-xl text-slate-400 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-bold rounded-xl text-sm transition"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

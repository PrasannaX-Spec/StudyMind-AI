import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Brain, Sparkles, CheckCircle2, AlertCircle, 
  HelpCircle, ChevronRight, RotateCcw, ThumbsUp 
} from 'lucide-react';

const FlashcardStudy = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);

  // Stats for this session
  const [easyCount, setEasyCount] = useState(0);
  const [mediumCount, setMediumCount] = useState(0);
  const [hardCount, setHardCount] = useState(0);

  // Fetch due cards
  const fetchDueCards = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://localhost:5000/api/dashboard/due', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setCards(data.dueFlashcards);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDueCards();
    }
  }, [token]);

  // Rate Card Spaced Repetition (Easy / Medium / Hard)
  const handleRateCard = async (rating) => {
    const card = cards[currentIndex];
    
    // Log stats locally
    if (rating === 'Easy') setEasyCount(c => c + 1);
    if (rating === 'Medium') setMediumCount(c => c + 1);
    if (rating === 'Hard') setHardCount(c => c + 1);

    try {
      // Trigger API update
      await fetch('http://localhost:5000/api/quiz/rate', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ flashcardId: card._id, rating })
      });
    } catch (err) {
      console.error('Failed to log flashcard rating:', err);
    }

    // Progress to next card or complete
    if (currentIndex < cards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(c => c + 1);
      }, 300);
    } else {
      setCompleted(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-darkBg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Brain className="h-14 w-14 text-primaryAccent animate-bounce" />
          <h2 className="text-xl font-bold text-slate-300">Retrieving due cards...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-darkBg pb-16">
      {/* Header */}
      <header className="bg-darkCard border-b border-darkBorder py-4 sticky top-0 z-45">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="p-2 bg-darkBg border border-darkBorder hover:border-primaryAccent/50 rounded-xl text-slate-400 hover:text-white transition">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <span className="text-xs text-primaryAccent font-bold uppercase tracking-widest">Spaced Revision</span>
              <h1 className="text-xl font-extrabold text-white">Active Recalling Deck</h1>
            </div>
          </div>
          {!completed && cards.length > 0 && (
            <span className="px-4 py-1.5 bg-darkBg border border-darkBorder rounded-full text-xs font-extrabold text-slate-400">
              Card {currentIndex + 1} of {cards.length}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-12">
        {completed ? (
          /* Premium Session Completion Screen */
          <div className="glass-card text-center py-12 space-y-6 relative overflow-hidden bg-gradient-to-br from-darkCard to-indigo-950/10">
            <div className="inline-flex p-4 bg-green-500/10 border border-green-500/20 text-green-400 rounded-3xl animate-bounce">
              <CheckCircle2 className="h-16 w-16" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-3xl font-extrabold text-white">Revision Session Complete!</h2>
              <p className="text-slate-400 text-sm max-w-md mx-auto">
                Excellent active recalling! Claude has re-computed your memory curves and rescheduled these topics automatically.
              </p>
            </div>

            {/* Session Stats Summary */}
            <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto p-4 bg-darkBg border border-darkBorder rounded-2xl">
              <div className="text-center">
                <span className="text-xs text-green-400 font-bold block">Easy</span>
                <span className="text-2xl font-black text-white mt-1">{easyCount}</span>
              </div>
              <div className="text-center border-x border-darkBorder">
                <span className="text-xs text-amber-400 font-bold block">Medium</span>
                <span className="text-2xl font-black text-white mt-1">{mediumCount}</span>
              </div>
              <div className="text-center">
                <span className="text-xs text-red-400 font-bold block">Hard</span>
                <span className="text-2xl font-black text-white mt-1">{hardCount}</span>
              </div>
            </div>

            <div className="pt-4 flex gap-4 justify-center">
              <button
                onClick={() => {
                  setCompleted(false);
                  setCurrentIndex(0);
                  setEasyCount(0);
                  setMediumCount(0);
                  setHardCount(0);
                  fetchDueCards();
                }}
                className="flex items-center gap-2 px-6 py-3 bg-darkBg border border-darkBorder hover:border-slate-700 rounded-xl text-slate-300 font-semibold text-sm transition"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Study Again</span>
              </button>
              <Link
                to="/"
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-bold rounded-xl text-sm transition shadow-md"
              >
                <span>Back to Dashboard</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : cards.length > 0 ? (
          /* Active Study Deck */
          <div className="space-y-8">
            {/* The Flipping Card Component */}
            <div 
              onClick={() => setIsFlipped(!isFlipped)}
              className={`flip-card w-full h-80 cursor-pointer ${isFlipped ? 'flipped' : ''}`}
            >
              <div className="flip-card-inner">
                {/* Front Side: Question */}
                <div className="flip-card-front bg-darkCard border-2 border-darkBorder flex flex-col justify-between p-8 text-left shadow-xl shadow-black/10">
                  <div className="flex items-center justify-between border-b border-darkBorder/40 pb-3">
                    <span className="px-2.5 py-1 bg-primaryAccent/15 border border-primaryAccent/30 text-primaryAccent rounded-lg text-xs font-extrabold">
                      {cards[currentIndex].concept}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Concept Query</span>
                  </div>
                  <div className="flex-1 flex items-center justify-center py-6">
                    <h3 className="text-xl md:text-2xl font-bold text-white text-center leading-relaxed">
                      {cards[currentIndex].question}
                    </h3>
                  </div>
                  <div className="text-center text-slate-500 text-xs font-medium border-t border-darkBorder/40 pt-3">
                    Click card to flip and reveal answer
                  </div>
                </div>

                {/* Back Side: Answer */}
                <div className="flip-card-back bg-darkCard border-2 border-primaryAccent/40 flex flex-col justify-between p-8 text-left shadow-xl shadow-primaryAccent/5">
                  <div className="flex items-center justify-between border-b border-darkBorder/40 pb-3">
                    <span className="px-2.5 py-1 bg-green-500/15 border border-green-500/30 text-green-400 rounded-lg text-xs font-extrabold">
                      Correct Answer
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Solution Revealed</span>
                  </div>
                  <div className="flex-1 flex items-center justify-center py-6 overflow-y-auto max-h-[160px] pr-1">
                    <p className="text-slate-200 text-base md:text-lg leading-relaxed text-center font-medium">
                      {cards[currentIndex].answer}
                    </p>
                  </div>
                  <div className="text-center text-slate-500 text-xs font-medium border-t border-darkBorder/40 pt-3">
                    Rate how easily you remembered this
                  </div>
                </div>
              </div>
            </div>

            {/* Spaced-Repetition Feedback Ratings (Shown when card is flipped) */}
            <div className={`transition-all duration-300 flex flex-col items-center gap-4 ${
              isFlipped ? 'opacity-100 translate-y-0' : 'opacity-20 pointer-events-none translate-y-4'
            }`}>
              <div className="flex items-center gap-2.5 text-slate-300 font-extrabold text-sm">
                <ThumbsUp className="h-4 w-4 text-primaryAccent" />
                <span>Rate your active recall quality:</span>
              </div>
              
              <div className="grid grid-cols-3 gap-4 w-full max-w-md">
                <button
                  onClick={() => handleRateCard('Hard')}
                  className="py-3 px-4 bg-red-500/15 border border-red-500/30 hover:border-red-500/50 hover:bg-red-500/20 text-red-400 rounded-xl font-bold text-xs md:text-sm shadow-md transition duration-200 flex flex-col items-center gap-1"
                >
                  <span>Hard</span>
                  <span className="text-[9px] text-slate-500 font-normal">Forgot/Struggled</span>
                </button>
                
                <button
                  onClick={() => handleRateCard('Medium')}
                  className="py-3 px-4 bg-amber-500/15 border border-amber-500/30 hover:border-amber-500/50 hover:bg-amber-500/20 text-amber-400 rounded-xl font-bold text-xs md:text-sm shadow-md transition duration-200 flex flex-col items-center gap-1"
                >
                  <span>Medium</span>
                  <span className="text-[9px] text-slate-500 font-normal">Correct with Effort</span>
                </button>
                
                <button
                  onClick={() => handleRateCard('Easy')}
                  className="py-3 px-4 bg-green-500/15 border border-green-500/30 hover:border-green-500/50 hover:bg-green-500/20 text-green-400 rounded-xl font-bold text-xs md:text-sm shadow-md transition duration-200 flex flex-col items-center gap-1"
                >
                  <span>Easy</span>
                  <span className="text-[9px] text-slate-500 font-normal">Instant Recall</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Empty Deck State */
          <div className="glass-card text-center py-20 border-dashed border-darkBorder flex flex-col items-center justify-center">
            <Brain className="h-16 w-16 text-slate-600 mb-4 animate-pulse" />
            <h3 className="text-xl font-bold text-slate-300">No Flashcards Due today</h3>
            <p className="text-slate-500 text-sm mt-2 max-w-sm">
              Your spaced recollection schedule is completely caught up! Try uploading a new textbook notes page in a subject module to trigger generations.
            </p>
            <div className="mt-6">
              <Link
                to="/"
                className="px-6 py-3 bg-primaryAccent hover:bg-primaryAccent/90 text-white font-bold rounded-xl text-sm transition"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default FlashcardStudy;

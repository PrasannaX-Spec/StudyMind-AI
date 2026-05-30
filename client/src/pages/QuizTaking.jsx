import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Check, X, HelpCircle, Sparkles, Brain, 
  BookOpen, ChevronRight, CheckCircle2, RotateCcw, AlertTriangle 
} from 'lucide-react';

const QuizTaking = () => {
  const { token } = useAuth();
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // questionId -> selectedOptionIndex
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [attemptResult, setAttemptResult] = useState(null);

  // Fetch Quiz
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        // We will query the quiz by ID. In Phase 1 we can define an endpoint for fetching a single quiz.
        // Let's make sure `/server/routes/quizRoutes.js` and `/server/controllers/quizController.js` support:
        // `GET /api/quiz/:quizId` protected! This is extremely helpful and important for loading the generated quiz!
        const res = await fetch(`http://localhost:5000/api/quiz/${quizId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setQuiz(data.quiz);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (token && quizId) {
      fetchQuiz();
    }
  }, [token, quizId]);

  const handleSelectOption = (questionId, index) => {
    if (attemptResult) return; // Disable after submission
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: index
    }));
  };

  const handleSubmitQuiz = async () => {
    // Make sure all questions are answered
    const unanswered = quiz.questions.filter(q => selectedAnswers[q._id] === undefined);
    if (unanswered.length > 0) {
      alert(`Please answer all questions before submitting. (${unanswered.length} unanswered remaining)`);
      return;
    }

    setSubmitting(true);

    try {
      const formattedResponses = quiz.questions.map(q => ({
        questionId: q._id.toString(),
        selectedOptionIndex: selectedAnswers[q._id]
      }));

      const res = await fetch('http://localhost:5000/api/quiz/attempt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          quizId: quiz._id,
          responses: formattedResponses
        })
      });

      const data = await res.json();
      if (data.success) {
        setAttemptResult(data.quizAttempt);
      } else {
        alert(data.message || 'Failed to submit quiz.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-darkBg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <HelpCircle className="h-14 w-14 text-primaryAccent animate-bounce" />
          <h2 className="text-xl font-bold text-slate-300">Formulating your quiz...</h2>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-darkBg flex items-center justify-center text-slate-400">
        Quiz not found or failed to load.
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const totalQuestions = quiz.questions.length;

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
              <span className="text-xs text-primaryAccent font-bold uppercase tracking-widest">Interactive Practice</span>
              <h1 className="text-xl font-extrabold text-white">Concept MCQ Quiz</h1>
            </div>
          </div>
          {!attemptResult && (
            <span className="px-4 py-1.5 bg-darkBg border border-darkBorder rounded-full text-xs font-extrabold text-slate-400">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-8">
        {attemptResult ? (
          /* 1. POST QUIZ ANALYSIS SCREEN (Score + Claude Diagnostics + Explanations) */
          <div className="space-y-8">
            {/* Score & Feedback Summary Card */}
            <div className="glass-card text-center py-8 relative overflow-hidden bg-gradient-to-br from-darkCard to-indigo-950/10">
              <div className="inline-flex p-3 bg-primaryAccent/10 border border-primaryAccent/20 text-primaryAccent rounded-2xl mb-4">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-black text-white">Quiz Evaluation Complete!</h2>
              <div className="mt-4">
                <span className="text-5xl font-black text-gradient block">{attemptResult.score} / {attemptResult.totalQuestions}</span>
                <span className="text-xs text-slate-400 mt-2 font-bold block">
                  Accuracy: {Math.round((attemptResult.score / attemptResult.totalQuestions) * 100)}%
                </span>
              </div>
            </div>

            {/* AI Misconception Diagnosis Card */}
            {attemptResult.misconceptions && attemptResult.misconceptions.length > 0 ? (
              <div className="p-6 bg-red-500/5 border border-red-500/20 rounded-2xl relative overflow-hidden space-y-4">
                <div className="flex items-center gap-2 text-red-400 font-extrabold text-lg">
                  <Sparkles className="h-5 w-5 animate-pulse" />
                  <h3>Claude AI Conceptual Misconception Diagnosis</h3>
                </div>
                <p className="text-slate-400 text-xs">
                  Our LLM analyzed your incorrect answers and detected the following conceptual gaps. Revisit notes or review the short explanations:
                </p>

                <div className="space-y-4 mt-2">
                  {attemptResult.misconceptions.map((mis, idx) => (
                    <div key={idx} className="p-4 bg-darkBg border border-darkBorder rounded-xl space-y-2 hover:border-red-500/20 transition">
                      <h4 className="text-red-400 font-bold text-sm flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                        <span>{mis.title}</span>
                      </h4>
                      <p className="text-slate-300 text-xs italic">"{mis.description}"</p>
                      <div className="text-xs text-primaryAccent font-bold flex items-center gap-1.5 pt-1">
                        <Check className="h-4 w-4 shrink-0" />
                        <span>Action: {mis.remedialAction}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-6 bg-green-500/5 border border-green-500/20 rounded-2xl flex items-center gap-4 text-green-400">
                <CheckCircle2 className="h-10 w-10 shrink-0" />
                <div>
                  <h4 className="font-bold">Fantastic Job! No Misconceptions Detected.</h4>
                  <p className="text-slate-400 text-xs mt-1">You demonstrated perfect concept boundary understanding in this topic!</p>
                </div>
              </div>
            )}

            {/* Graded Questions List with Explanations */}
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2 border-b border-darkBorder pb-3">
                <BookOpen className="h-5 w-5 text-indigo-400" />
                <span>Graded MCQ Review & Explanations</span>
              </h3>

              {quiz.questions.map((q, idx) => {
                const attemptResp = attemptResult.responses.find(r => r.questionId.toString() === q._id.toString());
                const isCorrect = attemptResp ? attemptResp.isCorrect : false;
                const userChoice = attemptResp ? attemptResp.selectedOptionIndex : -1;

                return (
                  <div key={idx} className={`glass-card p-6 border-l-4 space-y-4 ${
                    isCorrect ? 'border-l-green-500' : 'border-l-red-500'
                  }`}>
                    <div className="flex justify-between items-center gap-2 border-b border-darkBorder/40 pb-2">
                      <span className="text-xs font-bold text-slate-500">Question {idx + 1} ({q.concept})</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        isCorrect ? 'bg-green-500/10 text-green-400 border border-green-500/25' : 'bg-red-500/10 text-red-400 border border-red-500/25'
                      }`}>
                        {isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>

                    <h4 className="text-slate-200 font-bold text-base leading-relaxed">{q.questionText}</h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {q.options.map((opt, optIdx) => {
                        const isUserSelect = optIdx === userChoice;
                        const isCorrectOpt = optIdx === q.correctOptionIndex;

                        let optionStyle = 'bg-darkBg border-darkBorder text-slate-400';
                        if (isCorrectOpt) {
                          optionStyle = 'bg-green-500/10 border-green-500/50 text-green-200 font-medium';
                        } else if (isUserSelect) {
                          optionStyle = 'bg-red-500/10 border-red-500/50 text-red-200';
                        }

                        return (
                          <div 
                            key={optIdx} 
                            className={`flex items-center gap-3 p-3.5 border rounded-xl text-xs transition ${optionStyle}`}
                          >
                            <span className="w-5 h-5 flex items-center justify-center rounded-full bg-darkBg border border-darkBorder text-[10px] font-bold shrink-0">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="flex-1">{opt}</span>
                            {isCorrectOpt && <Check className="h-4 w-4 text-green-400 shrink-0" />}
                            {isUserSelect && !isCorrectOpt && <X className="h-4 w-4 text-red-400 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>

                    {/* AI Explanation Box */}
                    <div className="p-4 bg-darkBg border border-darkBorder rounded-xl text-xs leading-relaxed space-y-1.5">
                      <p className="text-slate-400 font-extrabold flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primaryAccent" />
                        <span>AI Concept Explanation:</span>
                      </p>
                      <p className="text-slate-300 font-medium">{q.explanation}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 flex justify-center gap-4">
              <button
                onClick={() => {
                  setAttemptResult(null);
                  setSelectedAnswers({});
                  setCurrentQuestionIndex(0);
                }}
                className="flex items-center gap-2 px-6 py-3 bg-darkBg border border-darkBorder hover:border-slate-700 rounded-xl text-slate-300 font-semibold text-sm transition"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Re-attempt Quiz</span>
              </button>
              <Link
                to="/"
                className="px-6 py-3 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-bold rounded-xl text-sm transition shadow-md"
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          /* 2. ACTIVE QUIZ TAKING INTERFACE (Step-by-step Question Slider) */
          <div className="space-y-6">
            <div className="glass-card p-8 space-y-6 bg-darkCard/95 border-primaryAccent/20">
              {/* Question progress bar */}
              <div className="w-full bg-darkBg h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primaryAccent to-purple-500 rounded-full transition-all duration-300"
                  style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
                ></div>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-500 font-bold border-b border-darkBorder/40 pb-3">
                <span className="px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/25 rounded-md text-indigo-400 font-bold">
                  Topic: {currentQuestion.concept}
                </span>
                <span>Question {currentQuestionIndex + 1} of {totalQuestions}</span>
              </div>

              <h3 className="text-lg md:text-xl font-bold text-white leading-relaxed pt-2">
                {currentQuestion.questionText}
              </h3>

              {/* Options Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = selectedAnswers[currentQuestion._id] === optIdx;

                  return (
                    <button
                      key={optIdx}
                      onClick={() => handleSelectOption(currentQuestion._id, optIdx)}
                      className={`flex items-center gap-4 p-4 border rounded-xl text-left text-xs md:text-sm font-semibold transition-all ${
                        isSelected 
                          ? 'bg-primaryAccent/15 border-primaryAccent text-white shadow-md shadow-primaryAccent/5' 
                          : 'bg-darkBg hover:bg-darkBg/60 border-darkBorder hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shrink-0 transition-all ${
                        isSelected ? 'bg-primaryAccent text-white' : 'bg-darkBg border border-darkBorder text-slate-500'
                      }`}>
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="flex-1 leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slider Navigation Controls */}
            <div className="flex justify-between mt-6">
              <button
                disabled={currentQuestionIndex === 0}
                onClick={() => setCurrentQuestionIndex(c => c - 1)}
                className="px-6 py-2.5 bg-darkCard border border-darkBorder hover:border-slate-700 disabled:opacity-30 rounded-xl text-slate-300 font-semibold text-xs transition"
              >
                Previous Question
              </button>

              {currentQuestionIndex < totalQuestions - 1 ? (
                <button
                  onClick={() => setCurrentQuestionIndex(c => c + 1)}
                  className="px-6 py-2.5 bg-primaryAccent hover:bg-primaryAccent/90 rounded-xl text-white font-bold text-xs shadow-md transition"
                >
                  Next Question
                </button>
              ) : (
                <button
                  onClick={handleSubmitQuiz}
                  disabled={submitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-black text-xs shadow-lg transition duration-200 disabled:opacity-50"
                >
                  {submitting ? 'Analyzing & Evaluating...' : 'Submit Quiz & Diagnose Gaps'}
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default QuizTaking;

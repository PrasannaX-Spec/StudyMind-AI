const QuizAttempt = require('../models/QuizAttempt');
const Flashcard = require('../models/Flashcard');
const Subject = require('../models/Subject');

// @desc    Get dashboard metrics, accuracy stats, weak concepts, and revision summaries
// @route   GET /api/dashboard
// @access  Private
exports.getDashboardData = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch all quiz attempts for user
    const attempts = await QuizAttempt.find({ user: userId })
      .sort({ timestamp: -1 })
      .populate('subject', 'name');

    // 2. Fetch all subjects for user
    const subjects = await Subject.find({ user: userId });

    // 3. Compute accuracy and per-concept stats
    let totalQuestionsAnswered = 0;
    let totalCorrectAnswers = 0;
    const conceptAggregates = {}; // conceptName -> { correct, total }

    attempts.forEach(attempt => {
      totalQuestionsAnswered += attempt.totalQuestions;
      totalCorrectAnswers += attempt.score;

      // Aggregate responses by concept
      attempt.responses.forEach(resp => {
        const concept = resp.concept || 'General';
        if (!conceptAggregates[concept]) {
          conceptAggregates[concept] = { correct: 0, total: 0 };
        }
        conceptAggregates[concept].total += 1;
        if (resp.isCorrect) {
          conceptAggregates[concept].correct += 1;
        }
      });
    });

    const overallAccuracy = totalQuestionsAnswered > 0 
      ? Math.round((totalCorrectAnswers / totalQuestionsAnswered) * 100) 
      : 0;

    // Calculate final accuracy percentages per concept
    const conceptStats = [];
    const weakConcepts = [];

    Object.keys(conceptAggregates).forEach(concept => {
      const { correct, total } = conceptAggregates[concept];
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
      
      conceptStats.push({ concept, correct, total, accuracy });

      // Flag as weak concept if accuracy is below 50% and student has attempted it at least twice
      if (accuracy < 50 && total >= 2) {
        weakConcepts.push({ concept, accuracy, total });
      }
    });

    // 4. Retrieve latest identified misconceptions
    const recentMisconceptions = [];
    attempts.forEach(attempt => {
      if (attempt.misconceptions && attempt.misconceptions.length > 0 && recentMisconceptions.length < 5) {
        attempt.misconceptions.forEach(m => {
          if (recentMisconceptions.length < 5) {
            recentMisconceptions.push({
              title: m.title,
              description: m.description,
              remedialAction: m.remedialAction,
              subjectName: attempt.subject ? attempt.subject.name : 'Unknown',
              timestamp: attempt.timestamp
            });
          }
        });
      }
    });

    // 5. Count flashcards due for revision today
    const now = new Date();
    
    // Flashcard is due if lastReviewed is null OR lastReviewed + interval (days) <= now
    const allUserCards = await Flashcard.find({ user: userId });
    
    const dueCards = allUserCards.filter(card => {
      if (!card.lastReviewed) {
        return true; // Never reviewed cards are due immediately
      }
      const dueTime = new Date(card.lastReviewed);
      dueTime.setDate(dueTime.getDate() + (card.interval || 1));
      return dueTime <= now;
    });

    res.status(200).json({
      success: true,
      data: {
        overallStats: {
          totalQuizzesAttempted: attempts.length,
          totalQuestionsAnswered,
          totalCorrectAnswers,
          overallAccuracy,
          dueRevisionsCount: dueCards.length,
          totalSubjectsCount: subjects.length
        },
        conceptStats: conceptStats.sort((a, b) => b.total - a.total),
        weakConcepts: weakConcepts.sort((a, b) => a.accuracy - b.accuracy),
        recentMisconceptions,
        dueFlashcardsPreviewCount: dueCards.length
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get flashcards due today for a user (Spaced Repetition Queue)
// @route   GET /api/revision/due
// @access  Private
exports.getDueFlashcards = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subjectId } = req.query;

    const query = { user: userId };
    if (subjectId) {
      query.subject = subjectId;
    }

    const allCards = await Flashcard.find(query).populate('subject', 'name');
    const now = new Date();

    const dueCards = allCards.filter(card => {
      if (!card.lastReviewed) {
        return true;
      }
      const dueTime = new Date(card.lastReviewed);
      dueTime.setDate(dueTime.getDate() + (card.interval || 1));
      return dueTime <= now;
    });

    res.status(200).json({
      success: true,
      count: dueCards.length,
      dueFlashcards: dueCards
    });
  } catch (error) {
    console.error('Error fetching due flashcards:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

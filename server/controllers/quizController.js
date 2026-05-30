const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Flashcard = require('../models/Flashcard');
const { callAI, truncateText, extractJSON } = require('../services/aiService');

// Helper to clean JSON string (preserved as backup)
const cleanJsonString = (str) => {
  let cleaned = str.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim();
  }
  return cleaned;
};

// @desc    Submit a quiz attempt, grade answers, and run AI misconception diagnosis
// @route   POST /api/quiz/attempt
// @access  Private
exports.submitAttempt = async (req, res) => {
  try {
    const { quizId, responses } = req.body; // responses: [{ questionId, selectedOptionIndex }]

    if (!quizId || !responses || !Array.isArray(responses)) {
      return res.status(400).json({ success: false, message: 'Please provide a quiz ID and responses array' });
    }

    // 1. Fetch Quiz
    const quiz = await Quiz.findOne({ _id: quizId, user: req.user.id });
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    // 2. Grade responses and compute concept-level statistics
    let score = 0;
    const gradedResponses = [];
    const conceptStats = new Map(); // conceptName -> { correct, total }
    const wrongQuestionsForAI = [];

    quiz.questions.forEach((q) => {
      // Find user response for this question
      const userResp = responses.find(r => r.questionId === q._id.toString());
      const selectedIndex = userResp ? userResp.selectedOptionIndex : -1;
      const isCorrect = selectedIndex === q.correctOptionIndex;

      if (isCorrect) {
        score++;
      } else if (selectedIndex !== -1) {
        // Collect incorrect answers for AI diagnosis
        wrongQuestionsForAI.push({
          questionText: q.questionText,
          selectedAnswer: q.options[selectedIndex],
          correctAnswer: q.options[q.correctOptionIndex],
          explanation: q.explanation,
          concept: q.concept
        });
      }

      // Update concept stats
      const concept = q.concept || 'General';
      if (!conceptStats.has(concept)) {
        conceptStats.set(concept, { correct: 0, total: 0 });
      }
      const currentStats = conceptStats.get(concept);
      currentStats.total += 1;
      if (isCorrect) {
        currentStats.correct += 1;
      }

      gradedResponses.push({
        questionId: q._id,
        selectedOptionIndex: selectedIndex,
        isCorrect,
        concept,
        difficulty: q.difficulty
      });
    });

    // 3. AI Misconception Diagnosis (Only if there are incorrect answers)
    let misconceptions = [];
    if (wrongQuestionsForAI.length > 0) {
      try {
        console.log(`Diagnosing ${wrongQuestionsForAI.length} wrong answers using Groq (Allam 2 7B)...`);

        const wrongQuestionsText = truncateText(JSON.stringify(wrongQuestionsForAI, null, 2), 2000);

        const prompt = `You are an expert educational psychologist and tutor. Below is a record of a student's quiz attempt, showing only the questions they answered incorrectly.

Incorrect Questions Attempted:
${wrongQuestionsText}

Please diagnose the student's misconceptions based on these incorrect answers. Look for underlying confusions or conceptual gaps (e.g. confusing hashing with encryption, confusing TCP flow control with congestion control, applying wrong definitions, or formula errors).

Format the output strictly as a valid JSON array of objects representing the misconceptions. Each object must have exactly:
1. "title": A short title of the misconception (e.g., "Confusing Hashing with Encryption").
2. "description": A natural language explanation clarifying the exact misconception and why their thinking is incorrect, using friendly, clear, and encouraging language.
3. "remedialAction": A concrete suggestion of what to review or practice in their notes (e.g., "Revisit the 'Key Differences' section in your Notes to see the comparison table between Hashing and Encryption.").

Respond ONLY with the JSON array. Do not include any conversational filler, markdown code block wrappers (like \`\`\`json), or additional text.`;

        const responseContent = await callAI(prompt);
        misconceptions = extractJSON(responseContent);
      } catch (aiErr) {
        console.error('Failed to generate misconception diagnosis:', aiErr);
      }
    }

    // 4. Save Quiz Attempt
    const parsedMisconceptions = Array.isArray(misconceptions) ? misconceptions : [];
    const quizAttempt = await QuizAttempt.create({
      user: req.user.id,
      quiz: quizId,
      subject: quiz.subject,
      score,
      totalQuestions: quiz.questions.length,
      responses: gradedResponses,
      conceptStats: Object.fromEntries(conceptStats),
      misconceptions: parsedMisconceptions.map(m => ({
        concept: m.concept || 'General',
        explanation: m.explanation || '',
        remedialAction: m.remedialAction || m.action || m.recommendation || ''
      }))
    });

    res.status(201).json({
      success: true,
      message: 'Quiz attempt logged and graded successfully!',
      quizAttempt
    });
  } catch (error) {
    console.error('Error logging quiz attempt:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Rate a flashcard & calculate next spacing interval using SM-2 algorithm
// @route   PUT /api/quiz/rate-flashcard
// @access  Private
exports.rateFlashcard = async (req, res) => {
  try {
    const { flashcardId, rating } = req.body; // rating: 'Easy', 'Medium', 'Hard'

    if (!flashcardId || !rating || !['Easy', 'Medium', 'Hard'].includes(rating)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid flashcardId and rating (Easy, Medium, Hard)' });
    }

    const card = await Flashcard.findOne({ _id: flashcardId, user: req.user.id });
    if (!card) {
      return res.status(404).json({ success: false, message: 'Flashcard not found' });
    }

    let reps = card.repetitions || 0;
    let easiness = card.easiness || 2.5;
    let interval = card.interval || 1;

    if (rating === 'Hard') {
      reps = 0;
      interval = 1;
      easiness = Math.max(1.3, easiness - 0.2);
    } else if (rating === 'Medium') {
      reps = reps + 1;
      if (reps === 1) {
        interval = 1;
      } else if (reps === 2) {
        interval = 3;
      } else {
        interval = Math.round(interval * 1.5);
      }
    } else if (rating === 'Easy') {
      reps = reps + 1;
      if (reps === 1) {
        interval = 1;
      } else if (reps === 2) {
        interval = 6;
      } else {
        interval = Math.round(interval * easiness);
      }
      easiness = Math.min(3.0, easiness + 0.1);
    }

    card.repetitions = reps;
    card.easiness = easiness;
    card.interval = interval;
    card.lastReviewed = new Date();

    const success = rating !== 'Hard' ? 100 : 0;
    card.successRate = card.successRate === 0 ? success : Math.round((card.successRate * 2 + success) / 3);

    await card.save();

    res.status(200).json({
      success: true,
      message: 'Flashcard revision rating logged successfully!',
      flashcard: card
    });
  } catch (error) {
    console.error('Error rating flashcard:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get a single quiz by ID
// @route   GET /api/quiz/:quizId
// @access  Private
exports.getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.quizId, user: req.user.id });
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }
    res.status(200).json({
      success: true,
      quiz
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

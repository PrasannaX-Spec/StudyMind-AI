const { callAI, truncateText, extractJSON } = require('../services/aiService');
const Note = require('../models/Note');
const User = require('../models/User');
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const Subject = require('../models/Subject');

// Helper to clean markdown JSON wrappers (preserved as backup, though extractJSON handles it)
const cleanJsonString = (str) => {
  let cleaned = str.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim();
  }
  return cleaned;
};

// @desc    Generate structured bullet-point notes and concept list from raw text using Groq
// @route   POST /api/generate/notes
// @access  Private
exports.generateNotes = async (req, res) => {
  try {
    const { noteId } = req.body;

    if (!noteId) {
      return res.status(400).json({ success: false, message: 'Please provide a note ID' });
    }

    const note = await Note.findOne({ _id: noteId, user: req.user.id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (!note.rawText || note.rawText.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'The note has no raw text to summarize.' });
    }

    console.log(`Sending text of length ${note.rawText.length} to Allam 2 7B via Groq for note generation...`);

    const safeText = truncateText(note.rawText);

    const prompt = `You are an expert tutor. Please convert the following raw study material into structured, bullet-point summarized notes and extract the main concept/topic tags.

Format the output strictly as a valid JSON object with exactly two keys:
1. "summary": A clean, rich, highly structured, bullet-point summary of the notes using standard markdown. Keep it extremely comprehensive, structured, and educational. Add subheadings and maintain formatting. Ensure it corrects any typical confusions in the text.
2. "concepts": A flat JSON array of strings representing the unique sub-concepts, theories, or topics covered in these notes (e.g., ["Hashing", "Collision Resolution", "Open Addressing"] or ["OSI Layer 3", "Routing Algorithms", "IP Addressing"]). Limit this to 3-8 key concepts.

Respond ONLY with the JSON object. Do not include any conversational filler, markdown code block wrappers (like \`\`\`json), or additional text.

Raw text to summarize:
${safeText}`;

    const responseContent = await callAI(prompt);
    
    let result;
    try {
      result = extractJSON(responseContent);
    } catch (parseErr) {
      console.error('Failed to parse Groq JSON response. Raw output:', responseContent);
      return res.status(500).json({
        success: false,
        message: 'Failed to parse AI response. The generated content was not in valid JSON format.',
        rawResponse: responseContent
      });
    }

    if (!result.summary || !result.concepts) {
      return res.status(500).json({
        success: false,
        message: 'Invalid response format from AI. Missing summary or concepts fields.'
      });
    }

    note.summary = result.summary;
    note.concepts = result.concepts;
    await note.save();

    res.status(200).json({
      success: true,
      message: 'AI notes summary and concept extraction completed successfully!',
      note
    });
  } catch (error) {
    console.error('Error generating notes:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate Q&A flashcards for a specific concept using Groq
// @route   POST /api/generate/flashcards
// @access  Private
exports.generateFlashcards = async (req, res) => {
  try {
    const { noteId, concept, count } = req.body;
    const cardCount = count || 8;

    if (!noteId || !concept) {
      return res.status(400).json({ success: false, message: 'Please provide a note ID and a concept tag' });
    }

    const note = await Note.findOne({ _id: noteId, user: req.user.id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const user = await User.findById(req.user.id);
    const userDifficulty = user.preferences.difficultyLevel || 'Beginner';

    console.log(`Generating ${cardCount} flashcards for concept "${concept}" via Groq...`);

    const safeText = truncateText(note.rawText);

    const prompt = `You are an expert tutor. Please generate exactly ${cardCount} concise, highly educational study flashcards (Q&A style) from the following study material, focusing specifically on the concept: "${concept}".
Target a difficulty level of: "${userDifficulty}".

Format the output strictly as a valid JSON array of objects, where each object has exactly:
1. "question": The question or challenge statement.
2. "answer": The clear, concise, and complete answer or explanation.
3. "difficulty": The difficulty of the card, which should be "${userDifficulty}".

Respond ONLY with the JSON array. Do not include any conversational filler, markdown code block wrappers (like \`\`\`json), or additional text.

Study material:
${safeText}`;

    const responseContent = await callAI(prompt);
    
    let cards;
    try {
      cards = extractJSON(responseContent);
    } catch (parseErr) {
      console.error('Failed to parse flashcards JSON. Raw output:', responseContent);
      return res.status(500).json({
        success: false,
        message: 'Failed to parse AI response as valid JSON.',
        rawResponse: responseContent
      });
    }

    if (!Array.isArray(cards)) {
      return res.status(500).json({ success: false, message: 'AI returned invalid format. Expected an array.' });
    }

    const savedCards = [];
    for (const card of cards) {
      const savedCard = await Flashcard.create({
        subject: note.subject,
        user: req.user.id,
        concept,
        question: card.question,
        answer: card.answer,
        difficulty: card.difficulty || userDifficulty
      });
      savedCards.push(savedCard);
    }

    res.status(201).json({
      success: true,
      message: `Generated and saved ${savedCards.length} flashcards successfully!`,
      flashcards: savedCards
    });
  } catch (error) {
    console.error('Error generating flashcards:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate MCQ Quiz with custom difficulty and question style using Groq
// @route   POST /api/generate/quiz
// @access  Private
exports.generateQuiz = async (req, res) => {
  try {
    console.log('Quiz generation started...');
    const { noteId, difficulty, style } = req.body;
    const qCount = 5;

    if (!noteId) {
      return res.status(400).json({ success: false, message: 'Please provide a note ID' });
    }

    const note = await Note.findOne({ _id: noteId, user: req.user.id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const user = await User.findById(req.user.id);
    const finalDifficulty = difficulty || user.preferences.difficultyLevel || 'Beginner';

    console.log(`Generating a quiz with ${qCount} questions via Groq with simplified and strict prompt...`);

    // New simplified, strict prompt for Allam 2 7B model
    const prompt = `Generate exactly ${qCount} MCQ questions as a JSON array.

Rules:
- Return ONLY the JSON array, nothing else
- Each item must have: "questionText", "options" (4 strings), "correctIndex" (0-3), "explanation", "concept", "difficulty"

Notes: """${truncateText(note.summary || note.rawText, 1500)}"""

JSON array:`;

    const responseContent = await callAI(prompt);

    let rawQuestions;
    try {
      rawQuestions = extractJSON(responseContent);
    } catch (err) {
      console.log('RAW AI RESPONSE:', responseContent);
      throw new Error('MCQ parsing failed: ' + err.message);
    }

    if (!Array.isArray(rawQuestions)) {
      return res.status(500).json({ success: false, message: 'AI returned invalid format. Expected an array of questions.' });
    }

    // MCQ Sanitization Step
    const questions = rawQuestions.map(q => ({
      questionText: q.questionText || q.question || '',
      options: (() => {
        const opts = q.options || [];
        const cleaned = opts.slice(0, 4);
        while (cleaned.length < 4) cleaned.push('N/A');
        return cleaned;
      })(),
      correctOptionIndex: Math.min(Math.max(Number(q.correctIndex ?? q.correctOptionIndex ?? 0), 0), 3),
      explanation: q.explanation || '',
      concept: q.concept || 'General',
      difficulty: (['easy','medium','hard'].includes(String(q.difficulty ?? '').toLowerCase()))
        ? String(q.difficulty).toLowerCase()
        : 'medium'
    }));

    const quiz = await Quiz.create({
      subject: note.subject,
      user: req.user.id,
      questions,
      difficulty: finalDifficulty,
      concepts: [...new Set(questions.map(q => q.concept || 'General'))]
    });

    console.log('Quiz generation complete');

    res.status(201).json({
      success: true,
      message: `Successfully generated and saved ${questions.length}-question MCQ quiz!`,
      quiz
    });
  } catch (error) {
    console.error('QUIZ GENERATION ERROR:', error.message);
    res.status(500).json({ success: false, error: error.message, message: error.message });
  }
};

// @desc    Update a note summary manually
// @route   PUT /api/generate/notes/:noteId
// @access  Private
exports.updateNote = async (req, res) => {
  try {
    const { summary } = req.body;
    const note = await Note.findOne({ _id: req.params.noteId, user: req.user.id });
    
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    if (summary) note.summary = summary;
    await note.save();

    res.status(200).json({
      success: true,
      message: 'Note summary updated successfully!',
      note
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

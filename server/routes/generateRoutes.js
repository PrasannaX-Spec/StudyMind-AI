const express = require('express');
const {
  generateNotes,
  generateFlashcards,
  generateQuiz,
  updateNote
} = require('../controllers/generateController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/notes', protect, generateNotes);
router.post('/flashcards', protect, generateFlashcards);
router.post('/quiz', protect, generateQuiz);
router.put('/notes/:noteId', protect, updateNote);

module.exports = router;

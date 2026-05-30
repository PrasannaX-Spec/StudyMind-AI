const express = require('express');
const { submitAttempt, rateFlashcard, getQuiz } = require('../controllers/quizController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/attempt', protect, submitAttempt);
router.put('/rate', protect, rateFlashcard);
router.get('/:quizId', protect, getQuiz);

module.exports = router;

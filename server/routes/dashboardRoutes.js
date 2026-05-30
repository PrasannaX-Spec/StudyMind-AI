const express = require('express');
const { getDashboardData, getDueFlashcards } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/data', protect, getDashboardData);
router.get('/due', protect, getDueFlashcards);

// Support parameterized routes specified in Section 6.3 of the PRD
router.get('/:userId', protect, getDashboardData);
router.get('/due/:userId', protect, getDueFlashcards);

module.exports = router;

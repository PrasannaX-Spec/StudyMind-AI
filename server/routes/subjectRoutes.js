const express = require('express');
const { createSubject, getSubjects, getSubjectNotes } = require('../controllers/subjectController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, createSubject);
router.get('/', protect, getSubjects);
router.get('/:subjectId/notes', protect, getSubjectNotes);

module.exports = router;

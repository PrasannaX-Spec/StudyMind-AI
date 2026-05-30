const Subject = require('../models/Subject');

// @desc    Create a new subject
// @route   POST /api/subjects
// @access  Private
exports.createSubject = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Please add a subject name' });
    }

    const subject = await Subject.create({
      name,
      description: description || '',
      user: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Subject created successfully!',
      subject
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all subjects for current user
// @route   GET /api/subjects
// @access  Private
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: subjects.length,
      subjects
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all notes for a subject
// @route   GET /api/subjects/:subjectId/notes
// @access  Private
exports.getSubjectNotes = async (req, res) => {
  try {
    const Note = require('../models/Note');
    const notes = await Note.find({
      subject: req.params.subjectId,
      user: req.user.id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      notes
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

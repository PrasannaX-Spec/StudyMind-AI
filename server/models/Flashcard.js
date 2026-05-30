const mongoose = require('mongoose');

const FlashcardSchema = new mongoose.Schema({
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  concept: {
    type: String,
    required: [true, 'Please add a concept/topic tag']
  },
  question: {
    type: String,
    required: [true, 'Please add a question']
  },
  answer: {
    type: String,
    required: [true, 'Please add an answer']
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'Easy', 'Medium', 'Hard'],
    default: 'medium'
  },
  lastReviewed: {
    type: Date,
    default: null
  },
  successRate: {
    type: Number,
    default: 0
  },
  interval: {
    type: Number,
    default: 1 // in days (SM-2 spacing)
  },
  repetitions: {
    type: Number,
    default: 0 // number of consecutive correct reviews
  },
  easiness: {
    type: Number,
    default: 2.5 // EF (Easiness Factor) for SM-2
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Flashcard', FlashcardSchema);

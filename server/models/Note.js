const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  subject: {
    type: String
  },
  content: {
    type: String,
    required: true
  },
  summary: {
    type: String,
    default: ''
  },
  quiz: {
    type: [
      {
        question: {
          type: String,
          required: true,
        },
        options: {
          type: [{
            type: String,
            required: true,
          }],
          required: true,
        },
        correctAnswer: {
          type: String,
          required: true,
        },
      },
    ],
    default: [],
  }
}, { timestamps: true });

module.exports = mongoose.model('Note', NoteSchema);
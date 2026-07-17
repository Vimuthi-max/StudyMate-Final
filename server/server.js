const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Groq = require('groq-sdk');
require('dotenv').config();

const Note = require('./models/Note');

const app = express();
const ai = new Groq({ apiKey: process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY });

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
}));
app.use(express.json({ limit: '1mb' }));

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/studymate')
  .then(() => console.log('MongoDB connected'))
  .catch((error) => console.error('MongoDB connection error:', error));

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

// 1. FETCH ALL NOTES
app.get('/api/notes', asyncHandler(async (req, res) => {
  const notes = await Note.find().sort({ createdAt: -1 });
  res.json(notes);
}));

// 2. CREATE A NOTE
app.post('/api/notes', asyncHandler(async (req, res) => {
  const { title, subject, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required.' });
  }

  const note = await Note.create({
    title: title.trim(),
    subject: subject ? subject.trim() : '',
    content: content.trim(),
  });

  res.status(201).json(note);
}));

// 3. DELETE A NOTE
app.delete('/api/notes/:id', asyncHandler(async (req, res) => {
  const deletedNote = await Note.findByIdAndDelete(req.params.id);

  if (!deletedNote) {
    return res.status(404).json({ error: 'Note not found.' });
  }

  res.json({ message: 'Note deleted successfully.' });
}));

// 4. AI SUMMARIZE (Groq-powered structured response)
app.post('/api/notes/:id/summarize', asyncHandler(async (req, res) => {
  if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Groq API key is not configured.' });
  }

  const note = await Note.findById(req.params.id);

  if (!note) {
    return res.status(404).json({ error: 'Note not found.' });
  }

  const prompt = [
    'You are generating revision material for a study notes app.',
    'Return ONLY valid JSON with this exact shape:',
    '{"summary":"- point 1\\n- point 2\\n- point 3","quiz":[{"question":"Question 1?","options":["A","B","C","D"],"correctAnswer":"Correct Option Text"}]}',
    'Rules:',
    '- summary must be a string containing exactly 3 bullet points separated by new lines.',
    '- quiz must contain exactly 3 multiple-choice questions related to the note.',
    '- Each quiz item must have exactly 4 options.',
    '- correctAnswer must exactly match one of the option strings.',
    '- Do not include markdown, code fences, or any extra keys.',
    '- Do not include explanations outside the JSON.',
    '',
    `Title: ${note.title}`,
    `Subject: ${note.subject || 'N/A'}`,
    `Content: ${note.content}`,
  ].join('\n');

  const response = await ai.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    temperature: 0.2,
    max_tokens: 700,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'You generate strict JSON for a study notes app. Output only JSON and nothing else.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const rawText = response?.choices?.[0]?.message?.content?.trim() || '';

  if (!rawText) {
    throw new Error('Groq returned an empty response.');
  }

  const parseStructuredOutput = (text) => {
    const cleanedText = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleanedText);

    const summaryLines = String(parsed.summary || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => (line.startsWith('-') ? line : `- ${line.replace(/^[-*]\s*/, '')}`));

    if (summaryLines.length !== 3) {
      throw new Error('Groq response did not include exactly 3 summary bullet points.');
    }

    const quizItems = Array.isArray(parsed.quiz) ? parsed.quiz : [];

    if (quizItems.length !== 3) {
      throw new Error('Groq response did not include exactly 3 quiz questions.');
    }

    const quiz = quizItems.map((item) => {
      const question = typeof item?.question === 'string' ? item.question.trim() : '';
      const options = Array.isArray(item?.options)
        ? item.options.map((option) => String(option).trim()).filter(Boolean)
        : [];
      const correctAnswer = typeof item?.correctAnswer === 'string' ? item.correctAnswer.trim() : '';

      if (!question) {
        throw new Error('Each quiz item must include a question.');
      }

      if (options.length !== 4) {
        throw new Error('Each quiz item must include exactly 4 options.');
      }

      if (!correctAnswer || !options.includes(correctAnswer)) {
        throw new Error('Each quiz item must have a correctAnswer that matches one of the options exactly.');
      }

      return { question, options, correctAnswer };
    });

    return { summary: summaryLines.join('\n'), quiz };
  };

  const extractStructuredPayload = (text) => {
    try {
      return parseStructuredOutput(text);
    } catch (error) {
      const fallbackMatch = text.match(/\{[\s\S]*\}/);
      if (fallbackMatch) {
        return parseStructuredOutput(fallbackMatch[0]);
      }
      throw error;
    }
  };

  const { summary, quiz } = extractStructuredPayload(rawText);

  note.summary = summary;
  note.quiz = quiz;
  await note.save();

  res.json({ summary, quiz });
}));

// HEALTH CHECK
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 404 ROUTE
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: err.message || 'Internal server error.',
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  },
});

const emptyForm = {
  title: '',
  subject: '',
  content: '',
};

function getErrorMessage(error, fallback) {
  return error?.response?.data?.error || error?.response?.data?.message || error?.message || fallback;
}

function createEmptyQuizState() {
  return { answers: [] };
}

function App() {
  const [notes, setNotes] = useState([]);
  const [formData, setFormData] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState({ type: '', message: '' });
  const [summarizingNoteId, setSummarizingNoteId] = useState(null);
  const [quizStates, setQuizStates] = useState({});
  const noteCount = notes.length;

  useEffect(() => {
    const loadNotes = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/api/notes');
        setNotes(response.data);
      } catch (error) {
        setNotice({
          type: 'error',
          message: getErrorMessage(error, 'Unable to load notes right now.'),
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadNotes();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setNotice({ type: '', message: '' });

      const payload = {
        title: formData.title.trim(),
        subject: formData.subject.trim(),
        content: formData.content.trim(),
      };

      const response = await api.post('/api/notes', payload);
      setNotes((current) => [response.data, ...current]);
      setFormData(emptyForm);
      setNotice({ type: 'success', message: 'Note created successfully.' });
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not save this note.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (noteId) => {
    try {
      setNotice({ type: '', message: '' });
      await api.delete(`/api/notes/${noteId}`);
      setNotes((current) => current.filter((note) => note._id !== noteId));
      setQuizStates((current) => {
        const next = { ...current };
        delete next[noteId];
        return next;
      });
      setNotice({ type: 'success', message: 'Note deleted.' });
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not delete this note.'),
      });
    }
  };

  const handleSummarize = async (noteId) => {
    try {
      setSummarizingNoteId(noteId);
      setNotice({ type: '', message: '' });

      const response = await api.post(`/api/notes/${noteId}/summarize`);
      const summary = response.data?.summary || '';
      const quiz = Array.isArray(response.data?.quiz) ? response.data.quiz : [];

      setNotes((current) =>
        current.map((note) =>
          note._id === noteId ? { ...note, summary, quiz } : note,
        ),
      );
      setQuizStates((current) => ({
        ...current,
        [noteId]: createEmptyQuizState(),
      }));

      setNotice({ type: 'success', message: 'AI summary generated.' });
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not summarize this note.'),
      });
    } finally {
      setSummarizingNoteId(null);
    }
  };

  const handleQuizAnswer = (noteId, questionIndex, selectedOption, correctAnswer) => {
    setQuizStates((current) => {
      const noteState = current[noteId] || createEmptyQuizState();

      if (noteState.answers[questionIndex]) {
        return current;
      }

      const answers = [...noteState.answers];
      answers[questionIndex] = {
        selectedOption,
        isCorrect: selectedOption === correctAnswer,
      };

      return {
        ...current,
        [noteId]: { answers },
      };
    });
  };

  const resetQuiz = (noteId) => {
    setQuizStates((current) => {
      const next = { ...current };
      delete next[noteId];
      return next;
    });
  };

  return (
    <div className="app-shell">
      <div className="background-blur background-blur-one" />
      <div className="background-blur background-blur-two" />

      <main className="app-layout">
        <section className="hero-card">
          <div className="hero-copy">
            <span className="eyebrow">Studymate</span>
            <h1>Build, organize, and summarize your study notes.</h1>
            <p>
              Capture ideas, keep subjects tidy, and generate concise AI summaries when you need a faster revision pass.
            </p>
          </div>

          <div className="hero-metrics" aria-label="Note statistics">
            <div className="metric-card">
              <span className="metric-label">Total Notes</span>
              <strong>{noteCount}</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">AI Ready</span>
              <strong>Groq Llama 3.3</strong>
            </div>
          </div>
        </section>

        <section className="content-grid">
          <article className="panel form-panel">
            <div className="panel-header">
              <div>
                <span className="panel-kicker">Add Note</span>
                <h2>Create a new study note</h2>
              </div>
            </div>

            <form className="note-form" onSubmit={handleSubmit}>
              <label>
                Title
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. React Hooks Overview"
                  required
                />
              </label>

              <label>
                Subject
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="e.g. Web Development"
                />
              </label>

              <label>
                Content
                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleChange}
                  placeholder="Write the core idea, examples, or reminders you want to keep."
                  rows="8"
                  required
                />
              </label>

              <button className="primary-button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Add Note'}
              </button>
            </form>

            {notice.message ? (
              <div className={`notice notice-${notice.type || 'info'}`} role="status">
                {notice.message}
              </div>
            ) : null}
          </article>

          <section className="panel notes-panel">
            <div className="panel-header notes-header">
              <div>
                <span className="panel-kicker">Your Library</span>
                <h2>Saved study notes</h2>
              </div>
            </div>

            {isLoading ? (
              <div className="empty-state">Loading your notes...</div>
            ) : notes.length === 0 ? (
              <div className="empty-state">
                <h3>No notes yet</h3>
                <p>Use the form to add your first study note and start organizing your revision.</p>
              </div>
            ) : (
              <div className="notes-grid">
                {notes.map((note) => {
                  const isSummarizing = summarizingNoteId === note._id;
                  const quiz = Array.isArray(note.quiz) ? note.quiz : [];
                  const quizState = quizStates[note._id] || createEmptyQuizState();
                  const answeredCount = quizState.answers.filter(Boolean).length;
                  const score = quizState.answers.filter((answer) => answer?.isCorrect).length;
                  const quizCompleted = quiz.length > 0 && answeredCount === quiz.length;

                  return (
                    <article key={note._id} className="note-card">
                      <div className="note-card-top">
                        <div>
                          <span className="note-subject">{note.subject || 'General'}</span>
                          <h3>{note.title}</h3>
                        </div>

                        <button
                          type="button"
                          className="ghost-button danger"
                          onClick={() => handleDelete(note._id)}
                          aria-label={`Delete note ${note.title}`}
                        >
                          Delete Note
                        </button>
                      </div>

                      <p className="note-content">{note.content}</p>

                      {note.summary ? (
                        <div className="summary-box">
                          <span className="summary-label">AI Summary</span>
                          <ul className="summary-list">
                            {String(note.summary)
                              .split('\n')
                              .filter(Boolean)
                              .map((item, index) => <li key={`${note._id}-summary-${index}`}>{item}</li>)}
                          </ul>
                        </div>
                      ) : null}

                      {quiz.length === 3 ? (
                        <div className="quiz-section">
                          <div className="quiz-section-header">
                            <span className="summary-label">Interactive Quiz</span>
                            <div className="quiz-progress">Answered {answeredCount}/{quiz.length}</div>
                          </div>

                          <div className="quiz-grid">
                            {quiz.map((quizItem, questionIndex) => {
                              const answer = quizState.answers[questionIndex];
                              const questionAnswered = Boolean(answer);

                              return (
                                <div className="quiz-question-card" key={`${note._id}-quiz-${questionIndex}`}>
                                  <div className="quiz-question-title">
                                    <span className="quiz-question-index">Question {questionIndex + 1}</span>
                                    <h4>{quizItem.question}</h4>
                                  </div>

                                  <div className="quiz-options">
                                    {quizItem.options.map((option) => {
                                      const isSelected = answer?.selectedOption === option;
                                      const isCorrectOption = option === quizItem.correctAnswer;
                                      const optionClassName = [
                                        'quiz-option',
                                        questionAnswered && isCorrectOption ? 'quiz-option-correct' : '',
                                        questionAnswered && isSelected && !answer?.isCorrect ? 'quiz-option-incorrect' : '',
                                        questionAnswered && isSelected && answer?.isCorrect ? 'quiz-option-correct' : '',
                                      ]
                                        .filter(Boolean)
                                        .join(' ');

                                      return (
                                        <button
                                          key={`${note._id}-quiz-${questionIndex}-${option}`}
                                          type="button"
                                          className={optionClassName}
                                          onClick={() => handleQuizAnswer(note._id, questionIndex, option, quizItem.correctAnswer)}
                                          disabled={questionAnswered}
                                        >
                                          {option}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {questionAnswered ? (
                                    <div className={`quiz-feedback ${answer.isCorrect ? 'quiz-feedback-success' : 'quiz-feedback-error'}`}>
                                      {answer.isCorrect
                                        ? 'Correct answer.'
                                        : `Incorrect. Correct answer: ${quizItem.correctAnswer}`}
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>

                          {quizCompleted ? (
                            <div className="quiz-completed">
                              <div>
                                <span className="quiz-completed-label">Quiz Completed!</span>
                                <h4>Score: {score}/{quiz.length}</h4>
                                <p>You finished all 3 questions. Reset and try again whenever you want.</p>
                              </div>

                              <button type="button" className="primary-button secondary quiz-restart-button" onClick={() => resetQuiz(note._id)}>
                                Restart Quiz
                              </button>
                            </div>
                          ) : (
                            <div className="quiz-summary-bar">
                              Current Score: {score}/{quiz.length}
                            </div>
                          )}
                        </div>
                      ) : null}

                      <div className="note-actions">
                        <button
                          type="button"
                          className="primary-button secondary"
                          onClick={() => handleSummarize(note._id)}
                          disabled={isSummarizing}
                        >
                          {isSummarizing ? '⏳ Summarizing...' : 'Summarize with AI'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  );
}

export default App;
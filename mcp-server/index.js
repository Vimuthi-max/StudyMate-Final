const axios = require('axios');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const z = require('zod/v4');

const API_BASE_URL = process.env.STUDYMATE_API_URL || 'http://localhost:5000';

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const server = new McpServer({
  name: 'studymate-mcp-server',
  version: '1.0.0',
});

function formatNote(note, index) {
  const subject = note.subject ? note.subject : 'General';
  const summary = note.summary ? note.summary : 'No summary yet';
  const quizCount = Array.isArray(note.quiz) ? note.quiz.length : 0;

  return [
    `${index + 1}. ${note.title}`,
    `   Subject: ${subject}`,
    `   Content: ${note.content}`,
    `   Summary: ${summary}`,
    `   Quiz Questions: ${quizCount}`,
    `   ID: ${note._id}`,
  ].join('\n');
}

function formatNotesList(notes) {
  if (!Array.isArray(notes) || notes.length === 0) {
    return 'No notes found in Studymate.';
  }

  return notes.map(formatNote).join('\n\n');
}

function getErrorMessage(error) {
  if (error.response) {
    return `Express API responded with ${error.response.status}: ${JSON.stringify(error.response.data)}`;
  }

  if (error.code === 'ECONNREFUSED') {
    return 'Could not connect to the Studymate Express API at http://localhost:5000. Make sure the backend server is running.';
  }

  if (error.code === 'ECONNABORTED') {
    return 'Request timed out while contacting the Studymate Express API.';
  }

  return error.message || 'An unknown MCP server error occurred.';
}

server.registerTool(
  'list_notes',
  {
    description: 'List all notes from the Studymate Express API',
    inputSchema: z.object({}),
  },
  async () => {
    try {
      const response = await http.get('/api/notes');
      const notes = response.data;
      return {
        content: [
          {
            type: 'text',
            text: formatNotesList(notes),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to list notes: ${getErrorMessage(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

server.registerTool(
  'create_note',
  {
    description: 'Create a new note in Studymate',
    inputSchema: z.object({
      title: z.string().min(1, 'Title is required'),
      subject: z.string().optional(),
      content: z.string().min(1, 'Content is required'),
    }),
  },
  async ({ title, subject, content }) => {
    try {
      const response = await http.post('/api/notes', {
        title,
        subject,
        content,
      });

      const note = response.data;

      return {
        content: [
          {
            type: 'text',
            text: [
              'Note created successfully.',
              `Title: ${note.title}`,
              `Subject: ${note.subject || 'General'}`,
              `ID: ${note._id}`,
            ].join('\n'),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Failed to create note: ${getErrorMessage(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('Studymate MCP server failed to start:', error);
  process.exit(1);
});

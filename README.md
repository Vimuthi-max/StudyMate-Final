# StudyMate — AI-Powered Study Notes App with MCP 🎓🚀

StudyMate is a modern MERN stack web application designed to help university students manage their study notes efficiently. The application integrates **Groq AI** to provide instant 3-point summaries and an interactive, gamified 3-question MCQ quiz for each note. Additionally, it implements a **Model Context Protocol (MCP)** server, allowing AI assistants (like Claude or MCP Inspector) to interact directly with the study notes database.

---

## 🛠️ Tech Stack
- **Frontend:** React, Tailwind CSS, Vite
- **Backend:** Node.js, Express.js, MongoDB Atlas (Mongoose)
- **AI Integration:** Groq SDK (`llama-3.3-70b-versatile` / `llama3-8b-8192`)
- **MCP Server:** `@modelcontextprotocol/sdk`, Express API integration

---

## ⚡ Features & Assignment Implementation

1. **Full CRUD Operations:** Create, view, and delete study notes with subject tags.
2. **AI Integration (Groq):** Generates a high-quality 3-bullet-point summary of the note on-demand.
3. **Bonus Feature (Interactive Quiz Mode):** Generates 3 MCQs based on the note. Users can play the quiz interactively in the UI, with instant correct/incorrect visual feedback (Green/Red highlights) and a final score tracker.
4. **MCP Server Integration:** Operates over `stdio` transport to expose `list_notes` and `create_note` tools to external LLM environments.

---

## 🚀 Setup & Installation Instructions

To run this project locally, follow these steps:

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas account (or local MongoDB)

### 2. Clone and Setup Environment Variables
Create a `.env` file in the `server` directory and add the following keys:
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
GROQ_API_KEY=your_groq_api_key_here
```

### 3. Running the Server (Backend)
Bash

```
cd server
npm install
npm start
```

*Runs on `http://localhost:5000`*

### 4. Running the Client (Frontend)
Bash

```
cd client
npm install
npm run dev
```

*Runs on `http://localhost:5173`*

### 5. Running the MCP Server
Bash

```
cd mcp-server
npm install
npm start
```

To inspect and test the MCP tools using the official **MCP Inspector**:

Bash

```
npx @modelcontextprotocol/inspector node index.js
```

## 📸 Screenshots & Proof of Work

### 1. App Interface & Creating a Note
*(Displays the main dashboard and the "Add Note" form)*
![App Interface](./screenshots/app_ui.png)

### 2. AI Summary Generation
*(Displays a saved note with its generated 3-bullet AI summary)*
![AI Summary](./screenshots/ai_summary.png)

### 3. Interactive Quiz (Bonus Feature)
*(Displays the interactive quiz UI with feedback)*
![Interactive Quiz](./screenshots/quiz_feature.png)

### 4. MCP Tools Working via Inspector
*(Displays successful tool execution via MCP Inspector)*
![MCP Inspector](./screenshots/mcp_inspector.png)

## 🧑‍💻 Author

- **H.M. Hiran Vimukthi Bandara**
- Computer Science Undergraduate

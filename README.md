# AI Assessment Creator

**VedaAI — Full Stack Engineering Assignment**

AI Assessment Creator is a full-stack AI-powered platform that helps teachers create assignments and generate structured question papers using AI.

The system allows a teacher to enter assignment details, choose question types, configure marks and difficulty, generate an AI-based question paper, and view the final output in a clean exam-paper format.

## Features

### Teacher Portal

- **Assignment Creation:** Teachers can create assignments with title, due date, question types, marks, and instructions.
- **AI Question Generation:** Generates structured question papers using AI instead of showing raw AI text.
- **Question Sections:** Supports section-wise question papers like Section A, Section B, etc.
- **Difficulty Tags:** Questions are marked as Easy, Moderate, or Hard.
- **Marks Display:** Each question includes its assigned marks.
- **Real-Time Updates:** Shows generation progress using WebSocket.
- **Regenerate Option:** Teachers can regenerate the question paper.
- **Assignment History:** View previously created assignments.
- **Delete Assignment:** Remove assignments when not needed.

### Output Page

- **Student Info Section:** Includes Name, Roll Number, and Section fields.
- **Exam Paper Layout:** Displays questions in a clean and readable format.
- **Section-Based Format:** Questions are grouped properly under different sections.
- **Difficulty Badges:** Visual badges for Easy, Moderate, and Hard questions.
- **Print-Friendly View:** Output can be printed or saved as PDF using browser print.

## Technology Stack

### Frontend

- **Framework:** Next.js
- **Language:** TypeScript
- **UI Library:** React.js
- **State Management:** Zustand
- **Styling:** CSS / Tailwind-style modern UI
- **Icons:** Lucide React
- **Real-Time Communication:** Socket.IO Client

### Backend

- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** MongoDB
- **ODM:** Mongoose
- **Queue System:** BullMQ
- **Cache / Job State:** Redis
- **Real-Time Communication:** Socket.IO
- **AI Integration:** Google Gemini API

## Project Structure

```text
AI-Assessment-Creator/
├── README.md
├── backend/
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── .env
│   ├── dist/
│   ├── node_modules/
│   └── src/
│       ├── index.ts                  # Main backend server entry
│       ├── config/
│       │   └── db.ts                 # MongoDB connection setup
│       ├── models/
│       │   └── Assignment.ts         # Assignment and generated paper schema
│       ├── queues/
│       │   └── generationQueue.ts    # BullMQ queue configuration
│       ├── services/
│       │   ├── aiService.ts          # AI prompt creation and response parsing
│       │   └── socketService.ts      # WebSocket event handling
│       └── workers/
│           └── generationWorker.ts   # Background worker for AI generation
│
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── next.config.ts
    ├── next.config.js
    ├── postcss.config.mjs
    ├── eslint.config.mjs
    ├── README.md
    ├── public/
    │   ├── file.svg
    │   ├── globe.svg
    │   ├── next.svg
    │   ├── vercel.svg
    │   └── window.svg
    └── src/
        ├── app/
        │   ├── favicon.ico
        │   ├── globals.css           # Global styling
        │   ├── layout.tsx            # Root app layout
        │   ├── page.tsx              # Main dashboard page
        │   ├── login/
        │   │   └── page.tsx          # Teacher login page
        │   ├── create/
        │   │   └── page.tsx          # Assignment creation page
        │   └── assessment/
        │       └── [id]/
        │           └── page.tsx      # Generated question paper page
        ├── components/
        │   ├── DifficultyBadge.tsx   # Difficulty label component
        │   ├── FormCard.tsx          # Reusable form section card
        │   └── Sidebar.tsx           # Sidebar navigation
        └── store/
            └── useAssignmentStore.ts # Zustand store for assignments and sockets
```

## Backend Flow

```text
Teacher creates assignment
        ↓
API request sent to backend
        ↓
Assignment saved in MongoDB
        ↓
Job added to BullMQ queue
        ↓
Worker processes the job
        ↓
AI generates structured question paper
        ↓
Result saved in MongoDB
        ↓
WebSocket sends live update to frontend
        ↓
Teacher views final paper
```

## API Overview

```text
GET     /health
POST    /api/assignments
GET     /api/assignments
GET     /api/assignments/:id
POST    /api/assignments/:id/regenerate
DELETE  /api/assignments/:id
```

## Environment Variables

Create a `.env` file inside the `backend` folder.

```env
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/veda-ai
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
GEMINI_API_KEY=your_gemini_api_key_here
```

## Running the Project

### 1. Clone the Repository

```bash
git clone https://github.com/prashant2007-wq/AI-Assessment-Creator.git
cd AI-Assessment-Creator
```

### 2. Run Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on:

```text
http://localhost:5001
```

### 3. Run Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on:

```text
http://localhost:3000
```

## Requirements Before Running

Make sure these services are running locally:

```text
MongoDB
Redis
```

Redis is required because BullMQ uses Redis for background job processing.

## AI Generation

The AI service converts teacher input into a structured prompt and generates a proper question paper format.

The generated output includes:

- Sections
- Instructions
- Questions
- Difficulty level
- Marks

The app does not directly render raw AI output. The response is parsed and shown in a structured UI.

## Key Highlights

- Full-stack TypeScript project
- AI-based question paper generation
- MongoDB persistence
- Redis + BullMQ background jobs
- WebSocket real-time progress updates
- Zustand state management
- Clean teacher dashboard
- Structured exam-paper output
- Regenerate and delete assignment support

## Future Improvements

- Add proper authentication
- Add PDF export with custom formatting
- Add teacher/student roles
- Add file parsing for uploaded PDFs
- Add deployment setup for backend
- Add MongoDB Atlas and Redis Cloud support
- Improve AI prompt templates
- Add analytics dashboard

## Author

**Prashant S Bisht**

GitHub: [prashant2007-wq](https://github.com/prashant2007-wq)

## License

This project was built as part of the VedaAI Full Stack Engineering Assignment.

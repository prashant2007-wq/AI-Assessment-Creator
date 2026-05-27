import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import { socketService } from './services/socketService';
import { initWorker } from './workers/generationWorker';
import { generationQueue } from './queues/generationQueue';
import Assignment from './models/Assignment';

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'VedaAI Assessment Backend is healthy' });
});

// REST API Endpoints

// 1. Create a new Assignment & enqueue the AI generation job
app.post('/api/assignments', async (req, res) => {
  try {
    const {
      title,
      dueDate,
      questionTypes,
      sectionDistribution,
      difficultyBalance,
      additionalInstructions,
      uploadedFile
    } = req.body;

    // Simple Validations
    if (!title || !dueDate || !questionTypes || !sectionDistribution || !difficultyBalance) {
      return res.status(400).json({ error: 'Missing required configuration fields' });
    }

    if (!Array.isArray(sectionDistribution) || sectionDistribution.length === 0) {
      return res.status(400).json({ error: 'Section distribution must be a non-empty array' });
    }

    for (const sec of sectionDistribution) {
      if (!sec.sectionName || !sec.questionType || sec.questionsCount <= 0 || sec.marksPerQuestion <= 0) {
        return res.status(400).json({ error: 'Invalid section parameters. Count and marks must be greater than zero.' });
      }
    }

    // Save to Database
    const newAssignment = new Assignment({
      title,
      dueDate: new Date(dueDate),
      questionTypes,
      sectionDistribution,
      difficultyBalance,
      additionalInstructions,
      uploadedFile,
      status: 'pending',
      progress: 0,
      progressText: 'Added to generation queue'
    });

    await newAssignment.save();
    console.log(`📝 Assignment created in database: ${newAssignment._id}`);

    // Add job to BullMQ queue
    const job = await generationQueue.add('generate', {
      assignmentId: newAssignment._id.toString()
    });
    console.log(`✉️ Added Job ${job.id} to generation queue.`);

    return res.status(201).json(newAssignment);
  } catch (error: any) {
    console.error('❌ Failed to create assignment:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// 2. Get list of all past assignments
app.get('/api/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find().sort({ createdAt: -1 });
    return res.json(assignments);
  } catch (error: any) {
    console.error('❌ Failed to fetch assignments:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// 3. Get specific assignment by ID
app.get('/api/assignments/:id', async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    return res.json(assignment);
  } catch (error: any) {
    console.error('❌ Failed to fetch assignment details:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// 4. Force/Trigger regeneration of an existing assignment
app.post('/api/assignments/:id/regenerate', async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    // Reset status and progress
    assignment.status = 'pending';
    assignment.progress = 0;
    assignment.progressText = 'Re-added to queue for generation';
    assignment.generatedPaper = undefined;
    await assignment.save();

    console.log(`🔄 Triggering regeneration for Assignment: ${assignment._id}`);

    // Re-enqueue job
    const job = await generationQueue.add('generate', {
      assignmentId: assignment._id.toString()
    });
    console.log(`✉️ Added Job ${job.id} to generation queue for regeneration.`);

    return res.json(assignment);
  } catch (error: any) {
    console.error('❌ Failed to regenerate assignment:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// 5. Delete an assignment
app.delete('/api/assignments/:id', async (req, res) => {
  try {
    const result = await Assignment.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Assignment not found' });
    }
    console.log(`🗑️ Deleted assignment: ${req.params.id}`);
    return res.json({ success: true, message: 'Assignment deleted successfully' });
  } catch (error: any) {
    console.error('❌ Failed to delete assignment:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// Bootstrapping the Server
const startServer = async () => {
  // 1. Connect MongoDB
  await connectDB();

  // 2. Initialize WebSocket Service
  socketService.init(server);

  // 3. Initialize BullMQ Worker
  initWorker();

  // 4. Listen Http/WS Server
  server.listen(PORT, () => {
    console.log(`🚀 VedaAI Server running on port http://localhost:${PORT}`);
  });
};

startServer();

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./config/db");
const socketService_1 = require("./services/socketService");
const generationWorker_1 = require("./workers/generationWorker");
const generationQueue_1 = require("./queues/generationQueue");
const Assignment_1 = __importDefault(require("./models/Assignment"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
const PORT = process.env.PORT || 5001;
// Middlewares
app.use((0, cors_1.default)({ origin: '*' }));
app.use(express_1.default.json({ limit: '10mb' }));
// Health Check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'VedaAI Assessment Backend is healthy' });
});
// REST API Endpoints
// 1. Create a new Assignment & enqueue the AI generation job
app.post('/api/assignments', async (req, res) => {
    try {
        const { title, dueDate, questionTypes, sectionDistribution, difficultyBalance, additionalInstructions, uploadedFile } = req.body;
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
        const newAssignment = new Assignment_1.default({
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
        const job = await generationQueue_1.generationQueue.add('generate', {
            assignmentId: newAssignment._id.toString()
        });
        console.log(`✉️ Added Job ${job.id} to generation queue.`);
        return res.status(201).json(newAssignment);
    }
    catch (error) {
        console.error('❌ Failed to create assignment:', error);
        return res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
});
// 2. Get list of all past assignments
app.get('/api/assignments', async (req, res) => {
    try {
        const assignments = await Assignment_1.default.find().sort({ createdAt: -1 });
        return res.json(assignments);
    }
    catch (error) {
        console.error('❌ Failed to fetch assignments:', error);
        return res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
});
// 3. Get specific assignment by ID
app.get('/api/assignments/:id', async (req, res) => {
    try {
        const assignment = await Assignment_1.default.findById(req.params.id);
        if (!assignment) {
            return res.status(404).json({ error: 'Assignment not found' });
        }
        return res.json(assignment);
    }
    catch (error) {
        console.error('❌ Failed to fetch assignment details:', error);
        return res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
});
// 4. Force/Trigger regeneration of an existing assignment
app.post('/api/assignments/:id/regenerate', async (req, res) => {
    try {
        const assignment = await Assignment_1.default.findById(req.params.id);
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
        const job = await generationQueue_1.generationQueue.add('generate', {
            assignmentId: assignment._id.toString()
        });
        console.log(`✉️ Added Job ${job.id} to generation queue for regeneration.`);
        return res.json(assignment);
    }
    catch (error) {
        console.error('❌ Failed to regenerate assignment:', error);
        return res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
});
// 5. Delete an assignment
app.delete('/api/assignments/:id', async (req, res) => {
    try {
        const result = await Assignment_1.default.findByIdAndDelete(req.params.id);
        if (!result) {
            return res.status(404).json({ error: 'Assignment not found' });
        }
        console.log(`🗑️ Deleted assignment: ${req.params.id}`);
        return res.json({ success: true, message: 'Assignment deleted successfully' });
    }
    catch (error) {
        console.error('❌ Failed to delete assignment:', error);
        return res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
});
// Bootstrapping the Server
const startServer = async () => {
    // 1. Connect MongoDB
    await (0, db_1.connectDB)();
    // 2. Initialize WebSocket Service
    socketService_1.socketService.init(server);
    // 3. Initialize BullMQ Worker
    (0, generationWorker_1.initWorker)();
    // 4. Listen Http/WS Server
    server.listen(PORT, () => {
        console.log(`🚀 VedaAI Server running on port http://localhost:${PORT}`);
    });
};
startServer();

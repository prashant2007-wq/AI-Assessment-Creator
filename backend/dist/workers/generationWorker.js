"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initWorker = void 0;
const bullmq_1 = require("bullmq");
const dotenv_1 = __importDefault(require("dotenv"));
const Assignment_1 = __importDefault(require("../models/Assignment"));
const aiService_1 = require("../services/aiService");
const socketService_1 = require("../services/socketService");
const generationQueue_1 = require("../queues/generationQueue");
dotenv_1.default.config();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const initWorker = () => {
    console.log('👷 Initializing BullMQ Assignment Generation Worker...');
    const worker = new bullmq_1.Worker('assignment-generation', async (job) => {
        const { assignmentId } = job.data;
        console.log(`🚀 Worker picked up job ${job.id} for Assignment ID: ${assignmentId}`);
        // 1. Fetch assignment from DB
        const assignment = await Assignment_1.default.findById(assignmentId);
        if (!assignment) {
            throw new Error(`Assignment with ID ${assignmentId} not found`);
        }
        const updateProgress = async (progress, text) => {
            assignment.progress = progress;
            assignment.progressText = text;
            await assignment.save();
            // Emit WebSocket progress event
            socketService_1.socketService.emitToAssignment(assignmentId, 'generation_progress', {
                assignmentId,
                status: assignment.status,
                progress,
                progressText: text
            });
            console.log(`📊 Job Progress - ${progress}%: ${text}`);
        };
        try {
            // 2. Set generating status
            assignment.status = 'generating';
            await updateProgress(10, 'Worker assigned. Reading parameters...');
            await sleep(1500);
            // 3. Simulating file analysis if a file was uploaded
            if (assignment.uploadedFile) {
                await updateProgress(30, `Analyzing uploaded syllabus document: "${assignment.uploadedFile.fileName}"...`);
                await sleep(1500);
            }
            else {
                await updateProgress(30, 'Analyzing form configurations and custom instructions...');
                await sleep(1500);
            }
            // 4. Generate structured question paper via AI service
            await updateProgress(50, 'Sending prompt to Gemini AI to generate sections & questions...');
            const paperResult = await (0, aiService_1.generateQuestionPaper)({
                title: assignment.title,
                difficultyBalance: assignment.difficultyBalance,
                sectionDistribution: assignment.sectionDistribution,
                additionalInstructions: assignment.additionalInstructions,
                uploadedFileText: assignment.uploadedFile?.contentText
            });
            await updateProgress(80, 'Question paper returned from AI. Standardizing layout...');
            await sleep(1200);
            // 5. Save generated paper and finalize
            assignment.generatedPaper = paperResult;
            assignment.status = 'completed';
            assignment.progress = 100;
            assignment.progressText = 'Question paper generated successfully!';
            await assignment.save();
            // Emit final WebSocket event
            socketService_1.socketService.emitToAssignment(assignmentId, 'generation_completed', {
                assignmentId,
                status: assignment.status,
                progress: 100,
                progressText: assignment.progressText,
                generatedPaper: assignment.generatedPaper
            });
            console.log(`✅ Job ${job.id} completed successfully for Assignment: ${assignmentId}`);
            return { success: true };
        }
        catch (error) {
            console.error(`❌ Worker failed processing Job ${job.id}:`, error);
            assignment.status = 'failed';
            assignment.progressText = error.message || 'An unexpected error occurred during generation.';
            await assignment.save();
            socketService_1.socketService.emitToAssignment(assignmentId, 'generation_failed', {
                assignmentId,
                status: assignment.status,
                progressText: assignment.progressText
            });
            throw error;
        }
    }, { connection: generationQueue_1.redisConnection });
    worker.on('active', (job) => {
        console.log(`⚡ Job ${job.id} has started active processing.`);
    });
    worker.on('failed', (job, err) => {
        console.error(`⚡ Job ${job?.id} failed:`, err);
    });
    return worker;
};
exports.initWorker = initWorker;

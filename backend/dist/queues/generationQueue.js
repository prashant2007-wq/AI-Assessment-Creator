"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generationQueue = exports.redisConnection = void 0;
const bullmq_1 = require("bullmq");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
exports.redisConnection = {
    host: REDIS_HOST,
    port: REDIS_PORT
};
exports.generationQueue = new bullmq_1.Queue('assignment-generation', {
    connection: exports.redisConnection
});

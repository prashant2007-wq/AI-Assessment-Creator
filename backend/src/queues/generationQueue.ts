import { Queue } from 'bullmq';
import dotenv from 'dotenv';

dotenv.config();

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);

export const redisConnection = {
  host: REDIS_HOST,
  port: REDIS_PORT
};

export const generationQueue = new Queue('assignment-generation', {
  connection: redisConnection
});

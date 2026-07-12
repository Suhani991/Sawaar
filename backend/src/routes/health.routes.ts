import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { ApiResponse } from '@utils/ApiResponse';
import mongoose from 'mongoose';

const router = Router();

// Mongoose connection.readyState values — see mongoose.ConnectionStates
const DB_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
  99: 'uninitialized',
};

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    ApiResponse.ok(res, {
      status: 'ok',
      uptimeSeconds: process.uptime(),
      database: DB_STATE_LABELS[mongoose.connection.readyState] ?? 'unknown',
      timestamp: new Date().toISOString(),
    });
  }),
);

export default router;

import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import connectDB from './config/db.js';
import { registerNotificationListeners } from './listeners/notificationListener.js';
import errorHandler from './middleware/errorHandler.js';
import requestLogger from './middleware/requestLogger.js';
import authRoutes from './routes/authRoutes.js';
import hubRoutes from './routes/hubRoutes.js';
import parcelRoutes from './routes/parcelRoutes.js';

const app = express();

// 1. Request logger
app.use(requestLogger);

// 2. Body parser (with CORS for the React frontend)
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    exposedHeaders: ['X-Cache'],
  })
);
app.use(express.json());

// 3. API routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 4. 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found.',
  });
});

// 5. Global error handler registered last
app.use(errorHandler);

registerNotificationListeners();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`SwiftParcel API listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();

export default app;

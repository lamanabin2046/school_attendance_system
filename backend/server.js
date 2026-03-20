require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { initSocket } = require('./utils/socket');
const { scheduleAttendanceReminder, scheduleEODReport } = require('./utils/cronJobs');

// ── Load all models ───────────────────────────────────────────────────────────
require('./models/Municipality');
require('./models/Ward');
require('./models/School');
require('./models/Class');
require('./models/User');
require('./models/Teacher');
require('./models/Student');
require('./models/Attendance');
require('./models/Notification');
require('./models/Holiday');
require('./models/Leave');

// ── Routes ────────────────────────────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const schoolRoutes = require('./routes/schools');
const classRoutes = require('./routes/classes');
const userRoutes = require('./routes/users');
const studentRoutes = require('./routes/students');
const attendanceRoutes = require('./routes/attendance');
const notificationRoutes = require('./routes/notifications');
const reportRoutes = require('./routes/reports');
const teacherRoutes = require('./routes/teachers');
const holidayRoutes = require('./routes/holidays');
const leaveRoutes = require('./routes/leaves');

// ── App setup ─────────────────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});

app.set('io', io);

// ── Connect DB ────────────────────────────────────────────────────────────────
connectDB();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ── Rate Limiters ─────────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  skip: (req) => req.user && req.user.role === 'municipality_admin',
});

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/schools', apiLimiter, schoolRoutes);
app.use('/api/classes', apiLimiter, classRoutes);
app.use('/api/users', apiLimiter, userRoutes);
app.use('/api/students', apiLimiter, studentRoutes);
app.use('/api/attendance', apiLimiter, attendanceRoutes);
app.use('/api/notifications', apiLimiter, notificationRoutes);
app.use('/api/reports', apiLimiter, reportRoutes);
app.use('/api/teachers', apiLimiter, teacherRoutes);
app.use('/api/holidays', apiLimiter, holidayRoutes);
app.use('/api/leaves', apiLimiter, leaveRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'School Attendance API is running.',
    env: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── Status endpoint ───────────────────────────────────────────────────────────
app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    status: 'online',
    version: '1.0.0',
    database: 'connected',
    timestamp: new Date().toISOString(),
  });
});

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
    method: req.method,
  });
});

// ── Error handler (must be last) ──────────────────────────────────────────────
app.use(errorHandler);

// ── Socket.io ─────────────────────────────────────────────────────────────────
initSocket(io);

// ── Cron Jobs ─────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  scheduleAttendanceReminder();
  scheduleEODReport();
  console.log('✅ Cron jobs scheduled');
}

// ── Graceful Shutdown ─────────────────────────────────────────────────────────
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || 'localhost';

server.listen(PORT, HOST, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode at http://${HOST}:${PORT}`);
});

// ── Export for testing ────────────────────────────────────────────────────────
module.exports = { app, server, io };
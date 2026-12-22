const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('./services/configService');
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const { bootstrapLiveEnvironment } = require('./services/bootstrapService');
const schedulerService = require('./services/schedulerService');

// Route imports
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const discoveryRoutes = require('./routes/discoveryRoutes');
const trendRoutes = require('./routes/trendRoutes');
const signalRoutes = require('./routes/signalRoutes');
const competitorRoutes = require('./routes/competitorRoutes');
const reportRoutes = require('./routes/reportRoutes');
const sourceRoutes = require('./routes/sourceRoutes');
const systemRoutes = require('./routes/systemRoutes');
const agentRoutes = require('./routes/agentRoutes');
const alertRoutes = require('./routes/alertRoutes');
const schedulerRoutes = require('./routes/schedulerRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = (process.env.ALLOWED_ORIGIN || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser / same-origin requests
    if (!origin) return callback(null, true);
    if (allowedOrigins.length > 0) {
      return allowedOrigins.includes(origin)
        ? callback(null, true)
        : callback(new Error('Origin not permitted by CORS policy'));
    }
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging in development
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.originalUrl.startsWith('/api')) {
      console.log(`[${req.method}] ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Root & Health API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    mode: 'real_time_live',
    service: 'MarketSignal AI – Real-Time Trend & Autonomous Agent API',
    version: '2.0.0',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/discovery', discoveryRoutes);
app.use('/api/trends', trendRoutes);
app.use('/api/signals', signalRoutes);
app.use('/api/competitors', competitorRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/sources', sourceRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/scheduler', schedulerRoutes);

// Static Client Serving (Production build)
const clientDistPath = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  console.log(`📦 [Server] Serving compiled frontend SPA from: ${clientDistPath}`);
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'An unexpected internal server error occurred.'
  });
});

// Start Server
async function startServer() {
  try {
    await connectDB();
    await bootstrapLiveEnvironment();

    const server = app.listen(PORT, () => {
      console.log('====================================================');
      console.log(`🚀 MarketSignal AI Real-Time Server running on port ${PORT}`);
      console.log(`🌐 Web Application URL: http://localhost:${PORT}`);
      console.log(`📊 Health Endpoint:     http://localhost:${PORT}/api/health`);
      console.log('====================================================');
    });

    const shutdown = (signal) => {
      console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
      schedulerService.stop();
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 5000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Fatal Server Boot Error:', err);
    process.exit(1);
  }
}

startServer();

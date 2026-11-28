const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const connectDB = require('./config/db');
const { setupSocketIO } = require('./socket/socketHandler');

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Enable trust proxy for 1 hop reverse proxies (Render, Cloudflare, Heroku)
app.set('trust proxy', 1);

// 1. HTTP Security Headers (Helmet)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https://api.dicebear.com", "https://*.googleusercontent.com"],
      connectSrc: ["'self'", "https://*.firebaseio.com", "https://*.googleapis.com", "https://university-project-event-management.onrender.com", "http://localhost:*", "ws://localhost:*", "wss://*"]
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// 2. Strict CORS Configuration
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'https://university-project-dc5bd.web.app',
  'https://university-project-dc5bd.firebaseapp.com',
  process.env.CLIENT_URL
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (e.g. mobile, curl, server-to-server) or exact matches in whitelist
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    console.warn(`[SECURITY ALERT] [CORS Blocked] Unauthorized Origin: ${origin}`);
    return callback(new Error('Blocked by CORS policy: Origin not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id']
};

app.use(cors(corsOptions));

// 3. Rate Limiting Protection
// Global API limiter: 500 requests per 15 minutes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP address. Please try again after 15 minutes.'
  }
});
app.use('/api/', apiLimiter);

// Strict Authentication brute-force defense: 30 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.'
  }
});
app.use('/api/auth/login', authLimiter);

// 4. Payload Size Limits & JSON Parsing (Restricted to 5MB to prevent memory exhaustion DOS)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));

// 5. NoSQL Injection Prevention (Sanitize inputs by removing keys starting with $ or containing .)
app.use(mongoSanitize());

// 6. Setup Socket.io for Real-time chat & live status sync
const io = new Server(server, {
  cors: corsOptions
});

// Pass IO instance to socket handler
setupSocketIO(io);

// Attach io to req for controllers if needed
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Register Modular API Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/events', require('./routes/event.routes'));
app.use('/api/departments', require('./routes/department.routes'));
app.use('/api/tasks', require('./routes/task.routes'));
app.use('/api/issues', require('./routes/issue.routes'));
app.use('/api/messages', require('./routes/message.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/activities', require('./routes/activity.routes'));
app.use('/api/collaborations', require('./routes/collaboration.routes'));

// Root Welcome Route & API Documentation
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>EventOps Server API</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
        .card { background: #1e293b; padding: 2.5rem; border-radius: 1.5rem; border: 1px solid rgba(255,255,255,0.1); max-width: 520px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); text-align: center; }
        .badge { display: inline-block; background: #22c55e; color: #fff; font-size: 0.75rem; font-weight: bold; padding: 0.25rem 0.75rem; border-radius: 9999px; margin-bottom: 1rem; }
        h1 { margin: 0 0 0.5rem; font-size: 1.75rem; }
        p { color: #94a3b8; font-size: 0.9rem; line-height: 1.5; margin: 0 0 1.5rem; }
        .btn { display: inline-block; background: #3b82f6; color: white; padding: 0.8rem 1.75rem; border-radius: 0.75rem; text-decoration: none; font-weight: bold; font-size: 0.95rem; box-shadow: 0 10px 15px -3px rgba(59,130,246,0.3); transition: all 0.2s; }
        .btn:hover { background: #2563eb; transform: translateY(-1px); }
        .links { margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: center; gap: 1rem; font-size: 0.8rem; }
        .links a { color: #38bdf8; text-decoration: none; }
        .links a:hover { text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="card">
        <span class="badge">● Server Active & WebSockets Ready</span>
        <h1>🍃 EventOps MongoDB API Server</h1>
        <p>This is the hardened backend REST & Socket.io server backed by <strong>MongoDB</strong>.</p>
        <a href="https://university-project-dc5bd.web.app" class="btn">🚀 Open EventOps Web Application</a>
        <div class="links">
          <a href="/api/health" target="_blank">Health Check</a>
          <a href="/api/events" target="_blank">Events API</a>
          <a href="/api/auth/users" target="_blank">Users API</a>
        </div>
      </div>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Event Operations MongoDB Server is running securely',
    database: 'MongoDB (Mongoose)',
    security: {
      helmet: 'enabled',
      rateLimiter: 'enabled',
      cors: 'restricted',
      noSqlSanitization: 'enabled',
      jwtAuth: 'enabled'
    },
    timestamp: new Date().toISOString()
  });
});

// 7. Centralized Error Handler (Blocks sensitive stack trace leaks in production)
app.use((err, req, res, next) => {
  console.error(`[Server Error Caught]:`, err.message);

  if (err.message && err.message.includes('CORS policy')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Cross-origin request blocked by security policy.'
    });
  }

  const isProduction = process.env.NODE_ENV === 'production';
  res.status(err.status || 500).json({
    success: false,
    message: isProduction ? 'An unexpected error occurred. Please try again later.' : err.message,
    ...(isProduction ? {} : { stack: err.stack })
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Event Operations Server running on http://localhost:${PORT}`);
  console.log(`🍃 Persistence Layer: MongoDB (Mongoose)`);
  console.log(`🛡️ Security Hardened: Helmet, CORS, RateLimiter, JWT, NoSQL-Sanitizer`);
  console.log(`⚡ WebSockets ready for real-time collaboration`);
  console.log(`====================================================`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[Server] Port ${PORT} in use, waiting for release...`);
    setTimeout(() => {
      server.close();
      server.listen(PORT);
    }, 1000);
  } else {
    console.error('[Server Error]:', err);
  }
});

process.on('SIGINT', () => {
  io.close();
  server.close(() => {
    process.exit(0);
  });
});

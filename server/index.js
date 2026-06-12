const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { config } = require('./config');
const { initDB } = require('./db/schema');
const { errorHandler } = require('./middleware/errorHandler');

// Routes
const projectsRoutes = require('./routes/projects');
const evaluationRoutes = require('./routes/evaluation');
const reportsRoutes = require('./routes/reports');
const samplesRoutes = require('./routes/samples');
const settingsRoutes = require('./routes/settings');
const rulesRoutes = require('./routes/rules');

const app = express();

// Middleware
app.use(cors());
app.use(morgan('dev', {
  stream: { write: (msg) => process.stdout.write(msg) },
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Prevent EPIPE crashes
process.on('uncaughtException', (err) => {
  if (err.code === 'EPIPE' || err.code === 'ECONNRESET') return;
  console.error('Uncaught exception:', err);
  process.exit(1);
});

// Static files
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/exports', express.static(config.exportDir));
app.use('/uploads', express.static(config.uploadDir));

// API routes
app.use('/api/projects', projectsRoutes);
app.use('/api/projects', evaluationRoutes);
app.use('/api/projects', reportsRoutes);
app.use('/api/samples', samplesRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/rules', rulesRoutes);

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Error handler
app.use(errorHandler);

async function startServer(port) {
  await initDB();
  return new Promise((resolve) => {
    const server = app.listen(port || config.port, () => {
      const actualPort = server.address().port;
      console.log(`剧本研判系统 running at http://localhost:${actualPort}`);
      resolve({ server, port: actualPort });
    });
  });
}

if (require.main === module) {
  startServer().catch(err => { console.error('Failed to start:', err); process.exit(1); });
}

module.exports = { startServer, app };

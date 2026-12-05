const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();

// Trust reverse proxy (Nginx / Cloudflare / cPanel)
app.set('trust proxy', 1);

// Security & CORS Middlewares MUST run before DB/route middlewares
// so OPTIONS preflight and any 500 responses still include CORS headers.
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([
  ...envOrigins,
  'https://atsenergybd.com',
  'https://www.atsenergybd.com',
  'http://atsenergybd.com',
  'http://www.atsenergybd.com',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://atsenergy.vercel.app',
  'https://ats-energy-solution.vercel.app'
]));

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (SSR, curl, mobile apps) or whitelisted origins
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
      return callback(null, true);
    }
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma'],
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));

// Ensure MongoDB Atlas is connected on every request (skip for preflight OPTIONS)
app.use(async (req, res, next) => {
  if (req.method === 'OPTIONS') {
    return next();
  }
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database connection failed: ' + err.message });
  }
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Fallback in-memory cache/data if MongoDB is not running locally yet
const { categories: fallbackCategories, products: fallbackProducts } = require('./data/seedData');

app.get('/', (req, res) => {
  res.json({ status: 'active', service: 'ATS Energy Solutions API', health: '/api/health' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'active', serverTime: new Date().toISOString(), company: 'ATS Energy Solutions' });
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/banners', require('./routes/bannerRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/inquiries', require('./routes/inquiryRoutes'));
app.use('/api/settings', require('./routes/settingRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));

// Fallback for static mock when Mongo is offline
app.get('/api/mock/products', (req, res) => {
  res.json({ success: true, count: fallbackProducts.length, data: fallbackProducts });
});
app.get('/api/mock/categories', (req, res) => {
  res.json({ success: true, count: fallbackCategories.length, data: fallbackCategories });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Server Error'
  });
});

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`ATS Energy BD Backend server running on port ${PORT}`);
  });
}

module.exports = app;

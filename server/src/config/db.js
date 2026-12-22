const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let dbState = {
  mode: 'disconnected',
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/marketsignal',
  isMongoose: false,
  error: null
};

// Fallback JSON-persisted repository path
const DATA_FILE = path.join(__dirname, '..', 'data', 'db_store.json');

function ensureDataDirectory() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({
      users: [],
      sources: [],
      signals: [],
      trends: [],
      reports: [],
      competitors: [],
      memento: []
    }, null, 2));
  }
}

function getStoredData() {
  ensureDataDirectory();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return {
      users: [],
      sources: [],
      signals: [],
      trends: [],
      reports: [],
      competitors: [],
      memento: []
    };
  }
}

function saveStoredData(data) {
  ensureDataDirectory();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

const connectDB = async () => {
  const useJsonOnly = process.env.USE_JSON_STORE === 'true' ||
    (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI);

  if (useJsonOnly) {
    ensureDataDirectory();
    dbState.mode = 'Embedded Persistent Store (JSON File)';
    dbState.uri = '';
    dbState.isMongoose = false;
    dbState.error = null;
    console.log('📦 [Database] Running in Embedded JSON Store mode (no MongoDB required):', DATA_FILE);
    return dbState;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/marketsignal';
  try {
    console.log(`[Database] Attempting connection to MongoDB at: ${uri}`);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    dbState.mode = 'MongoDB (Live)';
    dbState.isMongoose = true;
    console.log('✅ [Database] Successfully connected to live MongoDB server.');
  } catch (error) {
    console.warn('⚠️ [Database] Live MongoDB connection unavailable:', error.message);
    console.log('📦 [Database] Activating integrated persistent Mongo-compatible store at:', DATA_FILE);
    ensureDataDirectory();
    dbState.mode = 'Embedded Persistent Store (JSON File)';
    dbState.isMongoose = false;
    dbState.error = error.message;
  }
  return dbState;
};

const getDBState = () => ({ ...dbState });

module.exports = {
  connectDB,
  getDBState,
  getStoredData,
  saveStoredData
};

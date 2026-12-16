const mongoose = require('mongoose');

let mongodInstance = null;

/**
 * Attempts to connect to MongoDB with a configurable timeout.
 * Retries up to `maxRetries` times with exponential backoff.
 */
const connectDB = async (maxRetries = 3) => {
  const mongoUri = process.env.MONGO_URI;
  const isTestEnv  = process.env.NODE_ENV === 'test';
  const useMemory  = !mongoUri || mongoUri.trim() === 'memory';

  // ── In-memory path (test env OR explicit "memory" URI) ──────────────────────
  if (useMemory || isTestEnv) {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      if (!mongodInstance) {
        mongodInstance = await MongoMemoryServer.create();
      }
      const memUri = mongodInstance.getUri();
      await mongoose.connect(memUri, { autoIndex: true });
      console.log(
        `[Database] ⚠️  Using in-memory MongoDB — data is NOT persisted. ` +
        `Set a real MONGO_URI in backend/.env to use Atlas.`
      );
      return mongoose.connection;
    } catch (memErr) {
      console.error('[Database] ❌ In-memory MongoDB failed:', memErr.message);
      throw memErr;
    }
  }

  // ── Real Atlas / MongoDB URI path ────────────────────────────────────────────
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await mongoose.connect(mongoUri, {
        autoIndex: true,
        serverSelectionTimeoutMS: 10000, // 10 s per attempt
        connectTimeoutMS: 10000,
      });

      const { host, name } = mongoose.connection;
      const isAtlas = host.includes('mongodb.net');
      console.log(
        `[Database] ✅ MongoDB Connected: ${host} | DB: "${name}"` +
        (isAtlas ? ' [MongoDB Atlas]' : ' [Local]')
      );
      return mongoose.connection;
    } catch (err) {
      lastError = err;
      const isIpBlock =
        err.message.includes("IP that isn't whitelisted") ||
        err.message.includes('tlsv1 alert') ||
        err.message.includes('SSL');

      console.error(
        `[Database] ❌ Connection attempt ${attempt}/${maxRetries} failed: ${err.message.substring(0, 180)}`
      );

      if (isIpBlock) {
        console.error(
          '\n┌─────────────────────────────────────────────────────────┐\n' +
          '│  🚫  MongoDB Atlas IP Not Whitelisted                   │\n' +
          '│                                                         │\n' +
          '│  Fix:  cloud.mongodb.com → Security → Network Access   │\n' +
          '│        Click "+ Add IP Address" → Allow Access From     │\n' +
          '│        Anywhere (0.0.0.0/0) → Confirm                  │\n' +
          '│                                                         │\n' +
          '│  Then restart: npm run dev                              │\n' +
          '└─────────────────────────────────────────────────────────┘\n'
        );
        // No point retrying an IP block — fail fast
        break;
      }

      if (attempt < maxRetries) {
        const delay = attempt * 2000;
        console.log(`[Database] Retrying in ${delay / 1000}s...`);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
  }

  // In development, fall back to in-memory so the rest of the app can still run
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      '[Database] ⚠️  Atlas unavailable — falling back to in-memory MongoDB for development.\n' +
      '[Database]    FIX YOUR ATLAS IP WHITELIST before deploying to production.\n'
    );
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      if (!mongodInstance) {
        mongodInstance = await MongoMemoryServer.create();
      }
      const memUri = mongodInstance.getUri();
      await mongoose.connect(memUri, { autoIndex: true });
      console.log('[Database] ⚠️  Running on in-memory MongoDB (dev fallback). Data will not persist.');
      return mongoose.connection;
    } catch (memErr) {
      console.error('[Database] ❌ In-memory fallback also failed:', memErr.message);
    }
  }

  throw lastError || new Error('MongoDB connection failed — see logs above.');
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongodInstance) {
      await mongodInstance.stop();
      mongodInstance = null;
    }
  } catch (error) {
    console.error(`[Database Error] Disconnection error: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };


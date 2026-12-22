import mongoose from 'mongoose';

let usingMongo = false;
let lastConnectionError: string | null = null;

function extractDbNameFromUri(uri: string): string | undefined {
  try {
    const normalized = uri.replace(/^mongodb\+srv:\/\//, 'https://').replace(/^mongodb:\/\//, 'http://');
    const parsed = new URL(normalized);
    const dbPath = parsed.pathname.replace(/^\//, '').trim();
    return dbPath || undefined;
  } catch {
    return undefined;
  }
}

export async function connectDatabase(): Promise<'mongodb' | 'local-store'> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    usingMongo = false;
    lastConnectionError = 'MONGODB_URI is not configured in environment secrets.';
    console.warn('[DB] MONGODB_URI is not set — using local persistent JSON store (server/data/portal-db.json).');
    return 'local-store';
  }

  const dbName = process.env.MONGODB_DB_NAME?.trim() || extractDbNameFromUri(uri) || 'scholardesk';

  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 12000,
    });
    usingMongo = true;
    lastConnectionError = null;
    console.log(`[DB] Connected to MongoDB Atlas database "${mongoose.connection.name}"`);
    return 'mongodb';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    usingMongo = false;
    lastConnectionError = message;
    console.warn(
      '[DB] Could not connect to MONGODB_URI, falling back to local persistent JSON store:',
      message
    );
    return 'local-store';
  }
}

export function isMongoConnected(): boolean {
  return usingMongo && mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): { mode: 'mongodb' | 'local-store'; dbName: string | null; reason: string | null } {
  return {
    mode: isMongoConnected() ? 'mongodb' : 'local-store',
    dbName: isMongoConnected() ? mongoose.connection.name : null,
    reason: isMongoConnected() ? null : lastConnectionError,
  };
}

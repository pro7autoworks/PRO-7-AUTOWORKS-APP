import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';
import fs from 'fs';
import path from 'path';

// Get pool class from pg
const { Pool } = pg;

function sleepSync(ms: number) {
  try {
    const sab = new SharedArrayBuffer(1024);
    const int32 = new Int32Array(sab);
    Atomics.wait(int32, 0, 0, ms);
  } catch (_) {
    const start = Date.now();
    while (Date.now() - start < ms) {}
  }
}

function resolveDatabaseHost(): string | undefined {
  const originalHost = process.env.SQL_HOST;
  console.log(`[DB RESOLVER] Original SQL_HOST: "${originalHost}"`);
  
  if (!originalHost) {
    return originalHost;
  }

  // If the host starts with a slash (Unix socket)
  if (originalHost.startsWith('/')) {
    // Collect possible socket directory names to check
    const candidates: string[] = [];
    
    // 1. Original host
    candidates.push(originalHost);
    
    // 2. Replace /app/cloudsql/ with /cloudsql/
    if (originalHost.startsWith('/app/cloudsql/')) {
      candidates.push(originalHost.replace('/app/cloudsql/', '/cloudsql/'));
    }
    
    // 3. Extracted instanceName candidates
    const parts = originalHost.split('/');
    const instanceName = parts.find(p => p.includes(':'));
    if (instanceName) {
      const parentDirs = ['/cloudsql', '/app/cloudsql', '/tmp'];
      for (const parentDir of parentDirs) {
        candidates.push(path.join(parentDir, instanceName));
      }
    }

    // De-duplicate candidates while preserving order
    const uniqueCandidates = Array.from(new Set(candidates));
    console.log(`[DB RESOLVER] Candidate directories to check:`, uniqueCandidates);

    // Poll for up to 15 seconds (150 attempts * 100ms) for the socket file to exist
    const maxAttempts = 150;
    const delayMs = 100;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      for (const cand of uniqueCandidates) {
        try {
          const socketFile = path.join(cand, '.s.PGSQL.5432');
          if (fs.existsSync(socketFile)) {
            console.log(`[DB RESOLVER] SUCCESS! Found active socket file at: "${socketFile}" on attempt ${attempt}`);
            return cand;
          }
        } catch (_) {}
      }
      
      if (attempt === 1 || attempt % 30 === 0) {
        console.log(`[DB RESOLVER] Waiting for Cloud SQL socket file... Attempt ${attempt}/${maxAttempts}`);
      }
      sleepSync(delayMs);
    }

    console.warn(`[DB RESOLVER] Socket file not found in candidates after 15s. Scanning system directories...`);

    // 4. Fallback search: Scan all potential direct and subdirectories for any active .s.PGSQL.5432
    const searchDirs = ['/cloudsql', '/app/cloudsql', '/var/run/postgresql', '/tmp'];
    for (const searchDir of searchDirs) {
      try {
        if (fs.existsSync(searchDir)) {
          // Check direct socket inside searchDir itself
          const directSocketPath = path.join(searchDir, '.s.PGSQL.5432');
          if (fs.existsSync(directSocketPath)) {
            console.log(`[DB RESOLVER] Found direct socket inside: "${searchDir}"`);
            return searchDir;
          }

          // Check subdirectories
          const files = fs.readdirSync(searchDir);
          for (const file of files) {
            const fullPath = path.join(searchDir, file);
            try {
              if (fs.statSync(fullPath).isDirectory()) {
                const subSocket = path.join(fullPath, '.s.PGSQL.5432');
                if (fs.existsSync(subSocket)) {
                  console.log(`[DB RESOLVER] Found active socket folder in subdirectory: "${fullPath}"`);
                  return fullPath;
                }
              }
            } catch (_) {}
          }
        }
      } catch (err: any) {
        console.warn(`[DB RESOLVER] Error scanning "${searchDir}":`, err.message);
      }
    }
  }

  console.log(`[DB RESOLVER] Falling back to original host value: "${originalHost}"`);
  return originalHost;
}

export const createPool = () => {
  const resolvedHost = resolveDatabaseHost();
  console.log(`[DB CONST] Instantiating postgres pool with parameters:`);
  console.log(` - Host: "${resolvedHost}"`);
  console.log(` - User: "${process.env.SQL_USER}"`);
  console.log(` - Database: "${process.env.SQL_DB_NAME}"`);
  console.log(` - Password Length: ${process.env.SQL_PASSWORD ? process.env.SQL_PASSWORD.length : 0}`);
  
  const pool = new Pool({
    host: resolvedHost,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    connectionTimeoutMillis: 30000, // Wait up to 30 seconds for cold-start
    idleTimeoutMillis: 5000,         // Clean up idle connections quickly
    max: 10,                         // Maximum number of connections
  });

  // Intercept pool.query to transparently retry on connection drop/scale-down errors
  const originalQuery = pool.query;
  pool.query = async function (this: any, ...args: any[]) {
    let retries = 15; // Set to 15 to completely exhaust up to 'max: 10' stale sockets and re-establish a fresh connection
    let baseDelay = 100;
    while (true) {
      try {
        return await originalQuery.apply(this, args as any);
      } catch (err: any) {
        const isConnError = 
          err?.message?.includes("Connection terminated unexpectedly") ||
          err?.message?.includes("connection") ||
          err?.message?.includes("timeout") ||
          err?.message?.includes("terminated") ||
          err?.code === "57P01" || // admin_shutdown
          err?.code === "57P02" || // crash_shutdown
          err?.code === "57P03" || // cannot_connect_now
          err?.code === "08000" || // connection_exception
          err?.code === "08003" || // connection_does_not_exist
          err?.code === "08006";   // connection_failure

        if (isConnError && retries > 0) {
          const currentDelay = baseDelay;
          console.warn(`[DB QUERY RETRY] Database query failed with connection error: "${err.message}". Retrying in ${currentDelay}ms... (${retries} left)`);
          retries--;
          await new Promise((resolve) => setTimeout(resolve, currentDelay));
          baseDelay = Math.min(baseDelay * 1.5, 3000);
        } else {
          throw err;
        }
      }
    }
  } as any;

  return pool;
};

const pool = createPool();

pool.on('error', (err) => {
  console.error('Unexpected error on idle SQL pool client:', err);
});

export const db = drizzle(pool, { schema });
export { schema };

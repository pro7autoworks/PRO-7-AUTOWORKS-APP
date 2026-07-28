import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";
import fs from "fs";
import path from "path";

// Load environment variables
dotenv.config();

function resolveDatabaseHost(): string {
  const originalHost = process.env.SQL_HOST;
  console.log(`[DRIZZLE CONFIG HOST RESOLVER] Original SQL_HOST: "${originalHost}"`);
  if (!originalHost) {
    throw new Error("SQL_HOST must be set in environment variables.");
  }

  // If the host starts with a slash (Unix socket)
  if (originalHost.startsWith('/')) {
    const candidates: string[] = [originalHost];
    if (originalHost.startsWith('/app/cloudsql/')) {
      candidates.push(originalHost.replace('/app/cloudsql/', '/cloudsql/'));
    }
    const parts = originalHost.split('/');
    const instanceName = parts.find(p => p.includes(':'));
    if (instanceName) {
      const parentDirs = ['/cloudsql', '/app/cloudsql', '/tmp'];
      for (const parentDir of parentDirs) {
        candidates.push(path.join(parentDir, instanceName));
      }
    }

    const uniqueCandidates = Array.from(new Set(candidates));
    for (const cand of uniqueCandidates) {
      try {
        const socketFile = path.join(cand, '.s.PGSQL.5432');
        if (fs.existsSync(socketFile)) {
          console.log(`[DRIZZLE CONFIG HOST RESOLVER] SUCCESS! Found active socket file at: "${socketFile}"`);
          return cand;
        }
      } catch (_) {}
    }

    // Fallback directory search
    const searchDirs = ['/cloudsql', '/app/cloudsql', '/var/run/postgresql', '/tmp'];
    for (const searchDir of searchDirs) {
      try {
        if (fs.existsSync(searchDir)) {
          const directSocketPath = path.join(searchDir, '.s.PGSQL.5432');
          if (fs.existsSync(directSocketPath)) {
            console.log(`[DRIZZLE CONFIG HOST RESOLVER] Found direct socket inside: "${searchDir}"`);
            return searchDir;
          }

          const files = fs.readdirSync(searchDir);
          for (const file of files) {
            const fullPath = path.join(searchDir, file);
            if (fs.statSync(fullPath).isDirectory()) {
              const subSocket = path.join(fullPath, '.s.PGSQL.5432');
              if (fs.existsSync(subSocket)) {
                console.log(`[DRIZZLE CONFIG HOST RESOLVER] Found active socket folder in subdirectory: "${fullPath}"`);
                return fullPath;
              }
            }
          }
        }
      } catch (_) {}
    }
  }

  return originalHost;
}

const sqlHost = resolveDatabaseHost();
const sqlDbName = process.env.SQL_DB_NAME;
const user = process.env.SQL_ADMIN_USER;
const password = process.env.SQL_ADMIN_PASSWORD;

if (!sqlDbName) {
  throw new Error("SQL_DB_NAME must be set in environment variables.");
}
if (!user) {
  throw new Error("SQL_ADMIN_USER must be set in environment variables.");
}
if (!password) {
  throw new Error("SQL_ADMIN_PASSWORD must be set in environment variables.");
}

console.log(`[DRIZZLE CONFIG] Connecting as ${user} to DB: ${sqlDbName} via Host: ${sqlHost}`);

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  schemaFilter: ["public"],
  dbCredentials: {
    host: sqlHost,
    user: user,
    password: password,
    database: sqlDbName,
    ssl: false,
  },
  verbose: true,
});

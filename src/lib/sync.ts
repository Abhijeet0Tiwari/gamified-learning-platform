import { Pool } from 'pg';

let neonPool: Pool | null = null;

function getNeonPool() {
  if (neonPool) return neonPool;
  const connectionString = process.env.NEON_DATABASE_URL;
  
  if (!connectionString) {
    return null;
  }

  try {
    neonPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000, // Short timeout, if internet unstable
    });
    return neonPool;
  } catch (error) {
    console.error('Failed to initialize Neon Database pool:', error);
    return null;
  }
}

/**
 * Syncs a newly created object to the Neon PostgreSQL database (Layer 2).
 * Fails silently if offline or unconfigured to ensure Layer 1 remains uninterrupted.
 */
export async function syncToNeon(tableName: string, data: any) {
  const pool = getNeonPool();
  if (!pool) {
    console.warn(`[SyncLayer2] Skipped sync for ${tableName} - Neon DB unconfigured.`);
    return;
  }

  try {
    // Basic dynamic insert query construction
    const keys = Object.keys(data).filter(k => data[k] !== undefined);
    const values = keys.map(k => data[k]);
    const columns = keys.map(k => `"${k}"`).join(', ');
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');

    const query = `INSERT INTO "${tableName}" (${columns}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;
    
    await pool.query(query, values);
    console.log(`[SyncLayer2] Successfully synced ${tableName} to Neon Backup.`);
  } catch (error) {
    // If internet is unstable, this will throw, but we catch it to preserve Layer 1 integrity.
    console.error(`[SyncLayer2] Error syncing ${tableName} to Neon:`, error);
  }
}

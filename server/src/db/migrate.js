/**
 * Simple sequential migration runner.
 * Tracks executed migrations in a `schema_migrations` table.
 *
 * Usage:
 *   node src/db/migrate.js            — run any pending migrations
 *   node src/db/migrate.js --baseline — mark ALL files as applied without executing them
 *                                       (use once on a DB that already has the schema)
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const fs   = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const BASELINE = process.argv.includes('--baseline');

async function run() {
  const client = await pool.connect();
  try {
    // Run base schema first — execute each statement individually
    // so "already exists" on one doesn't block the rest
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      const statements = schemaSql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      for (const stmt of statements) {
        try {
          await client.query(stmt);
        } catch (err) {
          if (!err.message.includes('already exists')) throw err;
          // silently skip if object already exists
        }
      }
    }

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    const migrationsDir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    const { rows: applied } = await client.query(
      'SELECT filename FROM schema_migrations'
    );
    const appliedSet = new Set(applied.map(r => r.filename));

    if (BASELINE) {
      let marked = 0;
      for (const file of files) {
        if (appliedSet.has(file)) { console.log(`  already tracked  ${file}`); continue; }
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT DO NOTHING', [file]
        );
        console.log(`  baselined  ${file}`);
        marked++;
      }
      console.log(`\nBaseline complete — ${marked} file(s) marked as applied.`);
      return;
    }

    let ran = 0;
    for (const file of files) {
      if (appliedSet.has(file)) { console.log(`  skip  ${file}`); continue; }
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      console.log(`  run   ${file}`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)', [file]
        );
        await client.query('COMMIT');
        ran++;
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`  FAILED ${file}: ${err.message}`);
        process.exit(1);
      }
    }

    console.log(`\nDone — ${ran} migration(s) applied.`);
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(err => { console.error(err); process.exit(1); });

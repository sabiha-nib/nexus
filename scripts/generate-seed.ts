import { writeFileSync } from "node:fs";
import { SEED } from "../src/data/seed";
import { seedSql } from "../src/lib/db/convert";
const sql = seedSql(SEED); writeFileSync("supabase/seed.sql", sql); console.log(`supabase/seed.sql: ${sql.length} bytes`);

import { defineEventHandler } from "h3";
import { queryOne } from "../../utils/db";
export default defineEventHandler(async () => { await queryOne("SELECT 1 AS ok"); return { status: "healthy", timestamp: new Date().toISOString() }; });
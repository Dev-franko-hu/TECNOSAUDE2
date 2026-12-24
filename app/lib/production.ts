// Keep real health records out of Preview. The public storefront does not require this flag.
export function productionReady() {
  if (process.env.VERCEL_ENV !== "production" && process.env.VERCEL_TARGET_ENV !== "production") return true;
  if (process.env.RITMO_PRODUCTION_READY !== "1") return false;
  try {
    const db = new URL(process.env.DATABASE_URL || "");
    const auth = new URL(process.env.NEON_AUTH_BASE_URL || "");
    const endpoint = "ep-quiet-unit-b6sl0j6a";
    const dbHost = db.hostname.split(".")[0];
    return (dbHost === endpoint || dbHost === endpoint + "-pooler") &&
      db.hostname.endsWith(".neon.tech") &&
      auth.protocol === "https:" &&
      auth.hostname === endpoint + ".neonauth.c-2.sa-east-1.aws.neon.tech" &&
      auth.pathname.replace(/\/$/, "") === "/neondb/auth" &&
      (process.env.NEON_AUTH_COOKIE_SECRET?.length || 0) >= 32;
  } catch { return false; }
}

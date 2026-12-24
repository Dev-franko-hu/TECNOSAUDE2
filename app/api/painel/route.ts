import { createClient } from "@supabase/supabase-js";
export async function GET(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return new Response(null, { status: 401 });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: "Bearer " + token } } },
  );
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return new Response(null, { status: 401 });
  const [profiles, docs, brand, consultations] = await Promise.all([
    db.from("members").select("*"),
    db.from("journals").select("*"),
    db.from("branding").select("*").single(),
    db.from("consultations").select("*"),
  ]);
  if (profiles.error || docs.error || brand.error || consultations.error)
    return new Response(null, { status: 503 });
  return Response.json(
    {
      uid: user.id,
      profiles: profiles.data,
      docs: docs.data,
      brand: brand.data.data,
      consultations: consultations.data,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

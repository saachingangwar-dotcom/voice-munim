import { createClient } from "@supabase/supabase-js";

export const admin = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
  );

export async function userFromReq(req: Request) {
  const token = (req.headers.get("authorization") || "").replace("Bearer ", "");
  if (!token) return null;
  const { data } = await admin().auth.getUser(token);
  return data.user ?? null;
}

export const LIMITS = { free: 5, plus: 30, founding: 20 } as const;
export const FOUNDING_MAX = 50;

export const PLANS = {
  plus_month: { amount: 9900, tier: "plus", days: 30, label: "Plus - 1 mahina" },
  plus_year: { amount: 99900, tier: "plus", days: 365, label: "Plus - 1 saal" },
  founding: { amount: 49900, tier: "founding", days: 365, label: "Founding - 1 saal" },
} as const;

export type PlanId = keyof typeof PLANS;

export async function getTier(uid: string): Promise<keyof typeof LIMITS> {
  const { data } = await admin()
    .from("profiles")
    .select("tier, paid_until")
    .eq("user_id", uid)
    .maybeSingle();
  if (
    data &&
    data.tier !== "free" &&
    data.paid_until &&
    new Date(data.paid_until) > new Date()
  ) {
    return data.tier as keyof typeof LIMITS;
  }
  return "free";
}

export const today = () => new Date().toISOString().slice(0, 10);

import { rateLimit } from "@/lib/rateLimit";
import { admin, userFromRequest } from "@/lib/server/auth";
import { claim } from "@/lib/server/referrals";

/** A new account joined with a friend's invite code. Quiet by design: a refused code is not an error the person needs to see. */
export async function POST(req: Request) {
  const a = admin();
  const user = await userFromRequest(req);
  if (!a || !user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await rateLimit(`referral-claim:${user.id}`, 10, 3_600_000))) return Response.json({ ok: false, reason: "slow-down" }, { status: 429 });
  let body: { code?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* an empty body is a bad code */
  }
  // The reason stays on the server: telling a caller whether a code exists would help someone guessing codes.
  const result = await claim(a, user, body.code);
  if (!result.ok && result.reason === "error") console.error("referral claim failed");
  return Response.json({ ok: result.ok });
}

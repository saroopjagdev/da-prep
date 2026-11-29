import { askJson } from "@/lib/ai";
import { applyMockIndicators } from "@/lib/mockprocess/anchors";
import type { RawIndicator } from "@/lib/marking";
import { mockMockScore, mockScoreInput, mockScoreOutput, mockScoreSystem, mockScoreUser } from "@/lib/mockprocess/score";
import { guardAi } from "@/lib/server/guard";
import { screenText } from "@/lib/server/safety";
import { consumeMockProcess } from "@/lib/server/usage";
import { issuePass, requirePass } from "@/lib/server/pass";

export const maxDuration = 120;

export async function POST(req: Request) {
  const gate = await guardAi(req, "mockscore", 8, 40);
  if (!gate.ok) return gate.response;
  const parsed = mockScoreInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });
  const input = parsed.data;
  // Later stages need the pass issued with the first scored stage.
  if (gate.userId && !input.first) {
    const denied = await requirePass(req, gate.userId, ["mock"]);
    if (denied) return denied;
  }
  const blocked = await screenText(...input.turns.map((t) => t.answer));
  if (blocked) return blocked;
  // A whole mock process is charged once, on its first scored stage. It has no free allowance: it is part of Pro.
  let pass: ReturnType<typeof issuePass> = null;
  if (input.first) {
    const usage = await consumeMockProcess(req);
    if (!usage.ok) return Response.json({ error: usage.error }, { status: usage.status });
    if (gate.userId) pass = issuePass(gate.userId, "mock");
  }
  try {
    const out = await askJson({
      system: mockScoreSystem(input),
      user: mockScoreUser(input),
      schema: mockScoreOutput,
      tier: "smart",
      maxTokens: 9000,
      mock: () => mockMockScore(input),
    });
    if (out.turns.length !== input.turns.length) throw new Error("Turn count mismatch");
    // The marks come from the quoted evidence, not from the model's own numbers.
    const marked = applyMockIndicators(out, input, input.turns.map((t) => t.answer), out.turns.map((t) => t.indicators as RawIndicator[] | undefined));
    return Response.json(pass ? { ...marked, ...pass } : marked);
  } catch (e) {
    console.error(e, input.stageName);
    return Response.json({ error: "Could not score this stage." }, { status: 500 });
  }
}

// A forced-choice ("ipsative") work-style game in the style of HireVue's Portrait, which HireVue's audit describes as a
// forced-choice Big Five assessment with the prompt "I am more like...". HireVue's uses image pairs; ours uses short
// statements, because we cannot reuse its images. Every pair sets one trait against another, so a result shows which
// traits you lean towards relative to the others, not how much of any trait you have. This is not a validated personality test.
import { rng } from "@/lib/assess/rng";

export const TRAITS = ["Openness", "Conscientiousness", "Extraversion", "Agreeableness", "Steadiness"] as const;
export type Trait = (typeof TRAITS)[number];

export const STATEMENTS: Record<Trait, string[]> = {
  Openness: ["try ideas that nobody has tried before", "want to understand why things work, not only how", "get bored with routine and look for a new way to do it", "enjoy exploring views that differ from mine"],
  Conscientiousness: ["finish what I start, even when it gets tedious", "plan my week so that nothing is missed", "check my work carefully before I hand it in", "keep my promises on deadlines"],
  Extraversion: ["am happiest around lots of people", "speak up early in a group", "enjoy meeting new people", "bring energy into a room"],
  Agreeableness: ["go out of my way to help people", "try to see things from the other person's side", "avoid an argument if I can", "trust people until they give me a reason not to"],
  Steadiness: ["stay calm when things go wrong", "recover quickly after a setback", "think clearly under pressure", "rarely worry about things I cannot control"],
};

export type PortraitSide = { trait: Trait; text: string };
export type PortraitItem = { a: PortraitSide; b: PortraitSide };

/** Twenty pairs: every pairing of two different traits twice, with different statements the second time, sides shuffled. */
export function portraitItems(seed: number): PortraitItem[] {
  const r = rng(seed);
  const items: PortraitItem[] = [];
  TRAITS.forEach((t1, i) =>
    TRAITS.slice(i + 1).forEach((t2) => {
      for (const k of [0, 1]) {
        const x: PortraitSide = { trait: t1, text: STATEMENTS[t1][(k * 2 + (i % 2)) % 4] };
        const y: PortraitSide = { trait: t2, text: STATEMENTS[t2][(k * 2 + 1 + (i % 2)) % 4] };
        items.push(r.next() < 0.5 ? { a: x, b: y } : { a: y, b: x });
      }
    }),
  );
  return r.shuffle(items);
}

/** How often each trait was chosen, as a share of the eight times it appeared. */
export function portraitScore(items: PortraitItem[], picks: ("a" | "b")[]): Record<Trait, number> {
  const chosen = Object.fromEntries(TRAITS.map((t) => [t, 0])) as Record<Trait, number>;
  const shown = Object.fromEntries(TRAITS.map((t) => [t, 0])) as Record<Trait, number>;
  items.forEach((it, i) => {
    shown[it.a.trait]++;
    shown[it.b.trait]++;
    if (picks[i]) chosen[it[picks[i]].trait]++;
  });
  return Object.fromEntries(TRAITS.map((t) => [t, shown[t] ? chosen[t] / shown[t] : 0])) as Record<Trait, number>;
}

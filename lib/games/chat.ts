// Branching chat scenarios: a workplace or group-task conversation where you choose what to say at each turn. Used for
// the HireVue-style TeamChat game and for the group-exercise practice. HireVue's own audit describes its chat games as
// "instant messaging simulations ... a limited set of possible responses after each message prompt", scored like a
// situational judgement test. Ours are original scenarios scored on four behaviours employers say they assess in group
// tasks and teamwork questions. There is no pass mark and no real test scores like this.
import { rng } from "@/lib/assess/rng";

export const CHAT_SKILLS = ["Collaboration", "Influence", "Listening", "Initiative"] as const;
export type ChatSkill = (typeof CHAT_SKILLS)[number];

export type ChatOption = { text: string; reply: { who: string; text: string }; scores: Partial<Record<ChatSkill, number>>; note: string };
export type ChatTurn = { messages: { who: string; text: string }[]; options: ChatOption[] };
export type ChatScenario = { id: string; title: string; setting: string; you: string; turns: ChatTurn[] };

export const GROUP_EXERCISE: ChatScenario = {
  id: "group-exercise",
  title: "Group exercise: the community fund",
  setting: "Assessment centre, 20 minutes. Your group of four must agree how to spend a £60,000 fund. Four community projects have asked for £90,000 between them: a youth club roof repair (£25,000), a community garden (£15,000), free coding classes for teenagers (£20,000) and a food bank van (£30,000). Assessors are watching how the group works, not only what it decides.",
  you: "You",
  turns: [
    {
      messages: [
        { who: "Priya", text: "Right, let's get going. Honestly I think the coding classes are the obvious winner, so shall we start there?" },
        { who: "Aisha", text: "We've only got 20 minutes and four projects. We should probably decide how we're deciding." },
      ],
      options: [
        { text: "Good point, Aisha. Can we agree three criteria first, such as need, number of people helped and cost, then score each project against them? I'll note them down.", reply: { who: "Aisha", text: "Yes, that works. Need, people helped and cost." }, scores: { Initiative: 2, Influence: 1, Collaboration: 1 }, note: "You offered a structure and a role, and checked the group agreed before starting." },
        { text: "Let's each say our top pick quickly, one at a time, so everyone's heard before we compare.", reply: { who: "Tom", text: "OK. Mine would be the roof." }, scores: { Listening: 2, Collaboration: 2 }, note: "You made sure everyone had a voice early, which assessors look for." },
        { text: "I agree with Priya. Coding classes first, then we can see what's left.", reply: { who: "Priya", text: "Great, so that's £20,000 gone already." }, scores: { Collaboration: 0, Influence: 0 }, note: "Agreeing quickly is friendly, but it let one view set the direction before the group had decided how to decide." },
      ],
    },
    {
      messages: [
        { who: "Aisha", text: "Tom, you've been quiet. Any thoughts?" },
        { who: "Tom", text: "Um. I'd worry about the roof. If it fails, the club has to close, and that's safety." },
        { who: "Priya", text: "The roof's a bit boring, to be fair." },
      ],
      options: [
        { text: "Thanks, Tom. Safety is a strong point. Priya, can we hear the full case for the roof before we compare it with the others?", reply: { who: "Priya", text: "Fine, go on then, Tom." }, scores: { Listening: 2, Collaboration: 1, Influence: 1 }, note: "You backed a quieter member's point and kept the discussion fair without taking sides on the answer." },
        { text: "We're short of time, so let's park that and move on to costs.", reply: { who: "Tom", text: "Oh. Okay." }, scores: { Initiative: 1, Listening: 0 }, note: "Moving on shows time awareness, but it can read as brushing off a contribution." },
        { text: "The roof does matter. I'd put it first for safety.", reply: { who: "Priya", text: "Hmm, but fewer people benefit." }, scores: { Influence: 1, Listening: 1 }, note: "You supported Tom, but jumped to a conclusion before the group had weighed the options." },
      ],
    },
    {
      messages: [
        { who: "Priya", text: "We're wasting time. I'll just decide: coding £20,000, van £30,000, garden £10,000. Done." },
        { who: "Aisha", text: "That doesn't give the roof anything, and the garden asked for £15,000." },
      ],
      options: [
        { text: "I can see you want to get moving, Priya, and that split does use the full £60,000. Can we check it against our three criteria and see whether the roof gets anything?", reply: { who: "Priya", text: "Okay, quickly then." }, scores: { Influence: 2, Collaboration: 1, Initiative: 1 }, note: "You acknowledged the pace, kept the group on its own agreed method and handled a dominant member without a confrontation." },
        { text: "Fine, go ahead. It's your plan.", reply: { who: "Priya", text: "Good." }, scores: { Collaboration: 0, Influence: 0 }, note: "Letting a dominant voice decide avoids conflict but gives the assessors nothing to see from you." },
        { text: "No, that's not fair. You can't just decide for everyone.", reply: { who: "Priya", text: "I'm only trying to save time!" }, scores: { Influence: 0, Collaboration: -1 }, note: "The concern was right, but a flat challenge tends to make the person defensive and the conflict louder." },
      ],
    },
    {
      messages: [
        { who: "Aisha", text: "If the van gets its full £30,000 we have £30,000 left. The roof alone is £25,000, coding £20,000, garden £15,000. It doesn't all fit." },
        { who: "Tom", text: "Could some of them take less than they asked for?" },
      ],
      options: [
        { text: "Tom's idea could work. Could we part-fund the larger ones and ask each project what a smaller grant would still achieve? Aisha, can you work out a split on that basis?", reply: { who: "Aisha", text: "Yes, give me a minute." }, scores: { Collaboration: 2, Listening: 1, Initiative: 1 }, note: "You built on a quieter member's suggestion and shared out the work." },
        { text: "Let's vote. Whichever three projects get the most votes get funded in full.", reply: { who: "Priya", text: "Quick. I like it." }, scores: { Initiative: 1, Influence: 1 }, note: "A vote is fast and clear, but it ignores Tom's idea and can leave the smallest project with nothing." },
        { text: "We can't please everyone. I think we should drop the garden.", reply: { who: "Aisha", text: "Why the garden though?" }, scores: { Influence: 1, Listening: 0 }, note: "Making a call can show decisiveness, but you gave no reasons and did not use the criteria the group had agreed." },
      ],
    },
    {
      messages: [
        { who: "Aisha", text: "Three minutes left. We've roughly got a split, but nobody's said who's presenting it." },
        { who: "Priya", text: "I'm happy to present." },
      ],
      options: [
        { text: "Thanks, Priya. Shall we each take one section so everyone presents? I'll summarise the decision and the reasons and note the trade-offs we made.", reply: { who: "Tom", text: "I can do the roof bit." }, scores: { Initiative: 2, Collaboration: 2, Influence: 1 }, note: "You shared the output so the group is seen as a team, and took the summary yourself." },
        { text: "Great, Priya presents. We'll leave it with you.", reply: { who: "Priya", text: "Brilliant." }, scores: { Collaboration: 1, Initiative: 0 }, note: "Simple, but you gave up a visible contribution at the point where the assessors expect a summary." },
        { text: "I'll present it, if that's okay. I've kept the notes.", reply: { who: "Priya", text: "Oh. Okay." }, scores: { Initiative: 1, Collaboration: 0, Listening: 0 }, note: "Initiative, but you took the whole task from someone who had offered, which can read as taking over." },
      ],
    },
  ],
};

export const TEAMCHAT: ChatScenario = {
  id: "teamchat",
  title: "Team chat: a busy afternoon",
  setting: "You are an apprentice in a small team at a services company. The afternoon is busy and several people are messaging you in the team chat at once. Choose what you would honestly send.",
  you: "You",
  turns: [
    {
      messages: [
        { who: "Jo", text: "Hey, something's come up. Any chance you can cover my 2pm client call? Just five minutes of updates." },
        { who: "You", text: "(You have a report due at 3.)" },
      ],
      options: [
        { text: "Happy to help, Jo. I have a 3pm deadline, so I can do the update but I can't stay on after. Can you send me the points you want covered?", reply: { who: "Jo", text: "Perfect, I'll send them now. Thank you!" }, scores: { Collaboration: 2, Initiative: 1, Influence: 1 }, note: "You helped, were open about your own limit and asked for what you needed." },
        { text: "Sure, no problem.", reply: { who: "Jo", text: "Thanks!" }, scores: { Collaboration: 1, Influence: 0 }, note: "Helpful, but with a deadline at 3 you took on a risk without saying so." },
        { text: "Sorry, I can't. I've got my own work.", reply: { who: "Jo", text: "No worries, I'll sort something." }, scores: { Collaboration: 0, Influence: 0 }, note: "Honest, but a flat no with no alternative gives your colleague nothing to work with." },
      ],
    },
    {
      messages: [
        { who: "Sam", text: "Quick one: Maya at the client has asked for an extra section in the report. Still due at 5. Can you take it?" },
      ],
      options: [
        { text: "I can, but with the call cover and the 3pm deadline, I'm worried about quality. Could we agree what the extra section needs to cover, and what could move to tomorrow if I'm short on time?", reply: { who: "Sam", text: "Good flag. Keep it to a page, and tell me by 4 if it's slipping." }, scores: { Influence: 2, Initiative: 1, Collaboration: 1 }, note: "You raised the pressure early and offered a way forward, which managers value much more than silence." },
        { text: "Yes, I'll get it done.", reply: { who: "Sam", text: "Great, thanks." }, scores: { Initiative: 1, Influence: 0 }, note: "Willing, but no mention of your other commitments sets you up to miss one of them." },
        { text: "That's too much for one afternoon. Can someone else do it?", reply: { who: "Sam", text: "Not really, everyone's busy." }, scores: { Influence: 0, Collaboration: 0 }, note: "A fair concern, but handed back without a proposal." },
      ],
    },
    {
      messages: [
        { who: "Maya (client)", text: "This is the third time the figures in your report haven't matched our own. We need this right by 5." },
      ],
      options: [
        { text: "I'm sorry about that, Maya. I'll check the sources against yours now and tell you what's different by 4pm, so you have time before 5.", reply: { who: "Maya (client)", text: "Thank you. That helps." }, scores: { Initiative: 2, Influence: 1, Listening: 1 }, note: "You apologised, took ownership and gave a time you could meet." },
        { text: "That's strange, it matched on our side. Perhaps your team changed the data?", reply: { who: "Maya (client)", text: "I'm not sure that's the point." }, scores: { Listening: 0, Influence: 0, Collaboration: 0 }, note: "Possibly true, but blaming the client before checking damages trust." },
        { text: "I'll fix it right away and it'll be correct this time.", reply: { who: "Maya (client)", text: "You said that last time." }, scores: { Initiative: 1, Listening: 0 }, note: "Quick, but you promised a result without knowing the cause." },
      ],
    },
    {
      messages: [
        { who: "Jo", text: "I looked at the report. I'd restructure the whole second section, but you've already written it." },
      ],
      options: [
        { text: "I'd be glad to hear why. Could you tell me what's not working in the second section? If it helps, we can change it, as long as we stay on time.", reply: { who: "Jo", text: "It's mostly the order. I can show you in two minutes." }, scores: { Listening: 2, Collaboration: 2, Influence: 1 }, note: "You invited the criticism, asked for the reason and kept the deadline in view." },
        { text: "It's fine as it is. We haven't got time to change it.", reply: { who: "Jo", text: "Okay." }, scores: { Influence: 0, Listening: -1 }, note: "A fair point on time, but dismissing it without hearing the idea closes off a possible improvement." },
        { text: "Sure, change whatever you like.", reply: { who: "Jo", text: "Okay, I'll rewrite it." }, scores: { Collaboration: 1, Initiative: 0 }, note: "Accommodating, but it hands over ownership of your own work without a conversation." },
      ],
    },
    {
      messages: [
        { who: "Sam", text: "The report went out on time. Today was hectic. Honestly, how do you think the team handled it, and what would you change?" },
      ],
      options: [
        { text: "We got it out, and Jo's help and the structure change made it better. What I'd change is that I'd have raised my workload earlier. Next time I'd say when I take on a second job at once. What did you notice?", reply: { who: "Sam", text: "Good self-awareness. I noticed that too." }, scores: { Listening: 1, Initiative: 2, Collaboration: 1, Influence: 1 }, note: "Specific credit to others, a concrete lesson and an invitation back." },
        { text: "It went fine, I think. Nothing I'd change.", reply: { who: "Sam", text: "Okay, good." }, scores: { Initiative: 0 }, note: "Safe, but a missed chance to show reflection." },
        { text: "Honestly, the team could be much better organised. Too many last-minute requests.", reply: { who: "Sam", text: "Hm. Fair, but that's a big thing to say." }, scores: { Influence: 1, Collaboration: 0 }, note: "Honest feedback is welcome, but without examples or a suggestion it lands as a complaint." },
      ],
    },
  ],
};

export const CHAT_SCENARIOS = [GROUP_EXERCISE, TEAMCHAT] as const;

/** The options of a turn in a fixed shuffled order (so the strongest answer is not always first), the same for the same seed. */
export const orderedOptions = (turn: ChatTurn, seed: number, index: number): ChatOption[] => rng(seed + index * 211).shuffle(turn.options);

/** The most each behaviour could score over a scenario, taking the best option on every turn. */
export function chatMax(s: ChatScenario): Record<ChatSkill, number> {
  const out = Object.fromEntries(CHAT_SKILLS.map((k) => [k, 0])) as Record<ChatSkill, number>;
  for (const t of s.turns) for (const k of CHAT_SKILLS) out[k] += Math.max(0, ...t.options.map((o) => o.scores[k] ?? 0));
  return out;
}

/** What the chosen options earned, per behaviour (never below zero). `picks[i]` is the index into the turn's own options. */
export function chatScore(s: ChatScenario, picks: number[]): Record<ChatSkill, number> {
  const out = Object.fromEntries(CHAT_SKILLS.map((k) => [k, 0])) as Record<ChatSkill, number>;
  s.turns.forEach((t, i) => {
    const o = t.options[picks[i]];
    if (o) for (const k of CHAT_SKILLS) out[k] += o.scores[k] ?? 0;
  });
  for (const k of CHAT_SKILLS) out[k] = Math.max(0, out[k]);
  return out;
}

// Emotion-recognition practice for the pymetrics "Faces" game (ten labels, some trials with a short situation) and the
// HireVue "E-motions" game (six basic emotions, over pictures). The real tests use photographs and neither publishes its
// stimuli, so ours are drawn faces made from a handful of expression settings. Close labels (anger or determination, fear
// or surprise) are hard to tell apart from a drawn face alone, which is why the situation trials carry a story.
// See docs/research/game-assessments.md for what each source says.
import { rng } from "@/lib/assess/rng";

export const FACE_LABELS = ["Anger", "Determination", "Disgust", "Fear", "Happiness", "Hope", "Pain", "Sadness", "Surprise", "Puzzlement"] as const;
export type FaceLabel = (typeof FACE_LABELS)[number];
export const BASIC_LABELS = ["Anger", "Disgust", "Fear", "Happiness", "Sadness", "Surprise"] as const;

/** How a drawn face is set: brow tilt (positive = inner ends down, angry; negative = inner ends up, worried), brow height, eye opening, mouth curve (positive = smile), mouth opening, one-sided skew, and two small extras. */
export type FaceParams = { tilt: number; lift: number; eye: number; curve: number; open: number; skew: number; wrinkle: boolean; tear: boolean };

export const FACE_SETTINGS: Record<FaceLabel, FaceParams> = {
  Anger: { tilt: 0.9, lift: -0.4, eye: 0.7, curve: -0.5, open: 0.1, skew: 0, wrinkle: false, tear: false },
  Determination: { tilt: 0.45, lift: -0.2, eye: 0.85, curve: -0.05, open: 0, skew: 0, wrinkle: false, tear: false },
  Disgust: { tilt: 0.35, lift: -0.1, eye: 0.6, curve: -0.6, open: 0.15, skew: 0.5, wrinkle: true, tear: false },
  Fear: { tilt: -0.7, lift: 0.7, eye: 1.3, curve: -0.2, open: 0.45, skew: 0, wrinkle: false, tear: false },
  Happiness: { tilt: 0, lift: 0.1, eye: 0.7, curve: 1, open: 0.25, skew: 0, wrinkle: false, tear: false },
  Hope: { tilt: -0.3, lift: 0.5, eye: 1.1, curve: 0.35, open: 0, skew: 0, wrinkle: false, tear: false },
  Pain: { tilt: -0.6, lift: -0.2, eye: 0.35, curve: -0.4, open: 0.55, skew: 0, wrinkle: true, tear: true },
  Sadness: { tilt: -0.8, lift: 0, eye: 0.8, curve: -0.65, open: 0, skew: 0, wrinkle: false, tear: true },
  Surprise: { tilt: 0, lift: 1, eye: 1.35, curve: 0, open: 0.9, skew: 0, wrinkle: false, tear: false },
  Puzzlement: { tilt: 0.2, lift: 0.3, eye: 0.95, curve: -0.15, open: 0, skew: 0.8, wrinkle: false, tear: false },
};

/** A short situation for each label, written so that it points to that feeling and not its neighbours. */
export const FACE_STORIES: Record<FaceLabel, string> = {
  Anger: "Someone has just deliberately knocked over the model they spent all week building, and laughed about it.",
  Determination: "They are two minutes from the end of a hard race, tired, and have decided they are not stopping.",
  Disgust: "They have just opened the fridge and found food that went off weeks ago.",
  Fear: "They are alone at night and have just heard the front door being tried from outside.",
  Happiness: "They have just been told they passed, with a grade better than they hoped for.",
  Hope: "They are waiting for the results to load, and think it might just have gone well.",
  Pain: "They have just trapped their finger in a car door.",
  Sadness: "They have just said goodbye to a close friend who is moving to the other side of the world.",
  Surprise: "They walked into their own home and everyone they know jumped out and shouted their name.",
  Puzzlement: "They have been handed a set of instructions that seem to contradict each other.",
};

export type FaceTrial = { label: FaceLabel; story: string | null; skin: number; hair: number; seconds: number };

const SKIN = 5;
const HAIR = 6;
export const FACES = { trials: 14, photoSeconds: 7, storySeconds: 30 } as const;

/** 14 trials for the Faces game: half the faces alone (7 seconds), half with a short situation (30 seconds), faces of different people. */
export function faceTrials(seed: number): FaceTrial[] {
  const r = rng(seed);
  const labels = r.shuffle([...FACE_LABELS, ...r.shuffle([...FACE_LABELS]).slice(0, FACES.trials - FACE_LABELS.length)]);
  return labels.map((label, i) => {
    const withStory = i % 2 === 1;
    return { label, story: withStory ? FACE_STORIES[label] : null, skin: r.int(0, SKIN - 1), hair: r.int(0, HAIR - 1), seconds: withStory ? FACES.storySeconds : FACES.photoSeconds };
  });
}

export const E_MOTIONS = { trials: 20, seconds: 8 } as const;
/** 20 faces for E-motions: the six basic emotions in a shuffled order, each shown three or four times, no immediate repeat. */
export function emotionTrials(seed: number): FaceTrial[] {
  const r = rng(seed + 77);
  const labels: FaceLabel[] = [];
  while (labels.length < E_MOTIONS.trials) for (const l of r.shuffle([...BASIC_LABELS])) if (labels.length < E_MOTIONS.trials && labels.at(-1) !== l) labels.push(l);
  return labels.map((label) => ({ label, story: null, skin: r.int(0, SKIN - 1), hair: r.int(0, HAIR - 1), seconds: E_MOTIONS.seconds }));
}

export const SKIN_TONES = ["#fcd9b6", "#f1c27d", "#e0ac69", "#c68642", "#8d5524"] as const;
export const HAIR_COLOURS = ["#2b2118", "#5a3825", "#8a5a2b", "#d9a441", "#a8a8a8", "#7a2e1d"] as const;

export function faceScore(trials: FaceTrial[], answers: (FaceLabel | null)[]) {
  const done = trials.map((t, i) => ({ t, a: answers[i] ?? null }));
  const withStory = done.filter((x) => x.t.story);
  const alone = done.filter((x) => !x.t.story);
  const ok = (xs: typeof done) => xs.filter((x) => x.a === x.t.label).length;
  return { correct: ok(done), total: done.length, storyCorrect: ok(withStory), storyTotal: withStory.length, aloneCorrect: ok(alone), aloneTotal: alone.length, unanswered: done.filter((x) => x.a === null).length };
}

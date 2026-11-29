// The practice games: what each one is, which task type it follows, and which providers are reported to use that style.
// Every game is an ORIGINAL practice version of a task type described publicly (prep sites, university careers services,
// provider help pages). None is a provider's own task, timing or scoring, and none predicts a real result.
import type { Confidence } from "@/lib/firms/types";
import { PROVIDERS, providersForText } from "@/lib/games/providers";

export const GAME_DISCLAIMER =
  "Independent practice in the style of game-based assessments. Not affiliated with or endorsed by any test provider or employer. Real assessments differ in design, timing and scoring, which providers do not publish, and a result here says nothing about how you would do in one.";

export type GameKind = "traits" | "ability";

export type Game = {
  id: string;
  name: string;
  tagline: string;
  kind: GameKind;
  minutes: number;
  /** What the task type is, in plain words. */
  about: string;
  /** How to play, shown before the start button. */
  how: string[];
  /** What prep sources say this style of task looks at. Reported, not confirmed. */
  looksAt: string[];
  /** Providers or employers this style is reported to appear with. */
  reportedWith: string[];
  confidence: Confidence;
  sources: string[];
  tips: string[];
  /** Open an existing replica test instead of a game page. */
  href?: string;
};

const OXFORD = "https://www.careers.ox.ac.uk/node/2281861";
const PAT = "https://www.practiceaptitudetests.com/testing-publishers/arctic-shores/";
const HV = "https://graduatesfirst.com/hirevue-practice-video-interviews-games";
const TJ = "https://targetjobs.co.uk/careers-advice/cvs-applications-and-tests/graduate-job-hunters-guide-game-based-assessment";

const PATENT = "https://patents.google.com/patent/US11030554B2/en";
const GAP_PYM = "https://www.gameassessmentprep.com/pymetrics";
const GAP_ARROWS = "https://www.gameassessmentprep.com/pymetrics/arrows";
const GAP_AS = "https://www.gameassessmentprep.com/arctic-shores";
const AS_GUIDE = "https://5339700.fs1.hubspotusercontent-na1.net/hubfs/5339700/Marketing%20files/Skill-enablers/Arctic_Shores_Skill%20Enablers%20Guide%202025_Digital.pdf";
const BART = "https://www.millisecond.com/library/v7/bart/bart/bart/bart.manual";
const EEFRT = "https://www.millisecond.com/library/v7/effortexpenditureforrewardtask/effortexpenditureforrewardtask/effortexpenditureforrewardtask.manual";
const TOL = "https://www.millisecond.com/library/v7/toweroflondon/toweroflondon/toweroflondon.manual";
const FLANKER = "https://www.millisecond.com/library/v7/flankertask/arrowflankertest/arrowflankertest_keyboard/arrowflankertest_keyboard/arrowflankertest_keyboard.manual";
const AON_DECK = "http://gbaworkshop.tntlab.org/wp-content/uploads/2019/08/Vendor-5-Siemsen.pdf";
const GAP_AON = "https://www.gameassessmentprep.com/aon";
const GAP_HV = "https://www.gameassessmentprep.com/hirevue";
const HV_AUDIT = "https://www.hirevue.com/wp-content/uploads/2021/04/hirevue-industry-organizational-psychology-audit-report-2021.pdf";

export const GAMES: Game[] = [
  {
    id: "balloon",
    name: "Balloon bank",
    tagline: "Pump for money, bank before it bursts",
    kind: "traits",
    minutes: 6,
    about: "A risk task based on the Balloon Analogue Risk Task. Each pump adds money to the balloon you are holding, but the balloon can burst on any pump and you lose what it held. You decide when to bank. There are three balloon colours, and each bursts in its own pattern, which you can learn.",
    how: ["Press Pump to add 5p to the balloon.", "Press Bank to keep the money. If the balloon bursts first, you lose that balloon's money.", "There are 39 balloons in three colours. There is no time limit.", "Watch the colours: they do not all burst at the same point."],
    looksAt: ["Appetite for risk and how it changes as you learn.", "Whether you adjust after a burst.", "Whether you learn that each colour behaves differently."],
    reportedWith: ["Arctic Shores (balloon task)", "Pymetrics / Harver (balloons)"],
    confidence: "multiple-candidate-reports",
    sources: [BART, PATENT, GAP_PYM, GAP_AS],
    tips: ["There is no single right number of pumps. Play the way you would really decide, and notice which colours burst early."],
  },
  {
    id: "cards",
    name: "Four decks",
    tagline: "Learn which decks are worth drawing from",
    kind: "traits",
    minutes: 5,
    about: "A learning-under-risk task. Four decks of cards each pay and cost different amounts, and you are not told which are better. You work it out as you go.",
    how: ["Pick a card from any of the four decks, 40 times.", "Each card pays a gain and sometimes a loss, shown after you pick.", "Your aim is to finish with as many points as you can."],
    looksAt: ["How quickly you learn from losses and gains.", "Whether you chase big wins or settle on steadier decks."],
    reportedWith: ["Pymetrics / Harver (card games)"],
    confidence: "multiple-candidate-reports",
    sources: [OXFORD],
    tips: ["Keep track of what each deck has done to your total so far, not only of the last card."],
  },
  {
    id: "tower",
    name: "Towers",
    tagline: "Rearrange the discs to match the target in as few moves as you can",
    kind: "ability",
    minutes: 4,
    about: "A planning task based on the Tower of London. Five coloured discs sit on three pegs. Rearrange them until your board matches the target board, moving one top disc at a time. Eight puzzles get harder, and the fewest possible moves is shown for each.",
    how: ["Choose a peg to lift its top disc, then choose where to put it.", "Make your board match the target board shown beside it.", "Any number of discs can sit on a peg. Only the top disc can move.", "Eight puzzles, from 2 moves up to 7."],
    looksAt: ["Planning ahead before you act.", "How long you think before the first move.", "How you handle a plan that stops working."],
    reportedWith: ["Pymetrics / Harver (towers)"],
    confidence: "multiple-candidate-reports",
    sources: [PATENT, TOL, GAP_PYM],
    tips: ["Work out the whole route before your first move. Extra moves usually mean a plan that had to be undone."],
  },
  {
    id: "digit-span",
    name: "Digit span",
    tagline: "Remember a growing string of digits",
    kind: "ability",
    minutes: 4,
    about: "A short-term memory task. Digits flash up one at a time and you type them back in the same order. The string gets longer when you get one right.",
    how: ["Watch the digits appear one by one.", "Type them back in order, then press Check.", "The game ends after two wrong answers."],
    looksAt: ["Working memory: how much you can hold in mind at once."],
    reportedWith: ["Pymetrics / Harver (digits)", "HireVue games (Digitspan)", "Santander (reported HireVue-style games)"],
    confidence: "multiple-candidate-reports",
    sources: [OXFORD, HV],
    tips: ["Group digits into chunks (for example 3 then 4) rather than holding each one separately."],
  },
  {
    id: "flashback",
    name: "Flashback",
    tagline: "Is this the same shape as the one 1, 2 or 3 back?",
    kind: "ability",
    minutes: 3,
    about: "An N-back working-memory task. Shapes appear one at a time and you say whether the current shape matches the one a set number of steps back. It starts at 1 back, then moves to 2 back, then 3 back.",
    how: ["Shapes appear one at a time.", "Press Same if it matches the shape N back, Different if it does not.", "The level rises from 1 back to 2 back to 3 back. Count back only from the current level's shapes.", "It runs for 3 minutes."],
    looksAt: ["Working memory: holding and updating what you have just seen.", "Keeping up as the demand rises."],
    reportedWith: ["HireVue games (Flashback)", "Santander (reported HireVue-style games)", "BAE Systems (reported shape-matching game)"],
    confidence: "multiple-candidate-reports",
    sources: [HV, HV_AUDIT, TJ],
    tips: ["Say each shape's name quietly as it appears and keep a running list of the last three. Accuracy matters more than speed."],
  },
  {
    id: "stop",
    name: "Stop",
    tagline: "Press for the red circle, hold back for the green",
    kind: "ability",
    minutes: 3,
    about: "A go / no-go reaction and restraint task. Circles flash one at a time. Press as fast as you can for a red circle, and do nothing when a green one appears.",
    how: ["Wait for a circle.", "Press Space (or the button) as fast as you can for a red circle.", "Do not press for a green circle.", "There are 120 circles, each shown briefly."],
    looksAt: ["Reaction speed and the ability to hold back when a response is wrong.", "Impulse control."],
    reportedWith: ["Pymetrics / Harver (Stop)", "HireVue games (Pulse, a go / no-go task)"],
    confidence: "multiple-candidate-reports",
    sources: [HV_AUDIT, GAP_PYM, PATENT],
    tips: ["Pressing early counts against you, and so does pressing for the wrong colour. Stay ready but wait for what you see."],
  },
  {
    id: "sequence",
    name: "Block sequence",
    tagline: "Repeat the order the tiles lit up",
    kind: "ability",
    minutes: 4,
    about: "A visual memory task. Tiles light up in order and you tap them back in the same order. The sequence gets longer when you get one right.",
    how: ["Watch the tiles light up.", "Tap them in the same order.", "The game ends after two wrong answers."],
    looksAt: ["Visual and spatial working memory."],
    reportedWith: ["Arctic Shores (memory sequences, reported)"],
    confidence: "multiple-candidate-reports",
    sources: [PAT, TJ],
    tips: ["Look for a path or shape the sequence makes, and try to say it to yourself as you watch."],
  },
  {
    id: "keypress",
    name: "Keypress",
    tagline: "Press when told, wait when told",
    kind: "traits",
    minutes: 2,
    about: "A speed and instruction-following task. You are told when to press as fast as you can and when to wait.",
    how: ["When it says Press, press Space (or the button) as fast as you can.", "When it says Wait, stop.", "It changes between the two, five times."],
    looksAt: ["Speed, consistency, and following a changing instruction."],
    reportedWith: ["Pymetrics / Harver (keypresses)"],
    confidence: "multiple-candidate-reports",
    sources: [OXFORD],
    tips: ["Pressing during Wait is what the task is checking. Watch the cue, not your finger."],
  },
  {
    id: "money-exchange-1",
    name: "Money Exchange 1",
    tagline: "How much do you trust a computer partner?",
    kind: "traits",
    minutes: 3,
    about: "A trust game. Each round you have 10 and decide how much to send to a partner. What you send is tripled, and the partner decides how much to send back, if anything.",
    how: ["Each round you get 10. Send as much or as little as you like. What you send is tripled.", "Your partner decides how much to send back.", "There are 10 rounds."],
    looksAt: ["Trust, and whether you adjust to how your partner behaves."],
    reportedWith: ["Pymetrics / Harver (Money Exchange 1)"],
    confidence: "multiple-candidate-reports",
    sources: [PATENT, GAP_PYM],
    tips: ["There is no correct amount to send. Choose what you would honestly do, and notice whether your partner's behaviour changes it."],
  },
  {
    id: "money-exchange-2",
    name: "Money Exchange 2",
    tagline: "Fairness: split money with a computer partner",
    kind: "traits",
    minutes: 3,
    about: "A fairness game in two kinds of round. Sometimes your partner offers you a share of 10 and you accept or reject it. Sometimes you offer a share and your partner decides. A rejection leaves both of you with nothing.",
    how: ["Odd rounds: your partner offers you a share of 10. Accept to keep it, or reject so you both get nothing.", "Even rounds: you offer your partner a share of 10. If they reject it you both get nothing.", "There are 10 rounds."],
    looksAt: ["Fairness, generosity, and what you do when an offer feels unfair."],
    reportedWith: ["Pymetrics / Harver (Money Exchange 2)"],
    confidence: "multiple-candidate-reports",
    sources: [PATENT, GAP_PYM],
    tips: ["There is no rule for rejecting or offering. Choose what you would honestly do."],
  },
  {
    id: "stroop",
    name: "Colour words",
    tagline: "Say the colour of the ink, not the word",
    kind: "ability",
    minutes: 3,
    about: "An attention task. A colour word appears in coloured ink and sometimes the two disagree. Choose the colour of the ink.",
    how: ["A word appears, such as the word RED in blue ink.", "Choose the colour of the ink (here, blue), ignoring what the word says.", "Use the buttons, or keys 1 to 4. There are 40 words."],
    looksAt: ["Attention and the ability to ignore a distracting cue."],
    reportedWith: ["A standard attention task found in many cognitive batteries; not reported for a named employer"],
    confidence: "inferred",
    sources: [TJ],
    tips: ["Slow slightly on the words where the ink and word disagree. Accuracy matters more than speed."],
  },
  {
    id: "arrows",
    name: "Arrows",
    tagline: "The colour of the set tells you which arrows to follow",
    kind: "ability",
    minutes: 3,
    about: "An attention and rule-switching task based on the flanker task. Five arrows appear. In a blue or black set, answer the direction of the middle arrow. In a red set, answer the direction of the side arrows. The arrows sometimes point different ways.",
    how: ["Five arrows appear together.", "Blue or black set: press the direction of the middle arrow.", "Red set: press the direction of the side arrows.", "Use the Left and Right arrow keys, or the buttons. There are 90 sets."],
    looksAt: ["Selective attention, cognitive flexibility and processing speed."],
    reportedWith: ["Pymetrics / Harver (Arrows)"],
    confidence: "multiple-candidate-reports",
    sources: [GAP_ARROWS, FLANKER, PATENT],
    tips: ["Look at the colour first, then at the arrows. Errors on red sets usually mean the middle-arrow habit carried over."],
  },
  {
    id: "direction",
    name: "Direction",
    tagline: "Follow the middle arrow, ignore the rest",
    kind: "ability",
    minutes: 3,
    about: "A speed and focus task. A row of arrows appears. Press Q if the middle arrow points left and P if it points right, whatever the surrounding arrows do.",
    how: ["A row of arrows appears.", "Press Q if the middle arrow points left, P if it points right.", "The arrows around it often point the other way. Ignore them.", "There are 80 rounds."],
    looksAt: ["Focus and resistance to distraction at speed."],
    reportedWith: ["Arctic Shores (Direction)"],
    confidence: "multiple-candidate-reports",
    sources: [GAP_AS, FLANKER],
    tips: ["Fix your eyes on the middle arrow. Slowing slightly on the conflicting rounds costs less than errors."],
  },
  {
    id: "tickets",
    name: "Tickets",
    tagline: "Where the ticket sits tells you what to judge",
    kind: "ability",
    minutes: 3,
    about: "A task-switching game. A ticket with a number and a shape appears at the top or bottom of the screen. At the top, judge the number. At the bottom, judge the shape. Reminders disappear after the first few tickets.",
    how: ["Top of the screen: is the number low (1 to 4, press Q) or high (6 to 9, press P)?", "Bottom of the screen: does the shape have no corners (Q) or corners (P)?", "The reminders go after 12 tickets. There are 80."],
    looksAt: ["How well you switch between two rules, and how much switching slows you down."],
    reportedWith: ["Arctic Shores (Tickets)"],
    confidence: "multiple-candidate-reports",
    sources: [GAP_AS],
    tips: ["Decide which rule applies from where the ticket is before you look at it, not after."],
  },
  {
    id: "security",
    name: "Security",
    tagline: "Stop the dial on the highlighted number",
    kind: "ability",
    minutes: 3,
    about: "A timing and precision task. A pointer sweeps round a lock. Stop it on the highlighted number. Open four locks in a row: a miss sends you back to the first, and each lock turns faster.",
    how: ["A pointer sweeps round the dial.", "Press Space to stop it. It has to be on the highlighted number.", "Open four locks in a row. One miss and you start again.", "You have 14 presses in all."],
    looksAt: ["Precision, patience and control under rising speed."],
    reportedWith: ["Arctic Shores (Security)"],
    confidence: "multiple-candidate-reports",
    sources: [AS_GUIDE, GAP_AS],
    tips: ["Wait for the pointer to come round rather than chasing it. Press slightly before it reaches the number."],
  },
  {
    id: "easy-or-hard",
    name: "Easy or Hard",
    tagline: "How much effort will you spend for how big a reward?",
    kind: "traits",
    minutes: 4,
    about: "An effort-for-reward choice based on the Effort Expenditure for Rewards Task. Each round you choose an easy task that always pays a little, or a hard task that pays more but only sometimes. Then you press Space as fast as you can to do it.",
    how: ["Each round shows the easy task (30 presses, always pays £1.00) and the hard task (100 presses, pays more, with a stated chance).", "Choose one, then press Space repeatedly to finish it before time runs out.", "There are 10 rounds."],
    looksAt: ["Willingness to spend effort for reward, and how that changes with the size and odds of the reward."],
    reportedWith: ["Pymetrics / Harver (Easy or Hard)"],
    confidence: "multiple-candidate-reports",
    sources: [EEFRT, PATENT, GAP_PYM],
    tips: ["There is no correct number of hard tasks. A tired hand is part of the real task, so keep your pace steady."],
  },
  {
    id: "lengths",
    name: "Lengths",
    tagline: "Short mouth or long mouth? Points are paid unevenly",
    kind: "traits",
    minutes: 3,
    about: "A reward-learning task. A cartoon face has a mouth that is either a little shorter or a little longer. Pick which. Points are paid for right answers, but one of the two answers pays more often than the other.",
    how: ["A face appears briefly with a short or long mouth.", "Press the Left arrow for short or the Right arrow for long.", "Right answers sometimes earn a point. There are 60 faces."],
    looksAt: ["How much your choices are pulled by reward, as against what you actually see."],
    reportedWith: ["Pymetrics / Harver (Lengths)"],
    confidence: "single-report",
    sources: [PATENT, GAP_PYM],
    tips: ["The difference in the mouths is small. Answer what you see, and notice whether the points start to steer you."],
  },
  {
    id: "numerosity",
    name: "Numerosity",
    tagline: "Pick the two numbers that make the target",
    kind: "ability",
    minutes: 3,
    about: "A mental-arithmetic game. Each round shows a target and an operation. Pick the two numbers that reach the target. It starts with addition and moves through subtraction and multiplication to division, getting harder as you get things right.",
    how: ["A target and an operation are shown, such as A × B = 24.", "Pick the two numbers from the eight shown that make it work.", "A right answer raises the level and a wrong one lowers it. You have 15 seconds a round and 3 minutes in all."],
    looksAt: ["Numerical comprehension and speed under a clock."],
    reportedWith: ["HireVue games (Numerosity)"],
    confidence: "multiple-candidate-reports",
    sources: [GAP_HV, HV_AUDIT],
    tips: ["Scan for the pair rather than testing every number. For division, look for the numbers that divide exactly."],
  },
  {
    id: "digit-challenge",
    name: "Digit challenge",
    tagline: "Fill the gaps so the equation comes out right",
    kind: "ability",
    minutes: 4,
    about: "An equation game in the style of Aon's digitChallenge. An equation has two to four gaps and a result. Fill the gaps with different digits from 1 to 9 so it comes out. More than one fill can be right. Each solved equation makes the next one harder.",
    how: ["Tap digits to fill the gaps in order. Each digit can be used once in an equation.", "Multiplication is done before addition and subtraction.", "Press Check, or Enter. There are 4 minutes."],
    looksAt: ["Basic numerical comprehension and trial-and-adjust reasoning."],
    reportedWith: ["Aon smartPredict (digitChallenge)"],
    confidence: "multiple-candidate-reports",
    sources: [AON_DECK, GAP_AON],
    tips: ["Put the largest digit where it does the most work, usually in a multiplication, then adjust the rest."],
  },
  {
    id: "grid-challenge",
    name: "Grid challenge",
    tagline: "Remember the cells while answering symmetry questions",
    kind: "ability",
    minutes: 4,
    about: "A working-memory game in the style of Aon's gridChallenge. Cells light up one at a time. After each, you answer a question about whether a pattern is symmetric. Then you tap the cells back in the order they lit up.",
    how: ["A cell lights up on a 4 by 4 grid.", "Say whether the pattern shown is a left-to-right mirror image.", "After the last one, tap the cells in the order they lit up.", "Six tasks, from 2 cells up to 5."],
    looksAt: ["Working memory under distraction."],
    reportedWith: ["Aon smartPredict (gridChallenge)"],
    confidence: "multiple-candidate-reports",
    sources: [AON_DECK, GAP_AON],
    tips: ["Link the cells into a path or a shape as they appear, and keep answering the symmetry questions rather than skipping them."],
  },
  {
    id: "faces",
    name: "Faces",
    tagline: "Which emotion is it? Some faces come with a situation",
    kind: "ability",
    minutes: 4,
    about: "An emotion-recognition task in the style of the pymetrics Faces game. A face appears and you choose which of ten emotion words fits. Some faces come with a short situation, and the situation tells you more than the face. Our faces are drawn, not photographs.",
    how: ["A face appears. Choose the emotion word that fits.", "Half the faces come with a short situation. Use it: it separates close pairs such as anger and determination.", "There are 14 faces. Faces alone have 7 seconds, faces with a situation have 30."],
    looksAt: ["Reading emotion from a face and from context."],
    reportedWith: ["Pymetrics / Harver (Faces)"],
    confidence: "single-report",
    sources: [GAP_PYM, PATENT],
    tips: ["Where there is a situation, trust it over the face. Look at the brows and mouth together, not one alone."],
  },
  {
    id: "e-motions",
    name: "E-motions",
    tagline: "Pick the emotion the face is showing",
    kind: "ability",
    minutes: 3,
    about: "An emotion-recognition game in the style of HireVue's E-motions: a series of faces, each showing one of six basic emotions. Our faces are drawn, where the real game uses pictures and video.",
    how: ["A face appears.", "Choose which of the six emotions it shows.", "There are 20 faces, 8 seconds each."],
    looksAt: ["Recognising basic emotions from facial expression (empathy)."],
    reportedWith: ["HireVue games (E-motions)"],
    confidence: "multiple-candidate-reports",
    sources: [HV_AUDIT, GAP_HV],
    tips: ["Check the brows first, then the mouth. Fear and surprise both have wide eyes: fear has the brows pulled together."],
  },
  {
    id: "shapedance",
    name: "Shapedance",
    tagline: "Find every card with the target pattern, however it is turned",
    kind: "ability",
    minutes: 3,
    about: "A spatial-matching game in the style of HireVue's Shapedance. A target pattern is shown with a set of cards. Pick every card that is the same pattern, even when it is turned, then press Compare. Later levels add more cards and make them spin.",
    how: ["Study the target pattern.", "Click every card that is the same pattern turned a quarter, half or three-quarter turn.", "Press Compare. A right answer raises the level and a wrong one lowers it. You have 3 minutes."],
    looksAt: ["Spatial perception, working memory and processing speed."],
    reportedWith: ["HireVue games (Shapedance)"],
    confidence: "multiple-candidate-reports",
    sources: [HV_AUDIT, GAP_HV],
    tips: ["Pick one filled square of the target and track where it lands on each card, rather than comparing whole patterns."],
  },
  {
    id: "pathfinder",
    name: "Pathfinder",
    tagline: "Turn the tiles to join the route",
    kind: "ability",
    minutes: 5,
    about: "A routing puzzle in the style of HireVue's Pathfinder. Tiles show path pieces. Turn them so they make one unbroken route from the start arrow on the left to the marker on the right.",
    how: ["Click a tile to turn it a quarter turn.", "Join the arrow on the left to the marker on the right with one unbroken route.", "The board gets bigger as you solve routes. You have 5 minutes."],
    looksAt: ["Planning and visual problem-solving."],
    reportedWith: ["HireVue games (Pathfinder)"],
    confidence: "multiple-candidate-reports",
    sources: [HV_AUDIT, GAP_HV],
    tips: ["Start with tiles that have distinctive shapes, such as corners and the two ends, and work inwards."],
  },
  {
    id: "puzzlepicture",
    name: "Puzzlepicture",
    tagline: "Remember the picture, then rebuild it",
    kind: "ability",
    minutes: 3,
    about: "A visual-memory game in the style of HireVue's Puzzlepicture. A picture made of nine pieces is shown briefly. The pieces are then scattered and you put each back where it was.",
    how: ["Study the picture. You have 6 seconds.", "The pieces are scattered. Choose a piece, then a space to put it in.", "Choose a placed piece to take it back. Two pictures."],
    looksAt: ["Visual memory and spatial reconstruction."],
    reportedWith: ["HireVue games (Puzzlepicture), reported for some employers"],
    confidence: "multiple-candidate-reports",
    sources: [HV_AUDIT, GAP_HV],
    tips: ["Group the pieces while you study: by row, by colour, or by a path through the picture."],
  },
  {
    id: "singularity",
    name: "Singularity",
    tagline: "Find the one that is different",
    kind: "ability",
    minutes: 3,
    about: "An odd-one-out game in the style of HireVue's Singularity. A set of shapes is shown, all the same but one. Click the odd one. Later levels use quieter differences, such as a small turn or a close colour.",
    how: ["A set of shapes appears.", "Click the one that differs from the rest, in shape, colour or turn.", "A right answer raises the level and a wrong one lowers it. You have 3 minutes."],
    looksAt: ["Visual attention and discrimination."],
    reportedWith: ["HireVue games (Singularity)"],
    confidence: "single-report",
    sources: [HV_AUDIT, GAP_HV],
    tips: ["Scan in rows rather than jumping around, and compare each shape with its neighbour."],
  },
  {
    id: "motion",
    name: "Motion",
    tagline: "Slide the blocks so the ball can reach the exit",
    kind: "ability",
    minutes: 6,
    about: "A sliding-block planning puzzle in the style of Aon's motionChallenge. Slide the blocks out of the way so the ball can roll to the exit on the right, in as few slides as you can. Boards get harder as you solve them.",
    how: ["Choose a block. Blocks slide only along their length.", "Use the buttons or the arrow keys to slide it one square at a time.", "Get the ball to the exit on the right. The fewest possible slides is shown. You have 6 minutes."],
    looksAt: ["Complex planning ahead."],
    reportedWith: ["Aon smartPredict (motionChallenge)"],
    confidence: "multiple-candidate-reports",
    sources: [AON_DECK, GAP_AON],
    tips: ["Work backwards from the ball: what is blocking it, and what is blocking that?"],
  },
  {
    id: "order",
    name: "Order",
    tagline: "Work out the rules and build the fourth frame",
    kind: "ability",
    minutes: 8,
    about: "A pattern-reasoning task in the style of Arctic Shores' Order. Three frames show a shape that changes by rules. Work out each rule, then build the fourth frame by choosing its colour, size, turn and place.",
    how: ["Look at how the shape changes from frame to frame.", "Build the fourth frame by choosing each feature.", "Some features stay the same, and some change by the same step each time. Eight items."],
    looksAt: ["Inductive reasoning: spotting the rules in a pattern."],
    reportedWith: ["Arctic Shores (Order)"],
    confidence: "single-report",
    sources: [GAP_AS],
    tips: ["Check one feature at a time across the three frames, and write down the step for each."],
  },
  {
    id: "token-search",
    name: "Token search",
    tagline: "Find every token without opening a box twice",
    kind: "ability",
    minutes: 5,
    about: "A spatial working-memory task in the style of Arctic Shores' Token Search. Tokens are hidden in boxes one at a time. Find each one, and never open a box that has already held a token. Three lives.",
    how: ["Open boxes to find the hidden token.", "After you find one, another is hidden in a box that has not yet held one.", "Opening a box that already held a token loses a life. Five levels, with more boxes each time. No time limit."],
    looksAt: ["Spatial working memory and search strategy."],
    reportedWith: ["Arctic Shores (Token Search)"],
    confidence: "single-report",
    sources: [GAP_AS],
    tips: ["Search in a fixed order, such as left to right, and remember which boxes have already held a token."],
  },
  {
    id: "balance",
    name: "Balance",
    tagline: "Work out what each shape weighs, then balance the scales",
    kind: "ability",
    minutes: 8,
    about: "A reasoning task in the style of Arctic Shores' Balance. Two reference scales balance. Use them to work out what each shape weighs, then balance a third scale using shapes of your choice.",
    how: ["Read the two reference scales. Each shows two groups of shapes that weigh the same.", "Work out how the shapes compare in weight.", "Build the right-hand side of the last scale so it balances. Six scales."],
    looksAt: ["Logical and quantitative reasoning from incomplete information."],
    reportedWith: ["Arctic Shores (Balance)"],
    confidence: "single-report",
    sources: [GAP_AS],
    tips: ["Express every shape in circles, the lightest. Then total the scale you have to match."],
  },
  {
    id: "switch",
    name: "Switch puzzles",
    tagline: "Work out which switch reorders the shapes",
    kind: "ability",
    minutes: 6,
    about: "A reasoning game: find the code that turns a row of shapes into another order. This is the existing Switch replica.",
    how: ["Open the Switch replica test."],
    looksAt: ["Reasoning under time pressure."],
    reportedWith: ["Aon switchChallenge"],
    confidence: "multiple-candidate-reports",
    sources: ["https://www.gameassessmentprep.com/game-based-assessments"],
    tips: ["See the replica test page for the timing and format."],
    href: "/tests/switch-challenge",
  },
];

export const getGame = (id: string) => GAMES.find((g) => g.id === id);
export const PLAYABLE = GAMES.filter((g) => !g.href);

/**
 * The games that match a stage described by free text (its name, provider and format), through the providers it names.
 * A stage must actually mention a game-based assessment, so ordinary test and interview stages get none.
 */
export function gamesForText(text: string): Game[] {
  const out: Game[] = [];
  for (const p of providersForText(text))
    for (const id of p.gameIds) {
      const g = getGame(id);
      if (g && !out.some((o) => o.id === g.id)) out.push(g);
    }
  return out.slice(0, 6);
}

/** The providers whose practice includes this game. */
export const providersForGame = (gameId: string) => PROVIDERS.filter((p) => p.gameIds.includes(gameId));

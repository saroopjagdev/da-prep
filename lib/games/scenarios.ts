// More scripted scenarios for the chat engine (lib/games/chat.ts), used by mock employer processes: a second group exercise
// for variety, and a role-play (assessment centres at Cisco, NatWest and PwC are reported to include one). Same marking: four
// behaviours, no pass mark, nothing here is any employer's own exercise.
import { GROUP_EXERCISE, type ChatScenario } from "@/lib/games/chat";

export const GROUP_OPEN_DAY: ChatScenario = {
  id: "group-open-day",
  title: "Group exercise: the open day",
  setting: "Assessment centre, 20 minutes. Your group of four must plan a school open day for 200 visitors with a budget of £2,000. You need to agree four activities, a rough timetable and who runs each one. Assessors are watching how the group works, not only what it decides.",
  you: "You",
  turns: [
    {
      messages: [
        { who: "Sam", text: "Easy. We book the sports hall and a food stall, and that's most of it. Shall we move on to the timetable?" },
        { who: "Maya", text: "Hang on, shouldn't we decide what the day is for first? Who is coming, and what do we want them to leave thinking?" },
      ],
      options: [
        { text: "Maya's right to ask. Can we agree the aim in one sentence, then choose activities that fit it? I'll note it down so we can check back.", reply: { who: "Maya", text: "Yes. Something like: visitors see what the school is really like." }, scores: { Initiative: 2, Collaboration: 1, Influence: 1 }, note: "You gave the group a way to decide and took on a visible role." },
        { text: "Let's each give one thing we want visitors to leave thinking, then pick activities that match.", reply: { who: "Leo", text: "I'd say they should feel welcome." }, scores: { Listening: 2, Collaboration: 2 }, note: "You drew every voice in before deciding anything." },
        { text: "I think Sam's plan is fine. We're short of time, so let's just go with it.", reply: { who: "Sam", text: "Great, thanks." }, scores: { Collaboration: 0, Influence: 0 }, note: "Moving quickly is useful, but you skipped the question that would have stopped the group wasting time later." },
      ],
    },
    {
      messages: [
        { who: "Leo", text: "Um, sorry. I was thinking about parking. Two hundred visitors is a lot of cars." },
        { who: "Sam", text: "That's the school's problem, not ours." },
      ],
      options: [
        { text: "Thanks, Leo. Parking could affect the whole day. Sam, can we spend two minutes on it? Leo, what would you suggest?", reply: { who: "Leo", text: "Maybe a drop-off point and a map on the invitation." }, scores: { Listening: 2, Collaboration: 1, Influence: 1 }, note: "You took a quieter member's point seriously and kept the group on it without a row." },
        { text: "Good point, but we have a lot to cover. Let's note parking and come back if there's time.", reply: { who: "Leo", text: "Okay." }, scores: { Initiative: 1, Listening: 0 }, note: "Noting it keeps pace, but the point was set aside before anyone weighed it." },
        { text: "I agree with Sam. We should stick to the activities.", reply: { who: "Leo", text: "Right. Sorry." }, scores: { Collaboration: 0, Listening: -1 }, note: "A useful point was dropped, and the person who raised it was left feeling they should not have spoken." },
      ],
    },
    {
      messages: [
        { who: "Sam", text: "Spend £1,200 on the stage show. It's what people will remember." },
        { who: "Maya", text: "That's more than half the budget for one thing. The workshops are what tell visitors about the school." },
      ],
      options: [
        { text: "It sounds like you both want visitors to remember the day, but disagree on what does that. Could we split the budget and see whether £700 for the show and £800 for workshops covers both?", reply: { who: "Sam", text: "Hmm. If the show is shorter, maybe." }, scores: { Influence: 2, Collaboration: 2 }, note: "You found the common ground between two strong views and proposed something concrete." },
        { text: "Let's vote on it.", reply: { who: "Maya", text: "Fine, but I think that's rushing it." }, scores: { Initiative: 1, Influence: 0 }, note: "A vote is quick but can leave the losing side feeling unheard when a middle way exists." },
        { text: "I'll stay out of it, you two sort it out.", reply: { who: "Sam", text: "Okay, then it's £1,200." }, scores: { Collaboration: 0, Influence: 0 }, note: "Staying neutral hid your contribution at the point where the group most needed someone to step in." },
      ],
    },
    {
      messages: [{ who: "Leo", text: "We've got eight minutes left and no timetable yet." }],
      options: [
        { text: "Let me draft one now and you can all tell me what to change. 10 to 11 arrivals and welcome, 11 to 1 workshops, 1 to 2 lunch and show. Does that work?", reply: { who: "Maya", text: "Move lunch earlier, but yes, that works." }, scores: { Initiative: 2, Influence: 1, Collaboration: 1 }, note: "You acted on the time pressure with something the group could react to." },
        { text: "Let's each take one part of the day and say when it should run.", reply: { who: "Sam", text: "I'll do the stage show." }, scores: { Collaboration: 2, Initiative: 1 }, note: "You shared the work, which also builds the timetable quickly." },
        { text: "We should probably just wait and see if the assessors give us more time.", reply: { who: "Leo", text: "I don't think they will." }, scores: { Initiative: 0 }, note: "Waiting does not help when the clock is the problem." },
      ],
    },
    {
      messages: [{ who: "Maya", text: "Two minutes. Has anyone written down what we've decided?" }],
      options: [
        { text: "I have notes: the aim, four activities, the budget split and the timetable. Shall I read them back so we can check they are right, then we agree who presents each part?", reply: { who: "Sam", text: "Yes please." }, scores: { Initiative: 2, Collaboration: 2, Listening: 1 }, note: "You recorded the decisions, checked them with the group and shared out the presenting." },
        { text: "I haven't, sorry. Could someone write it up quickly?", reply: { who: "Maya", text: "I'll try." }, scores: { Collaboration: 1, Initiative: 0 }, note: "Honest, but you handed the job on at the moment it mattered." },
        { text: "I'll present all of it, it's easier if one person does it.", reply: { who: "Leo", text: "Oh. Okay." }, scores: { Initiative: 1, Collaboration: 0, Listening: 0 }, note: "Taking charge is visible, but taking the whole presentation leaves little room for the others." },
      ],
    },
  ],
};

export const ROLE_PLAY: ChatScenario = {
  id: "role-play-complaint",
  title: "Role-play: an unhappy customer",
  setting: "Assessment centre role-play, 10 minutes. You work in customer support. A customer, Ms Patel, has contacted you because her order is five days late and she needed it for an event at the weekend. You do not yet know why it is late. The assessor is playing Ms Patel. Choose what you would say.",
  you: "You",
  turns: [
    {
      messages: [{ who: "Ms Patel", text: "This is ridiculous. I ordered a week ago and I've heard nothing. I needed this for Saturday." }],
      options: [
        { text: "I'm sorry, Ms Patel. That's frustrating, especially with Saturday coming. Let me look at your order now. Can I have your order number?", reply: { who: "Ms Patel", text: "It's 48213. Please hurry." }, scores: { Listening: 2, Initiative: 1, Collaboration: 1 }, note: "You acknowledged how she feels, then moved straight to action." },
        { text: "I understand. Delays do happen sometimes, and we are quite busy at the moment.", reply: { who: "Ms Patel", text: "That's not my problem." }, scores: { Listening: 0, Influence: 0 }, note: "Explaining the company's side before the customer feels heard tends to make things worse." },
        { text: "Can you calm down so I can help?", reply: { who: "Ms Patel", text: "Don't tell me to calm down." }, scores: { Listening: -1, Collaboration: -1 }, note: "Telling someone to calm down rarely does, and it can read as dismissive." },
      ],
    },
    {
      messages: [{ who: "Ms Patel", text: "Well? What's happened to it?" }, { who: "You", text: "(You see the order was held at the depot because of an address check, and it has now been cleared.)" }],
      options: [
        { text: "It was held for an address check, which has now cleared. It should leave the depot today. I'll confirm the delivery date shortly and tell you if anything changes.", reply: { who: "Ms Patel", text: "Today? So will it be here by Saturday?" }, scores: { Influence: 2, Initiative: 1, Listening: 1 }, note: "You gave the cause, what is happening now, and a promise you can keep." },
        { text: "It'll definitely be there by Saturday, don't worry.", reply: { who: "Ms Patel", text: "You promise?" }, scores: { Initiative: 1, Influence: 0 }, note: "Reassuring, but you promised something you do not know you can deliver." },
        { text: "It's not our fault, the depot held it.", reply: { who: "Ms Patel", text: "I don't care whose fault it is." }, scores: { Influence: 0, Collaboration: 0, Listening: 0 }, note: "Passing blame does not help the customer, who only wants to know what happens next." },
      ],
    },
    {
      messages: [{ who: "Ms Patel", text: "If it doesn't arrive by Saturday, it's useless to me. What are you going to do about it?" }],
      options: [
        { text: "If it isn't with you by Friday evening, I'll arrange a refund or a replacement for collection, whichever you prefer. I'll check the tracking tomorrow morning and email you what it says. Does that help?", reply: { who: "Ms Patel", text: "That's more like it." }, scores: { Initiative: 2, Influence: 1, Collaboration: 1 }, note: "You gave her a clear backup plan and a specific next step you will own." },
        { text: "I'll pass it to my manager and they will call you back.", reply: { who: "Ms Patel", text: "When?" }, scores: { Collaboration: 1, Initiative: 0 }, note: "Escalating can be right, but without a time it leaves the customer waiting." },
        { text: "There's nothing more I can do until it arrives.", reply: { who: "Ms Patel", text: "That's not good enough." }, scores: { Initiative: 0, Influence: 0 }, note: "Being honest about limits is fine, but you offered no alternative." },
      ],
    },
    {
      messages: [{ who: "Ms Patel", text: "And I want some compensation for this mess." }],
      options: [
        { text: "I can see why. I can offer free delivery on your next order, and I'll ask my manager whether we can do more given how late this was. I'll tell you their answer by tomorrow.", reply: { who: "Ms Patel", text: "Alright, thank you." }, scores: { Influence: 2, Collaboration: 1, Initiative: 1 }, note: "You offered what you could, were honest about what you could not decide, and set a time." },
        { text: "I can give you a 50% refund right now.", reply: { who: "Ms Patel", text: "Great." }, scores: { Initiative: 1, Collaboration: 0, Influence: 0 }, note: "Quick, but you offered something that may be beyond your authority." },
        { text: "We don't offer compensation for delays.", reply: { who: "Ms Patel", text: "Then I'll take my business elsewhere." }, scores: { Influence: 0, Listening: 0 }, note: "A flat refusal ends the conversation without trying to keep the customer." },
      ],
    },
    {
      messages: [{ who: "Ms Patel", text: "Okay. Is there anything else you need from me?" }],
      options: [
        { text: "Thank you for your patience, Ms Patel. To recap: your order is with the courier today, I'll email you the tracking update tomorrow morning, and if it hasn't arrived by Friday evening I'll arrange a refund or replacement. Is that right?", reply: { who: "Ms Patel", text: "Yes, that's right. Thanks." }, scores: { Initiative: 2, Listening: 1, Collaboration: 1 }, note: "You checked what was agreed, in plain words, before ending the call." },
        { text: "No, that's everything. Have a good day.", reply: { who: "Ms Patel", text: "Bye." }, scores: { Initiative: 0 }, note: "Polite, but you did not repeat what was agreed, so any misunderstanding stays hidden." },
        { text: "Just please don't call again if it arrives.", reply: { who: "Ms Patel", text: "Excuse me?" }, scores: { Listening: -1, Collaboration: -1 }, note: "This undoes the goodwill you had built." },
      ],
    },
  ],
};

/** The scenarios a mock employer process can use for a group exercise or a role-play. */
export const MOCK_SCENARIOS: ChatScenario[] = [GROUP_EXERCISE, GROUP_OPEN_DAY, ROLE_PLAY];
export const GROUP_SCENARIO_IDS = [GROUP_EXERCISE.id, GROUP_OPEN_DAY.id] as const;
export const getScenario = (id: string) => MOCK_SCENARIOS.find((x) => x.id === id);

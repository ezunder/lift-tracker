import { MUSCLES } from './muscles.ts';

/** Instructions to paste into Claude, ChatGPT or a similar tool. Its answer is read by parsePasted in exerciseUpdate.ts. */
export const AI_PROMPT = `I use a workout app called Lift Tracker. Please turn the exercise or exercises on the web page I give you into text the app can read.

Reply with ONE code block of valid JSON and nothing else, in this format:

{
  "app": "lift-tracker",
  "kind": "exercise-update",
  "version": 1,
  "exercises": [
    {
      "name": "Goblet Squat",
      "set": {
        "muscleGroup": "Quads",
        "measure": "reps",
        "usesWeight": true,
        "defaultReps": [12, 12, 12],
        "primaryMuscles": ["quads"],
        "secondaryMuscles": ["glutes", "hamstrings"],
        "instructions": "1. First step.\\n2. Second step.",
        "tips": "1. First tip.\\n2. Second tip.",
        "url": "Page title https://example.com/page",
        "youtubeUrl": "",
        "furtherReading": ""
      }
    }
  ]
}

Rules:
- "measure" is "reps", or "seconds" for holds such as a plank.
- "usesWeight" is false for bodyweight exercises.
- "defaultReps" has one number per set: reps, or seconds for holds.
- "muscleGroup" is one short name, such as Chest, Back, Shoulders, Biceps, Triceps, Forearms, Quads, Hamstrings, Calves or Core.
- For muscles, use only these words: ${MUSCLES.map((m) => m.id).join(', ')}.
- Write short, clear steps and tips in your own words. Don't copy the page's sentences.
- Use \\n for a new line inside text, and straight double quotes around it.
- "url" has one link per line, with a title first. Put the page I gave you there.
- "furtherReading" is only for academic journal articles the page links to, one per line, with a title first.
- "youtubeUrl" is one YouTube link. Use only a link that is on the page. Never make up a link.
- Leave a detail as "" if the page doesn't cover it. Don't guess.
- If you can't open the page, don't write the JSON. Ask me to paste its text instead.

Here is the page:
`;

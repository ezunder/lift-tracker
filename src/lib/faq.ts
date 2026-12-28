export interface Question {
  id: string;
  question: string;
  /** HTML written here, never user text. A button with data-question opens another question. */
  answer: string;
}

export const FAQ: { title: string; questions: Question[] }[] = [
  {
    title: `Start here`,
    questions: [
      {
        id: 'what',
        question: `What does this app do?`,
        answer: `<p>Lift Tracker is an exercise database and workout logger for your phone. It walks you through each exercise while you record your sets.</p>
<h4>During a workout</h4><ul>
<li>See a chart of your previous work for each exercise.</li>
<li>Log weight and reps for each set. Some exercises will log seconds instead of reps for holds like a plank.</li>
<li>Write a note, such as "left shoulder pain", and see it the next time you do that exercise.</li>
<li>Skip, reorder or add exercises as you go.</li>
<li>Scroll down for each exercise’s description: muscle groups worked, pictures, video, instructions, tips and links.</li></ul>
<h4>Between workouts</h4><ul>
<li>Browse your exercises and see which muscles each one works.</li>
<li>Look back through your history for each exercise.</li>
<li>Edit your history to fix mistakes.</li>
<li>Create and edit your own exercises and routines.</li>
<li>Save backups, and import or export spreadsheets.</li></ul>
<p>Once installed, it works without an internet connection. Only videos and web links need one.</p>`,
      },
      {
        id: 'what-not',
        question: `What doesn’t this app do?`,
        answer: `<h4>Left out on purpose</h4><ul>
<li><b>No coaching or set progressions.</b> You decide when to add weight, change reps or take a break.</li>
<li><b>No notifications or reminders on your phone.</b> You are in charge of when you exercise.</li>
<li><b>No ads, tracking or social features.</b></li>
<li><b>No calories, meals or body measurements.</b> It tracks exercise only.</li></ul>
<h4>Not there now, but could be added</h4><ul>
<li><b>Focus on weightlifting.</b> The app could be expanded to better deal with other exercises like running, swimming, sports, etc.</li>
<li><b>No account and no cloud.</b> Your data stays on your phone, so you make your own backups, and phones don’t sync with each other. Implementing account login for syncing would have added additional complexity and potential security issues. Automatically synced backups would be nice, so this may be added as an option in the future.</li>
<li>A link to Apple Health, Health Connect or a watch</li>
<li>A rest timer</li></ul>
<p>Missing something you want? See <button type="button" data-question="bigger">How can I make bigger changes to the app?</button></p>`,
      },
      {
        id: 'start',
        question: `How do I get started?`,
        answer: `<p><b>1. Install the app.</b> Do this before adding anything, because on an iPhone the installed app keeps its data separate from Safari.</p><ul>
<li><b>iPhone:</b> open the app’s web page in Safari, tap Share, then <b>Add to Home Screen</b>.</li>
<li><b>Android:</b> open it in Chrome, tap the ⋮ menu, then <b>Add to Home screen</b> or <b>Install app</b>.</li></ul>
<p><b>2. Add your exercises.</b> The app starts empty. Import a spreadsheet, restore a backup file, or make your own in <b>Settings › Exercises</b>. See <button type="button" data-question="exercises">How do I add or change exercises?</button></p>
<p><b>3. Make a routine</b> in <b>Settings › Routines</b>, if your file didn’t include any. Then tap it on the home screen to start.</p>`,
      },
    ],
  },
  {
    title: `Using the app`,
    questions: [
      {
        id: 'log',
        question: `How do I log a workout?`,
        answer: `<ol><li>Tap a routine on the home screen. For a single exercise, tap <b>Browse Exercises</b>, choose one, then tap <b>Start this exercise</b>.</li>
<li>Your numbers from last time are already filled in. Change them with − and +, or tap a number to type.</li>
<li>Use <b>+ Set</b> or <b>− Set</b> to change how many sets you do. <b>Same weight</b> copies one weight to every set.</li>
<li>Tap <b>Done and next</b> to save and move on.</li></ol>
<p>To skip, reorder or add exercises, tap <b>Up next · edit</b>. If you close the app partway through, tap <b>Resume</b> on the home screen to carry on.</p>
<h4>Notes</h4>
<p>Tap <b>Add note</b> to write something down about an exercise. It’s saved right away, even if you then skip the exercise. Next time you do it, the note shows at the top:</p><ul>
<li><b>Keep</b> shows it again next time.</li>
<li><b>Dismiss</b> stops showing it. The note stays in your history.</li></ul>
<p>Each note is a pink diamond on the chart. Tap one to read it.</p>
<p class="tip">If you enter 0 reps for every set, the exercise counts as not done. It stays in your history, but the chart leaves it out.</p>`,
      },
      {
        id: 'fix',
        question: `How do I fix a mistake in my history?`,
        answer: `<p>Tap <b>History</b>, choose the exercise, then tap the workout you want to change. You can correct the numbers, change or add a note, or delete the entry. To bring back a note you dismissed, tick <b>Remind me next time</b>.</p>
<p>Still in the workout? Tap <b>‹ Previous</b> to go back an exercise.</p>`,
      },
      {
        id: 'routines',
        question: `How do I change my routines?`,
        answer: `<ul><li><b>Create or edit:</b> go to <b>Settings › Routines</b>. A new routine can start as a copy of another one.</li>
<li><b>Choose what’s on the home screen:</b> go to <b>Settings › Home Screen</b>. The rest stay under <b>Other Routines</b>.</li>
<li><b>Change only today’s workout:</b> tap <b>Up next · edit</b> during the workout. Your saved routine stays the same.</li></ul>`,
      },
      {
        id: 'look',
        question: `Can I change how the app looks?`,
        answer: `<p>Yes, in <b>Settings › Appearance</b>:</p><ul>
<li>Light or dark theme</li><li>A male or female muscle diagram</li><li>The color of each set in the workout history diagram</li>
<li>Pounds or kilograms, and how much − and + change the weight</li><li>Whether the screen stays on during workouts</li>
<li>Victory pictures, shown when you finish a routine</li></ul>`,
      },
    ],
  },
  {
    title: `Exercises and pictures`,
    questions: [
      {
        id: 'exercises',
        question: `How do I add or change exercises?`,
        answer: `<p>There are three ways. The first is best for small changes, and the others are faster for many exercises.</p>
<h4>1. Edit in the app</h4>
<p>Go to <b>Settings › Exercises</b>. Tap an exercise to change it, or <b>+ New</b> to add one. You can edit everything: name, muscles, reps, photos, instructions, tips, video and links.</p>
<h4>2. Use a spreadsheet</h4>
<ol><li>In <b>Settings › Data</b>, export your exercises, or tap <b>Get a blank template</b>. The template explains each column.</li>
<li>Edit the file in Excel or Google Sheets. Give each exercise its own row.</li>
<li>Import it in the same place. You’ll see what will change before anything is saved.</li></ol>
<p class="tip">Exercises are matched by name. An existing one takes all its details from the file, so an empty cell clears that detail. A changed name adds a new exercise.</p>
<h4>3. Ask an AI tool to do it</h4>
<p>Found an exercise you like on a web page? Claude, ChatGPT and similar tools can turn it into an exercise for this app.</p>
<ol><li>In <b>Settings › Data</b>, tap <b>Copy instructions for AI</b>.</li>
<li>Paste them into your AI tool, followed by the page’s link or text.</li>
<li>Copy its whole answer, paste it into the box in <b>Settings › Data</b> and tap <b>Check the answer</b>. You’ll see what will change before anything is saved.</li></ol>
<p class="tip">Check the result before you use it. AI tools make mistakes, and some can’t open links. If yours can’t, paste the text.</p>`,
      },
      {
        id: 'pictures',
        question: `Why are there no exercise pictures?`,
        answer: `<p>Many good exercise pictures are copyrighted, and everything stored with this app on GitHub is public. So the app comes without them, and you add pictures yourself.</p><ul>
<li><b>One exercise:</b> go to <b>Settings › Exercises</b>, open it and tap <b>+ Add photos</b>.</li>
<li><b>Many at once:</b> open a picture pack, a single file full of pictures, in <b>Settings › Appearance</b>.</li></ul>
<p>Your pictures stay on your phone. If you use copyrighted ones, keep them, and any packs you make from them, for your own use.</p>`,
      },
    ],
  },
  {
    title: `Your data`,
    questions: [
      {
        id: 'private',
        question: `Where is my data, and is it private?`,
        answer: `<p>Your exercises, workouts and pictures are stored only on your phone. The app never sends them anywhere.</p>
<p>The app itself is downloaded from GitHub, and videos play from YouTube, so those companies can see those requests, as with any website. They can’t see your workouts.</p>
<p>Because your phone has the only copy, <b>deleting the app or clearing your browser’s data can erase everything</b>. Save backups.</p>`,
      },
      {
        id: 'backup',
        question: `How do I back up, or move to a new phone?`,
        answer: `<p>Go to <b>Settings › Data</b>.</p><ul>
<li><b>Save backup file</b> covers your exercises, routines, history and settings, but not pictures.</li>
<li><b>Full backup (with pictures)</b> includes everything. Use this one to change phones.</li></ul>
<p>Keep the file somewhere other than your phone, such as iCloud or Google Drive.</p>
<p><b>On the new phone:</b> install the app, then tap <b>Restore a backup file instead</b> on its first screen. This works between iPhone and Android too.</p>
<p class="tip">The app also makes automatic backups after workouts. They’re handy for undoing a mistake, but they’re on the same phone, so they won’t help if you lose it.</p>`,
      },
    ],
  },
  {
    title: `Behind the app`,
    questions: [
      {
        id: 'created',
        question: `How was this app created?`,
        answer: `<p>This app was built by “vibe coding”: describing what it should do in plain English while Claude, Anthropic’s AI, wrote the code. Each version was tried out, changed and tried again.</p>
<h4>What kind of app is it?</h4>
<p>It’s a progressive web app (PWA): a website you can install on your phone and use offline. That’s why it isn’t in an app store, and why one version works on both iPhone and Android.</p>
<h4>iPhone and Android</h4><ul>
<li>The app is the same on both. Only the install steps differ: Safari on iPhone, Chrome on Android.</li>
<li>Each phone keeps its own data.</li></ul>
<h4>Where does it live?</h4>
<p>The code is public on <a href="https://github.com/ezunder/lift-tracker" target="_blank" rel="noopener noreferrer">GitHub</a>, which also hosts the app for free. It has an MIT license, so anyone can use, change and share it.</p>
<h4>For the technically curious</h4>
<p>It’s written in TypeScript with Svelte and built with Vite. Data is stored in the browser’s own database (IndexedDB). The muscle figures are adapted from an open-source project, react-native-body-highlighter.</p>`,
      },
      {
        id: 'bigger',
        question: `How can I make bigger changes to the app?`,
        answer: `<p>Make your own version. The app’s MIT license allows it, as long as you keep the license file. You don’t need to know how to code, but you’ll need a free GitHub account and an AI coding tool such as Claude Code.</p>
<ol><li>Open the project on <a href="https://github.com/ezunder/lift-tracker" target="_blank" rel="noopener noreferrer">GitHub</a> and tap <b>Fork</b> to make your own copy. Keep the name <b>lift-tracker</b>, because the app’s web address depends on it.</li>
<li>In your copy, open <b>Settings › Pages</b> and set the source to <b>GitHub Actions</b>. If GitHub asks, turn on workflows in the <b>Actions</b> tab.</li>
<li>Open your copy in your AI coding tool and describe the change you want.</li>
<li>Try it on your computer, then push it to GitHub. Your version gets its own web address, ready to install.</li></ol>
<p class="tip">Your version is a separate app with its own data. To bring your workouts over, save a backup in this one and restore it in yours. Never put backups, personal data or copyrighted pictures in your GitHub copy, because it’s public.</p>`,
      },
    ],
  },
  {
    title: `Troubleshooting`,
    questions: [
      {
        id: 'update',
        question: `How do I get the latest version?`,
        answer: `<p>When an update is ready, the home screen shows <b>A new version is ready</b>. Tap <b>Update</b>. Your data stays as it is, and it never updates in the middle of a workout.</p>
<p>If you’re expecting an update and don’t see it, connect to the internet, close the app fully and open it again.</p>`,
      },
      {
        id: 'trouble',
        question: `Something isn’t working. What can I try?`,
        answer: `<ul><li><b>A video won’t play:</b> check your connection, or tap <b>Open in YouTube</b>.</li>
<li><b>A routine skips an exercise:</b> it may be hidden. Check it in <b>Settings › Exercises</b>.</li>
<li><b>I can’t delete an exercise:</b> ones with history can only be hidden, so your history isn’t lost.</li>
<li><b>The app is acting oddly:</b> close it fully and open it again. If that doesn’t help, save a backup before trying anything else, and don’t delete the app without one.</li></ul>`,
      },
    ],
  },
];

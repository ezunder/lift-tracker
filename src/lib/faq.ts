export interface Question {
  id: string;
  question: string;
  /** HTML written here, never user text. A button with data-question goes to another question, or a group of them. */
  answer: string;
  /** Only for people using the Samsung Internet browser. */
  samsungOnly?: boolean;
}

export const FAQ: { id: string; title: string; intro?: string; questions: Question[] }[] = [
  {
    id: 'start-here',
    title: `Start here`,
    questions: [
      {
        id: 'what',
        question: `What does this app do?`,
        answer: `<p>Lift Tracker is an exercise database and workout logger for your phone. It walks you through each exercise while you record your sets.</p>
<h4>During a workout</h4><ul>
<li>See a chart of your previous work for each exercise.</li>
<li>Log weight and reps for each set. Holds, like a plank, use seconds instead of reps.</li>
<li>Write a note, such as "left shoulder pain", and see it the next time you do that exercise.</li>
<li>Skip, reorder or add exercises as you go.</li>
<li>Scroll down for each exercise’s description: muscle groups worked, pictures, video, instructions, tips, links and further reading.</li></ul>
<h4>Between workouts</h4><ul>
<li>Browse your exercises and see which muscles each one works.</li>
<li>Look back through your history for each exercise, and fix mistakes.</li>
<li>Create and edit your own exercises and routines.</li>
<li>Save backups, and import or export spreadsheets.</li></ul>
<p>Once installed, it works without an internet connection. Only videos and web links need one.</p>`,
      },
      {
        id: 'start',
        question: `How do I get started?`,
        answer: `<p><b>1. Install the app.</b> Do this before adding anything, because on an iPhone the installed app keeps its data separate from Safari.</p><ul>
<li><b>iPhone:</b> open the app’s web page in Safari, tap <svg class="lines" viewBox="0 0 24 24" role="img" aria-label="the three lines"><path d="M3.5 6.4h17M3.5 12h17M3.5 17.6h11.3"/></svg> at the left of the address bar, then <b>Share</b>, then <b>Add to Home Screen</b>. Older iPhones have <b>⋯</b> or the Share button instead.</li>
<li><b>Android:</b> open it in Chrome and tap <b>Install</b>. If you don’t see that button, tap the ⋮ menu, then <svg class="lines" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4.2H5a2 2 0 0 0-2 2V15a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1.2M7.5 20h9M17.4 3.4v7.4M13.7 7.3l3.7 3.6 3.7-3.6"/></svg> <b>Install and create shortcut</b>, then <b>Install</b>. Some phones say <b>Add to Home screen</b> or <b>Install app</b> instead.</li></ul>
<p>Then open <b>Lift Tracker</b> from your home screen.</p>
<p>Having trouble? See <button type="button" data-question="install-trouble">The app won’t install. What can I try?</button></p>
<p><b>2. Add your exercises.</b> Tap <b>Start with basic exercises</b> for six exercises and a Full Body routine, all ready to use. If you installed from a friend’s setup link, you’ll see <b>Download Everything</b> instead, for their exercises, pictures and routines. Or open a file: exercises from a friend, a backup from another phone, or an Excel spreadsheet. Later, add your own in <b>Browse Exercises</b>. See <button type="button" data-question="exercises">How do I add or change exercises?</button></p>
<p><b>3. Make your own routines.</b> Tap <b>Browse Routines</b>, then <b>+ New</b>. Give it a name, such as Back and Biceps or Leg Day, add exercises in the order you want, and tap <b>Save</b>. To start it, tap it on the home screen.</p>
<p>Prefer not to use routines? You can also do exercises one at a time. See <button type="button" data-question="log">How do I log a workout?</button></p>`,
      },
      {
        id: 'what-not',
        question: `What doesn’t this app do?`,
        answer: `<h4>Left out on purpose</h4><ul>
<li><b>No coaching or set progressions.</b> You decide when to add weight, change reps or take a break. For general tips, see <button type="button" data-question="workout-advice">Workout advice</button> on this page.</li>
<li><b>No notifications or reminders on your phone.</b> You are in charge of when you exercise.</li>
<li><b>No ads, tracking or social features.</b></li>
<li><b>No calories, meals or body measurements.</b> It tracks exercise only.</li></ul>
<h4>Not there now, but could be added</h4><ul>
<li><b>Other activities.</b> The app is built for weightlifting. It could be expanded to better handle running, swimming and other activities.</li>
<li><b>Accounts and syncing.</b> Your data stays on your phone, so you make your own backups. Automatic online backups may be added later.</li>
<li><b>Health apps and watches.</b> It doesn’t connect to Apple Health, Health Connect or a watch.</li>
<li><b>A rest timer.</b></li></ul>
<p>Missing something you want? See <button type="button" data-question="bigger">How can I make bigger changes to the app?</button></p>`,
      },
    ],
  },
  {
    id: 'using-the-app',
    title: `Using the app`,
    questions: [
      {
        id: 'log',
        question: `How do I log a workout?`,
        answer: `<h4>Start</h4><ul>
<li><b>Routine:</b> tap it on the home screen.</li>
<li><b>Single exercise:</b> tap <b>Browse Exercises</b>, choose one, then tap <b>Start this exercise</b>.</li></ul>
<h4>For each exercise</h4>
<ol><li>Your numbers from last time are already filled in. Change them with − and +, or tap a number to type.</li>
<li>Use <b>+ Set</b> or <b>− Set</b> to change how many sets you do. <b>Same weight</b> copies one weight to every set.</li>
<li>Tap <b>Done and next</b> to save and move on.</li></ol>
<h4>Change it as you go</h4><ul>
<li><b>Skip, reorder or add exercises:</b> tap <b>Up Next - Edit</b>. If you started a single exercise, tap <b>+ Add exercise</b> at the top.</li>
<li><b>End early:</b> tap <b>‹ End workout</b>. The exercises you finished are saved.</li>
<li><b>Closed the app partway through?</b> Tap <b>Resume</b> on the home screen to carry on.</li></ul>
<p>To write something down about an exercise, tap <b>+ Note</b>. See <button type="button" data-question="notes">How do notes work?</button></p>
<p class="tip">Didn’t do an exercise? Skip it, or enter 0 reps for every set. With zeros, it stays in your history, but the chart leaves it out.</p>`,
      },
      {
        id: 'notes',
        question: `How do notes work?`,
        answer: `<p>A note is a message to yourself about one exercise. You see it again the next time you do that exercise.</p>
<h4>Good things to write down</h4><ul>
<li>Aches and pains: "Left shoulder pain on the last set."</li>
<li>Plans: "Ready to try 15 lb."</li>
<li>Setup: "Bench two notches up."</li></ul>
<h4>Write a note</h4>
<p>During a workout, tap <b>+ Note</b> under your sets, then choose:</p><ul>
<li><b>Save note</b> to stay on the exercise and log your sets as usual.</li>
<li><b>Save and skip exercise</b> to keep the note and move on.</li></ul>
<p>The note is saved right away, even if you end the workout early. To change it, tap <b>Edit</b> next to it.</p>
<h4>Next time you do the exercise</h4>
<p>Your note shows at the top, with its date:</p><ul>
<li><b>Keep</b> shows it again next time.</li>
<li><b>Dismiss</b> stops showing it. If you tap it by accident, tap <b>Undo</b>.</li></ul>
<p>Dismissing a note doesn’t delete it. It stays in your history and on the chart.</p>
<h4>Find or change old notes</h4><ul>
<li><b>On the chart:</b> each note is a pink diamond along the bottom. Tap one to read it.</li>
<li><b>In History:</b> choose the exercise, then tap a workout to add, change or erase its note. <b>Remind me next time</b> turns its reminder on or off.</li></ul>
<p class="tip">Notes are included in backups and in exported history. Keep that in mind before sharing those files.</p>`,
      },
      {
        id: 'chart',
        question: `How do I read the history chart?`,
        answer: `<p>You’ll see it during a workout, and in <b>History</b> when you choose an exercise.</p><ul>
<li><b>Each dot is one set.</b> Its color shows which set it was, using the key under the chart.</li>
<li><b>The line</b> follows your average for each workout.</li>
<li><b>Pink diamonds</b> are notes.</li>
<li><b>Tap the chart</b> to see the numbers for that day.</li>
<li><b>The buttons above it</b> change how far back it goes.</li></ul>
<h4>Two kinds of view</h4><ul>
<li><b>Last 10</b> shows the last 10 times you did the exercise, evenly spaced, with the date under each one. A pink diamond between two dates is a note from a day you skipped it.</li>
<li><b>1M, 3M, 1Y and All</b> show a timeline, so you can see the gaps between workouts. M is months and Y is years.</li></ul>
<h4>Choose your own</h4>
<p>In <b>Settings › Appearance</b>, under <b>Chart views</b>, pick up to five views and star the one that opens first.</p>
<p class="tip">Only seeing one color? Sets with the same weight land on the same spot, so the first set covers the others.</p>`,
      },
      {
        id: 'fix',
        question: `How do I see or fix my history?`,
        answer: `<h4>See your history</h4>
<p>Tap <b>History</b> on the home screen, then choose an exercise to see its chart and every workout. To find one faster, search by name, or sort by muscle group, A–Z or most recent.</p>
<h4>Fix a mistake</h4>
<p>Tap the workout you want to change. You can correct the numbers, change its note, or delete the entry.</p>
<p>Still in the workout? Tap <b>← Previous</b> to go back an exercise. If you’re doing just one exercise, that button isn’t there, so fix it in <b>History</b> afterward.</p>
<h4>Add one you forgot</h4>
<p>In <b>History</b>, choose the exercise and tap <b>+ Add past entry</b>, then set the date and time. If you’ve never logged that exercise, tap <b>+ Add</b> at the top of <b>History</b> instead.</p>
<h4>Make your own charts</h4>
<p>In <b>Settings › Data</b>, open <b>Spreadsheets</b> and tap <b>Export workout log (CSV)</b>. It saves a file with one row per set, which you can open in Google Sheets or Excel.</p>`,
      },
      {
        id: 'routines',
        question: `How do I make or change routines?`,
        answer: `<ul><li><b>Create:</b> tap <b>Browse Routines</b> on the home screen, then <b>+ New</b>. It can start as a copy of another one.</li>
<li><b>See what’s in each one:</b> tap <b>Browse Routines</b>, then choose one from the list, tap the arrows, or swipe left or right. Tap an exercise to view its details.</li>
<li><b>Edit:</b> choose it in <b>Browse Routines</b>, then tap <b>Edit Routine</b>.</li>
<li><b>Delete:</b> tap <b>Edit Routine</b>, then <b>Delete routine</b> at the bottom. Past workouts stay in your history.</li>
<li><b>Choose what’s on the home screen:</b> in <b>Settings › Routines</b>, check the ones you want. The rest stay under <b>Other Routines</b>.</li>
<li><b>Change their order:</b> in <b>Settings › Routines</b>, drag a routine up or down by the three lines on its right.</li>
<li><b>Change only today’s workout:</b> tap <b>Up Next - Edit</b> during the workout. Your saved routine stays the same.</li></ul>`,
      },
      {
        id: 'look',
        question: `Can I change how the app looks?`,
        answer: `<p>Yes, in <b>Settings › Appearance</b>:</p><ul>
<li>Light or dark theme, or matching your phone</li><li>Male or female muscle diagrams and exercise pictures</li><li>The color of each set on history charts</li><li>The views above each history chart</li>
<li>Pounds or kilograms, and how much − and + change the weight</li><li>Whether the screen stays on during workouts</li><li>Whether you can zoom in with two fingers</li>
<li>End-of-workout pictures: one is shown at random when you finish a routine. Tap <b>Add pictures</b> to use your own.</li></ul>`,
      },
    ],
  },
  {
    id: 'exercises-and-pictures',
    title: `Exercises and pictures`,
    questions: [
      {
        id: 'exercises',
        question: `How do I add or change exercises?`,
        answer: `<p>There are four ways. The first is best for small changes, and the others are faster for many exercises.</p>
<h4>1. Edit in the app</h4>
<p>On the home screen, tap <b>Browse Exercises</b>. To change an exercise, choose it, tap <b>View Details</b>, then <b>Edit</b>. To add one, tap <b>+ New</b>. You can edit everything: name, muscles, reps, photos, instructions, tips, video, links and further reading.</p>
<p>In <b>View Details</b>, swipe left or right for the next exercise, or tap the name to pick from a list.</p>
<p><b>To delete one,</b> tap <b>Edit</b>, then <b>Delete exercise</b> at the bottom. If you’ve logged it before, you’ll see <b>Hide exercise</b> instead, so your history isn’t lost. To bring it back, tick <b>Show hidden</b> in <b>Browse Exercises</b> (it includes a number, such as “Show 3 hidden”), then edit it and tap <b>Unhide exercise</b>.</p>
<h4>2. Get them from a friend</h4>
<p><b>With a setup link:</b> if you don’t have the app yet, open the link and install from there. If you do, copy the link, and in <b>Settings › Data</b>, open <b>Exercises from a friend</b>, paste it and tap <b>Download Everything</b>. This only adds what your phone doesn’t have yet.</p>
<p><b>With a file:</b> in <b>Settings › Data</b>, open <b>Exercises from a friend</b> and tap <b>Open update file</b>. You’ll see what will change first. If you already have an exercise with the same name, the file’s details replace yours. Your history and routines stay as they are.</p>
<h4>3. Use a spreadsheet</h4>
<ol><li>In <b>Settings › Data</b>, open <b>Spreadsheets</b>. Export your exercises, or tap <b>Get a blank template</b>. The template explains each column.</li>
<li>Edit the file in Excel or Google Sheets. Give each exercise its own row.</li>
<li>Import it in the same place. You’ll see what will change before anything is saved.</li></ol>
<p class="tip">Exercises are matched by name. An existing one takes all its details from the file, so an empty cell clears that detail. A changed name adds a new exercise.</p>
<h4>4. Ask an AI tool to do it</h4>
<p>Found an exercise you like on a web page? Claude, ChatGPT and similar tools can turn it into an exercise for this app.</p>
<ol><li>In <b>Settings › Data</b>, open <b>Add exercises with AI</b> and tap <b>Copy instructions for AI</b>.</li>
<li>Paste them into your AI tool, followed by the page’s link or text.</li>
<li>Copy its whole answer, paste it into the box in <b>Settings › Data</b> and tap <b>Check the answer</b>. You’ll see what will change before anything is saved.</li></ol>
<p class="tip">Check the result before you use it. AI tools make mistakes, and some can’t open links. If yours can’t, paste the text.</p>`,
      },
      {
        id: 'pictures',
        question: `Where do exercise pictures come from?`,
        answer: `<p>The six basic exercises come with pictures, and so do exercises from a friend’s setup link. You can add your own to any exercise.</p><ul>
<li><b>One exercise:</b> choose it in <b>Browse Exercises</b>, tap <b>View Details</b>, then <b>Edit</b>, then <b>+ Add photos</b>.</li>
<li><b>Many at once:</b> open a picture pack, a single file full of pictures, in <b>Settings › Appearance</b>.</li></ul>
<p>Some exercises have both a male and a female picture. <b>Settings › Appearance › Male or female</b> chooses which one you see. Photos you add yourself always show.</p>
<h4>Save your pictures to a file</h4>
<p>In <b>Settings › Appearance</b>, under <b>Picture packs</b>, tap <b>Save a pack</b>. This puts all your exercise and end-of-workout pictures in one file, so you can keep a copy or open it on another phone. Do this after adding pictures, because the regular backup file doesn’t include them.</p>
<p>Your pictures stay on your phone unless you save or share them.</p>
<h4>Credits for the basic exercises</h4><ul>
<li><a href="https://commons.wikimedia.org/wiki/File:Dumbbell-bench-press-1.png" target="_blank" rel="noopener noreferrer">Bench Press</a>, <a href="https://commons.wikimedia.org/wiki/File:Dumbbell-lateral-raises-2.png" target="_blank" rel="noopener noreferrer">Lateral Raise</a>, <a href="https://commons.wikimedia.org/wiki/File:Biceps_curl_with_dumbbell_1.svg" target="_blank" rel="noopener noreferrer">Standing Curl</a>, <a href="https://commons.wikimedia.org/wiki/File:Triceps_kickback_with_dumbbell_1.svg" target="_blank" rel="noopener noreferrer">Tricep Kickback</a> and <a href="https://commons.wikimedia.org/wiki/File:Squat_to_bench_with_dumbbells_1.svg" target="_blank" rel="noopener noreferrer">Squat</a>: drawings by Everkinetic, from Wikimedia Commons, trimmed and put side by side. In Standing Curl, the dumbbells and the lowered hands were also redrawn. License: <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>.</li>
<li><a href="https://commons.wikimedia.org/wiki/File:Woman_performing_plank_exercise_at_home_gym.jpg" target="_blank" rel="noopener noreferrer">Plank</a>: photo by Shixart1985, from Wikimedia Commons, made smaller. License: <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener noreferrer">CC BY 2.0</a>.</li></ul>`,
      },
    ],
  },
  {
    id: 'your-data',
    title: `Your data`,
    questions: [
      {
        id: 'private',
        question: `Where is my data, and is it private?`,
        answer: `<p>Your exercises, workouts, notes and pictures are stored only on your phone. The app never sends them anywhere.</p>
<p>The app itself is downloaded from GitHub, and videos and their preview pictures come from YouTube, so those companies can see those requests, as with any website. They can’t see your workouts.</p>
<p>Because your phone has the only copy, <b>deleting the app or clearing your browser’s data can erase everything</b>. Save backups.</p>`,
      },
      {
        id: 'backup',
        question: `How do I back up, or move to a new phone?`,
        answer: `<p>Go to <b>Settings › Data</b>.</p><ul>
<li><b>Save backup file</b> covers your exercises, routines, history, notes and settings, but not pictures.</li>
<li><b>Full backup (with pictures)</b> includes everything. Use this one to change phones.</li></ul>
<p>Keep the file somewhere other than your phone, such as iCloud or Google Drive.</p>
<p>If it’s been a while, the home screen reminds you to save one.</p>
<h4>On a new phone</h4>
<p>Install the app, then tap <b>Backup from another phone</b> on its first screen. This works between iPhone and Android too.</p>
<h4>If you’re already using the app</h4>
<p>In <b>Settings › Data</b>, tap <b>Restore from backup file</b>. This <b>replaces</b> the exercises, routines, history and settings in the app now.</p>
<p class="tip">The app also makes automatic backups after workouts, and before you import or restore anything. They’re handy for undoing a mistake, but they’re on the same phone, so they won’t help if you lose it.</p>`,
      },
    ],
  },
  {
    id: 'troubleshooting',
    title: `Troubleshooting`,
    questions: [
      {
        id: 'install-trouble',
        question: `The app won’t install. What can I try?`,
        answer: `<h4>Android: you tap Install and nothing happens</h4>
<p>Give it a minute, then look for Lift Tracker with your other apps, not just on the home screen. If it isn’t there, try these in order:</p>
<ol><li><b>Use a different browser.</b> Open the link you were given in Samsung Internet, for example, and install it from that browser’s menu. This is the easiest fix.</li>
<li><b>Update Chrome and restart your phone,</b> then try again.</li>
<li><b>Last resort: clear Chrome’s storage.</b> In your phone’s settings, go to <b>Apps › Chrome › Storage</b> and clear its data. This has fixed Chrome when it wouldn’t install any web app.</li></ol>
<p class="tip"><b>Before you clear Chrome’s storage:</b> it signs you out of websites and erases anything saved only on your phone. Check that your passwords are saved to your Google account. If you’ve been using Lift Tracker in Chrome, save a backup first.</p>
<h4>Android: installing it again</h4>
<p>Removing the app leaves your exercises and workouts in the browser you installed it from, so they come back when you install it again. To start over instead, go to <b>Settings › Site settings › All sites</b> in Chrome, tap the app’s address, and delete its data. That erases your workouts for good, so save a backup first.</p>
<h4>iPhone: there’s no Add to Home Screen</h4><ul>
<li>Make sure you’re in <b>Safari</b>. A page opened inside another app, such as Instagram or Facebook, may not offer it.</li>
<li>In the Share menu, tap <b>View More</b> if you see it, then scroll down past the row of apps. If it’s still missing, tap <b>Edit Actions</b> at the bottom and add it.</li></ul>
<h4>iPhone: a friend’s setup link doesn’t offer Download Everything</h4>
<p>Open the link in a normal Safari tab, not a Private one, and add it to your home screen from there. This needs iOS 17.2 or later. Or copy the link, and paste it in the app in <b>Settings › Data</b>, under <b>Exercises from a friend</b>.</p>
<h4>Still stuck?</h4>
<p>You can use the app without installing it. On the install screen, tap <b>Use it in this browser instead</b>, and bookmark the page. Always use the same browser, because each one keeps its own data, and save backups often.</p>`,
      },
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
<li><b>A routine skips an exercise:</b> it may be hidden. In <b>Browse Exercises</b>, tick <b>Show hidden</b>, then edit the exercise and tap <b>Unhide exercise</b>.</li>
<li><b>I can’t delete an exercise:</b> ones with history can only be hidden, so your history isn’t lost.</li>
<li><b>The app is acting oddly:</b> close it fully and open it again. If that doesn’t help, save a backup before trying anything else, and don’t delete the app without one.</li></ul>
<p>Still not fixed? An AI coding tool may be able to find and fix the problem. See <button type="button" data-question="bigger">How can I make bigger changes to the app?</button></p>`,
      },
      {
        id: 'samsung-colors',
        samsungOnly: true,
        question: `Why are the colors wrong on my Samsung phone?`,
        answer: `<p>If you installed the app from <b>Samsung Internet</b>, that browser's own dark mode may be changing the colors. The light theme looks dark, or the dark theme looks gray instead of black.</p>
<ol><li>Open the Samsung Internet browser.</li>
<li>Go to <b>Settings › Webpage view and scrolling › Dark mode</b>. The names can differ between versions.</li>
<li>Turn off <b>Force dark mode for web content</b>.</li>
<li>Close Lift Tracker fully, then open it again.</li></ol>
<p class="tip">You don't need to clear the browser's data. That would erase your workouts.</p>`,
      },
    ],
  },
  {
    id: 'workout-advice',
    title: `Workout advice`,
    intro: `This is general advice for healthy adults, not medical advice. You know your body best.`,
    questions: [
      {
        id: 'weight-start',
        question: `How much weight should I start with?`,
        answer: `<p><b>Start lighter than you think you need to.</b> Then work up slowly.</p><ul>
<li>Pick a weight you can lift with good form for every rep.</li>
<li>Finish each set feeling like you could do two or three more.</li>
<li>For a new exercise, spend the first few workouts learning the movement. The weight can wait.</li></ul>
<p>Your muscles can get stronger faster than your tendons and joints do. A weight that feels easy to your muscles can still be too much for a shoulder or elbow, so give them time to catch up.</p>
<p class="tip">Too light costs you a workout or two. Too heavy can cost you weeks or even months.</p>`,
      },
      {
        id: 'weight-add',
        question: `When and how should I add weight?`,
        answer: `<p>Add weight when you can do all your sets and reps with good form, two workouts in a row, without pain. Change one thing at a time.</p>
<h4>1. Add reps first</h4>
<p>Stay at the same weight and add a rep or two to each set. For example, work up from 8 reps to 12. Then add weight and go back to 8.</p>
<h4>2. Change individual sets for the big jumps</h4>
<p>Going from one dumbbell to the next can be a big step. From 10 to 15 lb is 50% more weight. So don’t move every set up on the same day. Do your first set with the heavier dumbbell, then drop back to the lighter one. For three sets, the weights would be:</p><ul>
<li><b>To begin:</b> 15, 10, 10</li>
<li><b>When that feels solid:</b> 15, 15, 10</li>
<li><b>Then:</b> 15, 15, 15</li></ul>
<p>Take as many workouts as you need at each step. Warm up with a light set before the heavy one, and rest between sets as usual.</p>
<p><b>In the app:</b> change the weight for set 1, then for set 2. The sets below follow along. The chart shows each set in its own color, so you can watch them move up one by one.</p>`,
      },
      {
        id: 'pain',
        question: `Should a workout hurt?`,
        answer: `<p><b>No.</b> Working hard should feel like effort, not pain. Pain usually means you’re doing too much: too much weight, too many sets or too little rest.</p>
<h4>Normal</h4><ul>
<li>Muscles that feel tired or warm during a set</li>
<li>Dull, mild soreness that starts a day or two later and fades within a few days</li></ul>
<h4>Not normal</h4><ul>
<li>Sharp or sudden pain</li>
<li>Pain in a joint, such as a shoulder, elbow or knee</li>
<li>Pain that gets worse as you go, or changes how you move</li>
<li>Soreness that’s still there a week later</li></ul>
<h4>What to do</h4><ul>
<li><b>Stop the exercise.</b> Don’t push through it.</li>
<li>Next time, try less weight, a smaller movement or an easier exercise for the same muscles.</li>
<li>If it still hurts, leave that exercise out until it doesn’t.</li>
<li>Write a note, so you remember next time.</li></ul>
<p class="tip">Sprains and strains slow you down far more than caution does. Skipping one exercise today costs you almost nothing. An injury can cost you weeks or even months.</p>`,
      },
      {
        id: 'form',
        question: `How do I lift with good form?`,
        answer: `<ul><li><b>Move with control.</b> Don’t swing or bounce the weight.</li>
<li><b>Get two workouts from every rep.</b> Lifting the weight is the first. Lowering it slowly is the second, and it’s "free" because the weight is already raised. Take two or three seconds on the way down.</li>
<li><b>Feel the right muscles working.</b> Focus on the muscles the exercise is meant for, and let them do the work. This is your “mind-muscle connection.” If you feel it mostly somewhere else, slow down or use less weight.</li>
<li><b>Keep breathing.</b> Breathe out as you lift and in as you lower.</li>
<li><b>Use the range that feels comfortable.</b> Go as far as you can without pain or losing your position.</li>
<li><b>Keep both sides even.</b> With one-arm or one-leg exercises, start with your weaker side and match it with the other.</li>
<li><b>End the set when your form slips,</b> even if you have reps left.</li></ul>
<p>To see which muscles an exercise works, along with its steps and tips, scroll down during your workout.</p>`,
      },
      {
        id: 'routine-good',
        question: `What makes a good routine?`,
        answer: `<p>The best routine is one you’ll keep doing. Regular, simple workouts beat a perfect plan you give up on.</p><ul>
<li><b>Warm up.</b> Move around for a few minutes, then do a light set of your first exercise.</li>
<li><b>Work your whole body.</b> Try to train each major muscle group about twice a week, including your legs and back.</li>
<li><b>Do the hardest exercises first,</b> while you’re fresh.</li>
<li><b>Two or three sets of 8 to 12 reps</b> is a good place to start for most exercises.</li>
<li><b>Rest between sets.</b> One to two minutes is usually enough. Take longer for heavy sets.</li>
<li><b>Take a day off</b> before working the same muscles hard again.</li></ul>
<p class="tip">You don’t have to lift until you can’t do another rep. Stopping a little short works well for most people, and it’s easier on your body.</p>`,
      },
      {
        id: 'stuck',
        question: `What if I miss some time or stop improving?`,
        answer: `<h4>After a break</h4>
<p>Start with less weight or fewer sets than last time, and take a week or two to build back up. The app fills in your old numbers, so remember to lower them.</p>
<h4>When you’re stuck</h4><ul>
<li><b>Check the basics.</b> Sleep, food (including enough protein) and rest days matter as much as the workout.</li>
<li><b>Take an easy week.</b> Use lighter weights or do fewer sets, then try again.</li>
<li><b>Change something small.</b> Add a rep, add a set or try a similar exercise.</li>
<li><b>Look at the long view.</b> Set the chart to a longer view, such as <b>1Y</b> or <b>All</b>. Progress is slow and uneven, and that’s normal.</li></ul>`,
      },
      {
        id: 'goals',
        question: `Should I train differently for size, strength or healthy aging?`,
        answer: `<p><b>Mostly, no.</b> A regular routine that works your whole body helps with all three. If one matters most to you, make small changes once you’re comfortable with your exercises:</p><ul>
<li><b>Bigger muscles:</b> do more sets each week, and finish each one with only a rep or two left. Anything from about 6 to 30 reps can work, as long as the set is hard.</li>
<li><b>Strength:</b> use heavier weights for about 5 to 8 reps, and rest longer between sets. Build up to this slowly.</li>
<li><b>Aging well:</b> keep it regular and pain-free. Include your legs, back and grip, practice your balance, and add walking or other cardio.</li></ul>
<p class="tip">No heavier dumbbells? Do more reps, or lower the weight more slowly.</p>`,
      },
    ],
  },
  {
    id: 'behind-the-app',
    title: `Behind the app`,
    questions: [
      {
        id: 'created',
        question: `How was this app created?`,
        answer: `<p>This app was built by “vibe coding”: describing what it should do in plain English while Claude, Anthropic’s AI, wrote the code. Each version was tried out, changed and tried again.</p>
<h4>What kind of app is it?</h4>
<p>It’s a progressive web app (PWA): a website you can install on your phone and use offline. That’s why it isn’t in an app store, and why one version works on both iPhone and Android.</p>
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
<li>Try it on your computer, then push it to GitHub. Your version gets its own web address, ready to install. Later changes reach your phone as updates.</li></ol>
<h4>Fixing a problem</h4><ul>
<li><b>Describe it.</b> Say what you did, what you expected and what happened instead. A screenshot helps.</li>
<li><b>Ask what’s causing it.</b> Have the tool explain the problem and its plan before it changes anything.</li>
<li><b>Try the fix on your computer.</b> If it’s still not right, describe what you see and go again.</li>
<li><b>Save a backup</b> before you update your phone, in case something goes wrong.</li></ul>
<p class="tip">Your version is a separate app with its own data. To bring your workouts over, save a backup in this one and restore it in yours. Never put backups, personal data or private pictures in your GitHub copy, because it’s public.</p>`,
      },
    ],
  },
];

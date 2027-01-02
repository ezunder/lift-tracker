# Lift Tracker

An offline workout tracker that runs on the phone as a home-screen web app. All data stays on the device; spreadsheets are used only for import, export and backups.

## Install it on your phone

It's free, and there's no account or app store. On your phone, open:

### **https://ezunder.github.io/lift-tracker/**

Then add it to your home screen:

**Android (Chrome)**

1. Tap the **⋮** menu.
2. Tap **Install and create shortcut**. Some phones say **Add to Home screen** or **Install app** instead.
3. Tap **Install**, not Create shortcut.

**iPhone (Safari)**

1. Tap the **three lines** at the left of the address bar, then **Share**. Older iPhones have **⋯** or the Share button (a square with an arrow pointing up) instead.
2. Scroll down and tap **Add to Home Screen**. You may need to tap **View More** first.
3. Leave **Open as Web App** on, then tap **Add**.

Now open **Lift Tracker** from your home screen and tap **Start with basic exercises**. After that it works without an internet connection, apart from videos and web links.

- **Install it before you add anything.** On an iPhone, the installed app keeps its data separate from Safari.
- **Save a backup now and then.** Your workouts are stored only on your phone. Go to **Settings › Data**.

### If it won't install

**Android: you tap Install and nothing happens**

Give it a minute, then look for Lift Tracker with your other apps, not just on the home screen. If it isn't there, try these in order:

1. **Use a different browser.** Open the link in Samsung Internet, for example, and install it from that browser's menu. This is the easiest fix.
2. **Update Chrome and restart your phone,** then try again.
3. **Last resort: clear Chrome's storage.** In your phone's settings, go to **Apps › Chrome › Storage** and clear its data. This has fixed Chrome when it wouldn't install any web app.

> **Before you clear Chrome's storage:** it signs you out of websites and erases anything saved only on your phone. Check that your passwords are saved to your Google account. If you've been using Lift Tracker in Chrome, save a backup first.

**iPhone: there's no Add to Home Screen**

- Make sure you're in **Safari**. A page opened inside another app, such as Instagram or Facebook, may not offer it.
- In the Share menu, tap **View More** if you see it, then scroll down past the row of apps. If it's still missing, tap **Edit Actions** at the bottom and add it.

**Still stuck?** You can use the app without installing it: tap **Use it in this browser instead**, and bookmark the page. Always use the same browser, because each one keeps its own data, and save backups often.

For everything else, tap **Help** in the app.

## Features

- Start a routine or a single exercise from the start screen, log weight and reps (or seconds) set by set, and see the previous session and new personal records as you go.
- Notes on an exercise during a workout, such as "left shoulder pain", shown again next time until dismissed and marked on the chart.
- History for each exercise with a chart (the last few times, a timeline, or your own choice of views), sortable by muscle group, name or most recent, with search.
- During an exercise, scroll down for its muscles, pictures, video, instructions, tips, links and further reading.
- Browse, search and sort your exercises, watch the highlighted muscles change as you flip through them, and start any one of them.
- Edit exercises (with photos), routines and which routines appear on the start screen.
- A front and back body diagram for each exercise, with primary muscles in red and secondary muscles in amber, shown during the workout and chosen in the exercise editor. The figure can be male or female.
- Pounds or kilograms, light and dark themes, and optional end-of-workout pictures shown after a finished routine.
- Export the workout log as CSV for Google Sheets and other tools; import and export Excel spreadsheets (Exercises, Routines and Logs tabs), backup files, automatic backups inside the app, picture packs, and exercise update files that change many exercises at once.
- Six basic exercises and a Full Body routine to start with on a new phone, or open exercises from a friend, a backup or a spreadsheet.
- Built-in help, a blank spreadsheet template, and instructions to copy into an AI tool so it can turn a web page into an exercise.
- Works fully offline once installed.

Nothing is sent to a server; each phone keeps its own data in the browser's storage (IndexedDB). Exercise videos and their preview pictures load from YouTube.

## Development

```
npm install
npm run dev
```

## Publishing

Every push to `main` builds the app and publishes it to GitHub Pages (`.github/workflows/deploy.yml`), at `https://<user>.github.io/lift-tracker/`. In the repository's Settings › Pages, the source must be "GitHub Actions".

To try the built app locally, including offline: `npm run build`, then `npm run preview` and open `http://localhost:4173/lift-tracker/`.

App icons are made from `scripts/icon.svg` with `node scripts/make-icons.mjs`.

## Credits

The body figures are adapted from [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) (MIT License); see `public/THIRD-PARTY-NOTICES.txt`.

The basic exercises' pictures are by Everkinetic (CC BY-SA 3.0) and Shixart1985 (CC BY 2.0), from Wikimedia Commons. They keep those licenses; the file above lists each one.

## License

[MIT](LICENSE)

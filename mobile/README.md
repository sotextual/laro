# Laro on iPhone

This folder turns the game into an iPhone app with [Capacitor](https://capacitorjs.com/docs/v8). `vite.config.ts` bundles the game from `../app/game.tsx` into the app, so it opens without a connection. Spins and quizzes go to the live server at `playlaro.jnd11.workers.dev`, which has to stay up.

| File | What it does |
| --- | --- |
| `main.tsx`, `index.html` | Start the game inside the app. |
| `shell.ts` | Sends the game's `/api` requests to the live server, keeps the last career for offline use, and adds haptics. |
| `capacitor.config.json` | The app's ID, name and native settings. |
| `ios/` | The Xcode project. |
| `check-simulator.sh` | Opens the app in a simulator and takes screenshots. The "iPhone app" workflow runs it. |

The app differs from the website in one way: it leaves out The Wire, because Apple asks apps to have permission for content from other sites (rule 5.2.2).

## Build it

You need a Mac with Xcode 26 or later and Node.js 22 or later.

```sh
pnpm install --frozen-lockfile   # in the main folder
cd mobile
npm ci
npm run sync                     # bundle the game and copy it into the Xcode project
npm run open                     # open it in Xcode, then press Run
```

Run `npm run sync` again after any change to the game. People get changes to the game's code only through a new App Store version.

## Before the first upload

- The app ID is `app.playlaro.ios`. It can't change after the first upload, so change it in `capacitor.config.json` and in Xcode first if you want another one.
- In Xcode, open App, then Signing & Capabilities, and choose your team.
- Raise the build number in Xcode for every upload.

## Known limits

- Career invites open on the website. The app can't accept one yet.
- A career belongs to one phone. Deleting the app loses access to it.

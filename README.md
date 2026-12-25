# KTB for iPhone and Android

KTB is a workout diary for people who train together. This is the front end of the mobile app. It runs on sample data that stays on the phone, and calls no server.

## Contents

- [Run it](#run-it)
- [Log in](#log-in)
- [Take the tour](#take-the-tour)
- [Main folders](#main-folders)
- [Developer menu](#developer-menu)
- [Check it](#check-it)
- [More](#more)

## Run it

You need Node 22.13 or newer, and a phone with Expo Go (SDK 58) or a simulator.

```bash
npm install
npx expo start
```

- **On your phone:** put the phone and the computer on the same Wi-Fi. Scan the QR code from the terminal with the Camera app (iPhone) or with Expo Go (Android).
- **If the phone cannot find the computer:** run `npx expo start --tunnel`. Expo may ask to install its tunnel tool first.
- **On a simulator:** press `i` for iPhone or `a` for Android in the terminal.

## Log in

Use `ada@example.com`, and the code `123456`. The code is also on the screen. Any other email address starts a new person with an empty app.

## Take the tour

1. **Onboarding.** Swipe through the steps. On the last one, press and hold to lift the bar. Let go early once, and it comes down again.
2. **Login.** Enter `ada@example.com`, then `123456`.
3. **Today.** Press **Train with partner**, choose **Push day**, then **Create and invite**. Tobi joins after a few seconds. Press **Start**.
4. **Live workout.** Press **Done** for a full set. For the next one press **Did less or more**, turn the plate to 7, and lock it in. Both of you see 7 of 10. Rest starts when both have finished. Once in each workout Tobi loses the connection for a few seconds, and comes back.
5. **Finish.** Go through the sets, and look at the summary. **Send to chat** shares it with Tobi. The workout is also in your history.

## Main folders

| Folder | What is in it |
| --- | --- |
| `src/app` | The screens. Each file is one screen, and its path is its link. |
| `src/components` | Shared parts: buttons, rows, fields, charts. |
| `src/features` | The larger parts of KTB: onboarding, workouts, together, food, progress, chat. |
| `src/services` | The only way to data. A real API can replace the samples here. |
| `src/mock` | The sample people, workouts, meals and messages, and the partner who trains with you. |
| `src/stores` | What the phone remembers between screens, such as the login and the theme. |
| `src/theme` | Colours, type, spacing and movement. |
| `src/lib` | Small helpers: units, dates, photos, offline saving. |
| `assets` | Icons, fonts and drawings. `scripts/draw-art.mjs` makes the drawings. |
| `tests` | The tests. |
| `docs/screenshots` | Pictures of every main screen. |

## Developer menu

In development, open **Settings**, then **Developer menu**. It can make the app slow, offline, empty or broken, end the login, or make the partner leave. One button puts the sample data back.

## Check it

```bash
npm run check
```

This runs the type check, the linter, the tests and `npx expo-doctor`.

## More

- [DECISIONS.md](DECISIONS.md): what was chosen, and why.
- [IDEAS.md](IDEAS.md): what was left out.
- [SPEC.md](SPEC.md): the brief.

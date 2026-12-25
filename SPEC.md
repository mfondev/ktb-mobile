# KTB mobile app

You are a senior React Native engineer, motion designer and product designer. Build the **KTB mobile app** for iPhone and Android with **Expo, React Native and TypeScript**.

KTB is a gym app where two people train together, track their bodies and log their food. Always write the name as KTB, in capitals.

**This project is a mobile app and nothing else.** It is front end only: onboarding, screens, navigation, forms, animation and every state, working with realistic sample data on the phone.

This project must not contain:
- a website, Next.js, or web versions of the screens
- a back end, server, database, Express, Prisma or Supabase
- `apps`, `packages`, `web`, `backend` or `supabase` folders

**The two things that must be outstanding are the onboarding and the live partner workout.** Give them the most care.

## Contents

- [Phase 0: The right folder](#phase-0-the-right-folder)
- [How to work](#how-to-work)
- [Technology](#technology)
- [Phase 1: Brand](#phase-1-brand)
- [Phase 2: Navigation and components](#phase-2-navigation-and-components)
- [Phase 3: Onboarding](#phase-3-onboarding)
- [Phase 4: Login and profile](#phase-4-login-and-profile)
- [Phase 5: Main screens](#phase-5-main-screens)
- [Phase 6: Train together](#phase-6-train-together)
- [Phase 7: Apple Health screens](#phase-7-apple-health-screens)
- [Phase 8: Sample data](#phase-8-sample-data)
- [Phase 9: Polish](#phase-9-polish)
- [Tests that must exist](#tests-that-must-exist)
- [Finished means](#finished-means)
- [Finish with](#finish-with)

## Phase 0: The right folder

1. Look at the current folder first.
2. **If it is new or empty,** build the Expo app directly in it. The Expo project must be the top level, not inside another folder.
3. **If it already contains the KTB website or back end, do not build there and do not delete or change anything.** Create a new folder called `ktb-mobile` beside it, and do all the work there. If an unfinished KTB mobile app already exists, copy only its useful mobile code into the new folder.
4. Start a new git repository in the new folder.

## How to work

1. Work from start to finish without asking questions or waiting for approval. When something is unclear, choose the simpler option and record it in `DECISIONS.md`.
2. Save this prompt as `SPEC.md` in the new folder and reread it before each phase. Commit after each phase.
3. Check the official docs for Expo SDK 58 before using any Expo or Liquid Glass feature. If they disagree with this file, follow the docs.
4. After each phase, run the type check, linter, tests and `npx expo-doctor`. Fix every problem before moving on. Never say something works if you did not run it.
5. If a simulator is available, open every screen, take a screenshot and improve anything that looks weak.
6. Do not add features that this file does not ask for. Put ideas in `IDEAS.md`.

## Technology

| Need | Use |
|---|---|
| App | Expo SDK 58, the current stable version, and TypeScript in strict mode. Do not use SDK 59 while it is in beta |
| Navigation | Expo Router, with native tabs from `expo-router/native-tabs` |
| Liquid Glass | Native tabs, headers and sheets, plus `expo-glass-effect` |
| Onboarding graphics | `@shopify/react-native-skia` |
| Animation and gestures | Reanimated and Gesture Handler |
| Loading sample data | TanStack Query |
| Local state | Zustand |
| Forms | React Hook Form, Zod and `react-native-keyboard-controller` |
| Saved workouts and offline sets | `expo-sqlite` |
| Login token | `expo-secure-store` |
| Camera and photos | `expo-camera`, `expo-image-picker` and `expo-image` |
| Phone feel | `expo-haptics` and `expo-keep-awake` |
| Lists | `@shopify/flash-list` |
| Tests | `jest-expo` and React Native Testing Library |

Create the app in the project folder:

```bash
npx create-expo-app@latest . --template default@sdk-58
```

- If the command refuses because the folder is not empty, create the app in a temporary folder and move its files here.
- Remove the sample screens.
- The Expo template also supports websites. Remove that part: delete the `web` script, web settings and `.web.tsx` files, uninstall `react-native-web` and `react-dom` if nothing on mobile needs them, and set the platforms to iOS and Android only.
- Install native packages with `npx expo install`. Everything in this version must run in Expo Go.

**Folder structure**

```
ktb-mobile/
  app.json
  package.json
  assets/          fonts, images, app icon and splash screen
  src/
    app/           screens and navigation (Expo Router needs this name)
    components/    shared buttons, inputs, sheets and charts
    features/      onboarding, workouts, together, food, progress, chat
    services/      functions that screens call for data
    mock/          sample data and the sample partner
    theme/         colours, fonts and spacing
    lib/           units, dates and storage
  tests/
```

## Phase 1: Brand

If there is a `reference` folder with KTB screenshots, study them and match their logo, colours and mood. Otherwise use this:

| Token | Value | Use |
|---|---|---|
| Near-black | `#121214` | Dark background and main text |
| Warm off-white | `#F7F5F0` | Light background |
| Plate red | `#D92D20` | Main action and person one |
| Plate blue | `#1D4ED8` | Person two and progress |
| Plate yellow | `#F5B700` | Food and highlights. Never as text on a light background |
| Plate green | `#15803D` | Completed sets |

- The colours come from gym weight plates, so use them with meaning, not as decoration. Create lighter versions where dark mode needs them.
- Use **Bricolage Grotesque** for headings and numbers, and **Instrument Sans** for body text.
- Support light and dark mode, and keep all colours, fonts and spacing in `theme`.
- Design every screen for one hand.

## Phase 2: Navigation and components

**Five native tabs:** Today, Train, Food, Chat and Progress. Show unread messages as a badge on Chat. Profile and settings open from the user's photo.

```
src/app/
  onboarding
  login, verify, welcome
  (tabs)/  today  train  food  chat  progress
  workout/[id], together/[id], together/summary/[id]
  exercise/[id], meal/add, meal/[id]
  chat/[id], partners, invite
  progress/weight, progress/photos, progress/compare, progress/measurements
  health, settings, privacy, terms
```

- The live workout, camera, chat conversation and onboarding hide the tab bar.
- When a workout is running and the user goes elsewhere, show it above the tabs with the exercise and rest timer. Use the native bottom accessory on iOS 26 and later, and a floating bar on other phones.
- Use native sheets for short tasks, such as adding a weight or changing reps.
- Support `ktb://` links for invites, workouts and chats.

**Liquid Glass**
- Use glass only for controls that float above content: tabs, headers, sheets, camera buttons and the running workout bar.
- Do not use it for cards, forms, lists or main buttons, and never put glass on glass.
- Check that the glass API is available. Use blur on older iPhones and solid surfaces on Android.
- Respect Reduce Transparency.

**Components:** build one shared set of buttons, inputs, code boxes, number steppers, chips, list rows, charts, photo tiles, sheets, skeletons and messages.

- Main workout buttons are at least 60 points tall. Other targets are at least 44 on iPhone and 48 on Android.
- Inputs have a visible label, clear focus and error states, the right keyboard, and are never covered by it.
- Numbers are large and line up neatly.
- Do not put everything in identical rounded cards. Use open space, strong type, large photos and thin dividers.

## Phase 3: Onboarding

This should make someone want to show a friend. The whole onboarding is **one continuous scene, not separate slides**: a barbell that the user loads and then lifts.

The barbell stays on screen from start to finish. It is drawn in Skia as a clean, original illustration, wide enough to run off both sides of the screen. It has real weight: it bends, swings and settles using spring physics.

**Scene 1: The bar drops**
- The splash screen shows the KTB mark. It becomes the centre of an empty barbell.
- The bar falls, lands with a heavy vibration, bends and settles.
- **"Nobody should lift alone."**

**Scene 2: Red plate, train together**
- As the user swipes, a red plate rolls in from each side, slides onto the bar and locks with a sharp vibration.
- The plate opens into KTB's split bar. Two people fill it from both sides: one reaches 10 and the other stops at 7.
- **"You post the set. They match it."** Supporting line: "10 reps or 7 of 10, you both see it live."

**Scene 3: Blue plate, progress**
- Blue plates roll on. The marks on the bar stretch into a weight chart that draws itself.
- **"See how far you've come."** Supporting line: "Weight, photos and measurements, private to you."

**Scene 4: Yellow plate, food**
- A yellow gym plate rolls in, turns to face the user and **becomes a dinner plate** with an original illustration of jollof rice, plantain and chicken. The calorie range counts up beside it, then it turns back and locks onto the bar.
- **"Different plate. Same goal."** Supporting line: "Snap your food and get a calorie estimate."

**Scene 5: The lift**
- The fully loaded bar sits low on the screen. **"Ready? Hold to lift."**
- The user presses and holds. The bar bends under the weight, then rises with their hold while the vibration builds. If they let go early, it drops gently and they can try again.
- At the top, it locks out with one strong vibration. The plates spin, the background changes colour and the scene flows straight into the login screen.
- Show a normal "Get started" button below at all times, so that nobody is forced to use the gesture.

**Rules**
- The user's finger controls the movement. Half a swipe shows it halfway, and swiping back takes the plate off again.
- Plates must overlap, cast simple shadows and move with believable weight. No floating icons, blobs, confetti or cartoon people.
- Text stays still long enough to read and never fights with the animation.
- Show "Skip" from the first scene. A returning user must never see onboarding, not even for a moment.
- Do not ask for notifications, camera or health access here.
- Keep it at 60 frames per second on a mid-range Android phone. Run animation away from the main JavaScript thread and pause it when the app is in the background.
- With Reduce Motion on, show each scene finished, with simple fades. Screen readers must be able to read and complete every step.
- Add "Watch intro again" in Settings.

Build this scene, record or screenshot it, criticise it, and improve it at least twice before moving on.

## Phase 4: Login and profile

KTB logs in with an email code:

1. Enter an email.
2. Receive a 6-digit code.
3. Type or paste it into six large boxes. The phone should suggest it automatically where possible.
4. Continue as soon as the code is correct.

- Include wrong, expired and too many attempts, a 60 second wait before sending again, and "Use a different email".
- There are no passwords.
- Use `123456` as the sample code, and show it only in development.
- New users then choose a name, unique username and units, and confirm that they are 18 or older. Photo and goal are optional. Show one short question at a time, with the loaded barbell as the progress indicator.

## Phase 5: Main screens

**Today:** the running or next workout, "Start workout", "Train with partner", quick add for weight and food, today's calories, weight trend, partner activity and weekly consistency. New users see useful first steps, not empty boxes.

**Train:** saved workouts, exercise library with search and filters, custom exercises, history, personal bests and exercise charts.

**Logging a workout**
- Show one exercise at a time with large numbers. Fill in the last weight and reps.
- Tap once to complete a set. Swipe or tap to change it.
- Rest timer that keeps correct time after leaving the app.
- Keep the screen awake, and add notes and photos.

**Food**
- Describe a meal, take a photo, or do both.
- Show each food, its portion, calories, protein, carbohydrates and fat, with an honest range such as "About 650 kcal, likely 520 to 800".
- Edit, add or remove foods, or enter everything by hand.
- Breakfast, lunch, dinner and snacks, daily totals, recent meals and favourites.
- Use Nigerian and other African meals and portions in the sample data.

**Progress**
- **Weight:** type it or photograph the scale, confirm the number, add a note and see the chart.
- **Body photos:** front, side and back, with a faint outline of the last photo in the camera, and a sliding comparison between two dates.
- **Measurements:** waist, chest, hips, arms, thighs and neck.
- Hide body photos in the phone's app switcher, and always confirm who will see one before sharing it.

**Chat**
- Text, photos and workout cards, with sent, seen and typing states, unread counts and message deletion.
- "I did it too" on a workout card opens that workout. The card then shows both results.

**Partners:** add by username, private link or QR code. Accept, decline, remove, block and report. Never show a public list of users.

**Settings:** profile, units, light or dark mode, hide weight, calories or body photos, privacy, download data, log out and delete account.

## Phase 6: Train together

This is the heart of KTB. Design it for tired hands and a quick glance.

- Create a workout, invite a partner and wait together in a simple lobby. Offer **Live** now or **Later** another time.
- The current exercise fills the screen: name, target and set number, such as "Bench press, set 2 of 3, 10 reps at 60 kg".
- **The split bar is the main visual.** Each person has their own side and plate colour, and it fills towards the middle as they finish reps.
- **"Done"** records the full target in one tap.
- **"Did less or more"** opens a large dial. Choose 7, and both people see "7 of 10".
- Optional reason: too heavy, tired, pain, no time or other. If it is pain, suggest stopping the exercise, without giving medical advice.
- Each person can use a different weight.
- The lead can add exercises, let the partner add them or pass on the lead.
- Include notes, photos, quick reactions and a shared rest timer.
- When a partner finishes, their side fills with a small vibration. When both finish, the bar locks together.
- Finish with both people's results, total weight, best sets and "Send to chat". Never label anyone a loser.
- Save each set on the phone immediately. In the simulated offline state, show "Saved on this phone", then send it once when the connection returns.
- Design waiting, partner offline, reconnecting, partner left and finished states.

**Sample partner:** create a simulated partner who joins, completes sets, sometimes does fewer reps, reacts and disconnects. This lets the whole live workout be tested on one phone.

## Phase 7: Apple Health screens

Design this for iPhone only:

- a screen that explains what KTB would read and why
- workouts, steps, active calories, exercise minutes, weight and workout heart rate
- choices for each type, last synced time, disconnect and delete imported data
- "No data found" and "Not available on this phone" states

Use sample data, clearly labelled "Sample data", behind a `HealthSource` interface. Do not install a health library or ask for real permission yet, because that needs a special build outside Expo Go. Hide this feature on Android.

## Phase 8: Sample data

- Screens call typed functions in `services`, such as `getWorkouts()`, and never read sample data directly. This leaves one clear place to connect a real API later.
- Do not call any server. Login, chat, food estimates and partner activity are all simulated on the phone.
- Actions must really work: a saved meal, weight, workout or message is still there after the app restarts.
- Keep lists of sample users, exercises, workouts, meals, messages and progress in `mock`. Include about 60 exercises.
- Store weight in kg and length in cm. Convert only for display.
- Give every set and message a unique ID, so that saving twice never creates a duplicate.
- Label simulated login codes and food estimates as sample data in development.
- In development builds, add a menu that forces slow, offline, empty, error, expired login and partner disconnected states, and one button to reset the sample data.

## Phase 9: Polish

- Every screen has loading, empty, error, offline and long-text states.
- Use springs for things people drag, and 150 to 300 ms for other movement. Do not make everything fade and slide up.
- Use vibration only when something meaningful happens.
- Create original illustrations in one style, based on plates, bars and gym equipment. No stock fitness models or emoji icons.
- Check small, normal and large phones, both light and dark mode, large text, VoiceOver, TalkBack and Reduce Motion.
- Text contrast meets WCAG AA. Never rely on colour alone.
- Keep body photos and login tokens out of logs.
- Do not recommend calorie targets, diets or weight-loss speed. Never shame users or rank people by weight or calories.
- Create a KTB app icon and splash screen that match onboarding.
- Write in short, plain British English.

## Tests that must exist

- Onboarding: swipe forwards and back, skip, hold to lift, let go early, Reduce Motion and returning users
- Login: correct, wrong, expired and reused codes
- kg and lb conversion without changing the saved value
- Full, partial, extra and skipped sets
- Offline set, app restart and one single sync
- Simulated partner joining, finishing, disconnecting and returning
- "7 of 10" shown correctly to both people
- "I did it too" updating the workout card
- Meal editing and totals
- Rest timer after the app has been in the background
- Every link and screen opens

## Finished means

- Every screen and feature in this file exists and works with sample data.
- There are no dead buttons, placeholder text or empty screens.
- The onboarding and live workout are smooth and complete.
- The project contains only the Expo mobile app. Search for `next`, `supabase`, `express`, `prisma`, `react-native-web` and `.web.` in the code and `package.json`, and remove anything left over.
- The type check, linter, tests and `npx expo-doctor` pass, and the app opens on both iOS and Android.

## Finish with

1. The full path of the folder where the app was built.
2. What was built, in simple words, and what each main folder is for.
3. The exact commands to run it, and how to open it on my phone with Expo Go.
4. A five-minute tour, starting with onboarding, then login, then a full workout with the sample partner.
5. Screenshots of every main screen in `docs/screenshots`.
6. Test results, and anything not checked on a real phone.

Start now and continue until every phase is finished.

# Decisions

What was unclear in the brief, what was chosen, and why. The brief itself is in [SPEC.md](SPEC.md).

## Contents

- [The project](#the-project)
- [Look](#look)
- [Login and links](#login-and-links)
- [Workouts](#workouts)
- [Food, photos and health](#food-photos-and-health)
- [Known limits](#known-limits)
- [Tests](#tests)

## The project

- **Its own folder and repository.** The folder that was open holds the KTB website, so the app lives beside it, in `ktb-mobile`. The website was not changed.
- **No wait for approval of the plan.** The brief says to work from start to finish.
- **npm**, because a new Expo project uses it.
- **No `react-native-web`.** The app is for iPhone and Android only.
- **`expo-symbols`** was added because the Android tab bar draws its icons with it.
- **`qrcode-generator`** makes the QR code on the phone. It is small, has no native part, and works in Expo Go.
- **`toSorted` is not allowed** by the linter: the JavaScript engine of the phone does not have it.

## Look

- **The KTB logo keeps its shape.** Only its colours follow the theme.
- **People are red or blue.** Yellow means food, and green means done. A new person starts as red.
- **Three Yoruba letters were added to the fonts**, so that names look right.
- **The week on Today is a bar with plates**, one for each day with a workout.
- **"Did less or more" is a weight plate that turns.** It works with one thumb, and has plain buttons for people who cannot turn it.
- **The weight in the onboarding goes up**, because the plates load at the same time.
- **Sheets are the phone's own sheets**, so they move and close as people expect.

## Login and links

- **The username is checked at the end of the profile questions**, so that one slow answer does not stop the person.
- **The login token is in the phone's secure store**, never in a log.
- **An invite link works at once for a person with a profile.** A new person makes a profile first, and then goes on to the invite.
- **A screen that a link opened has a Close button to Today**, because there is nothing to go back to.

## Workouts

- **One screen builds every workout**: to do now, to save, or to share.
- **Rest starts after Done when you train alone**, and when both have finished when you train together.
- **The rest time comes from the clock**, not from counting. It stays right in the background and offline.
- **The sample partner rests as well**, so that a workout has a real pace.
- **A target stays 10 after 7 of 10.** The set is saved as partial, and both people see 7 of 10.

## Food, photos and health

- **AI estimates need a yes first, and are sample data.** The app says so next to every estimate.
- **Body photos are hidden in the app switcher.** Android also blocks screenshots of these screens.
- **Sharing a body photo takes two steps.** The second one shows the photo and the name of the person.
- **Notices are on Today**, not on a separate screen.
- **Apple Health is not on Android at all**: no row in the settings, and no screen.

## Known limits

- **Expo Go on iPhone does not pass on a link that starts the app.** Links work while KTB is open. When a link has to start Expo Go first, KTB opens on Today. This comes from Expo Go, which gives the app no address. An installed build gives the address, but that was not tested.
- **Nothing leaves the phone.** The partner, the login codes and the estimates are all made on the phone.

## Tests

- **The tests use the real Reanimated**, not its stand-in, so that the end of an animation really runs.
- **One test opens every screen, and another presses every button** to find dead ones.

# Driver accounts (Firebase)

Names + passwords, no email (like Pokémon Showdown). Saves live in Firestore, so they survive
itch.io updates and work on any device. Account names use letters and digits only
(`Kei R` and `keir` are the same account); passwords need 6+ characters.

## Setup (once)

1. **Add a web app.** Firebase console → your project → Project overview → the `</>` (Web)
   icon → nickname `touge101` → Register app (no Hosting needed). It shows a
   `const firebaseConfig = { ... }` block: copy that object.
2. **Turn on sign-in.** Build → Authentication → Get started → Sign-in method →
   Email/Password → Enable (only the first switch) → Save.
3. **Create the database.** Build → Firestore Database → Create database → any location →
   *Start in production mode* → Create.
4. **Paste the rules.** Firestore Database → Rules tab → replace everything with the block
   below → Publish.
5. **Put the config in the game.** In `src/net/firebase-config.js`, replace `null` with the
   object from step 1, e.g.
   `export const FIREBASE = { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." };`
   (These keys are public by design; the rules are what protect the saves.)

## Firestore rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /saves/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if request.auth != null && request.auth.uid == uid
        && request.resource.data.data is string
        && request.resource.data.data.size() < 500000;
    }
  }
}
```

## How it behaves

- The name prompt (誰が走る?) has a password field. Empty password = guest (saves stay in this
  browser only). Name + password + ENTER = log in. REGISTER = claim the name; this browser's
  current progress becomes the account's.
- Logging in replaces this browser's progress with the account's save, then reloads.
- While logged in, any change (points, tuning, settings) uploads about 3 s later.
- Playing the same account on two devices at once: the last one to save wins.

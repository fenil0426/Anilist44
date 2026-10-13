# Turning on "Sign in with Google" (about 10 minutes, free)

AniHub uses **Firebase** (by Google) to store each person's list. The free plan
is more than enough for thousands of users. You only do this once.

> Do Netlify first, so you know your website address (for example
> `anihub-fenil.netlify.app`). You'll need it in step 3.

---

## 1. Create a Firebase project
1. Go to <https://console.firebase.google.com> and sign in with your Google account.
2. Click **Create a project** (or **Add project**), name it `anihub`, click Continue.
3. Google Analytics is not needed, so you can turn it off. Click **Create project**.

## 2. Turn on Google sign-in
1. In the left menu: **Build → Authentication → Get started**.
2. Under **Sign-in method**, click **Google**, switch **Enable** on,
   choose your email as the support email, click **Save**.

## 3. Allow your website address
1. Still in Authentication, open the **Settings** tab → **Authorized domains**.
2. Click **Add domain** and type your Netlify address, e.g. `anihub-fenil.netlify.app`
   (no `https://`). `localhost` is already there for testing.

## 4. Create the database
1. Left menu: **Build → Firestore Database → Create database**.
2. Pick a location near you, and choose **Start in production mode**. Click **Create**.

## 5. Add the security rules
1. In Firestore, open the **Rules** tab.
2. Delete what's there and paste the contents of the `firestore.rules` file in this folder.
3. Click **Publish**. (These rules make sure each person can only see their own list.)

## 6. Connect the website to Firebase
1. Click the **gear icon → Project settings**.
2. Under **Your apps**, click the **`</>`** (Web) icon. Name it `anihub`, leave
   "Firebase Hosting" unticked, click **Register app**.
3. You'll see a block of code containing `const firebaseConfig = { ... }`.
   Copy just the `{ ... }` part.
4. Open `firebase-config.js` in this folder and replace
   `window.ANIHUB_FIREBASE_CONFIG = null;` with:

   ```js
   window.ANIHUB_FIREBASE_CONFIG = {
     apiKey: "…",
     authDomain: "…",
     projectId: "…",
     storageBucket: "…",
     messagingSenderId: "…",
     appId: "…"
   };
   ```

   (These values are safe to be public. The rules from step 5 protect the data.)

## 7. Re-upload to Netlify
Netlify → your site → **Deploys** → drag the `anime-hub` folder onto the page.

Open your site, click **Sign in with Google**, and you're done. 🎉

---

### If something goes wrong
| Message | Fix |
|---|---|
| "This website address is not authorised in Firebase yet" | Step 3: add your exact Netlify address |
| "Google sign-in is not enabled in Firebase yet" | Step 2 |
| "Could not load your saved list" | Steps 4 and 5: create Firestore and publish the rules |
| Clicking Sign in shows "Sign-in isn't switched on yet" | Step 6: the config wasn't pasted, or the old version is still deployed |

// Driver accounts, Showdown style: a name and a password, no email.
// The name maps to a made-up email for Firebase Auth (Showdown's "userid": lowercase letters
// and digits only, so "Kei R" and "keir" are the same account). The save is every game key in
// localStorage, copied to Firestore saves/{uid} shortly after any of them changes, and copied
// back into localStorage on log-in (the game then reloads and reads it as usual).
//
//   account.enabled          false when firebase-config.js has no config
//   account.user             logged-in name, or null
//   account.login(n, p)      resolves, or throws Error with a short message for the prompt
//   account.register(n, p)
//   account.logout()
import { FIREBASE } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const ours = (k) => /^(touge101-|carConfig:)/.test(k) || ['sound', 'soundSettings', 'raceResult', 'ferrariConfig'].includes(k);
export const userId = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const email = (name) => `${userId(name)}@touge101.game`;

const snapshot = () => {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (ours(k)) out[k] = localStorage.getItem(k);
  }
  return out;
};

let fb = null; // { auth, db, a: auth module, f: firestore module }
let timer = 0;
const NAME_KEY = 'touge101-account';

// Firestore retries forever when it can't reach its server; the prompt must not hang on that.
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), ms))]);

async function push() {
  clearTimeout(timer);
  const u = fb?.auth.currentUser;
  if (!u) return;
  await fb.f.setDoc(fb.f.doc(fb.db, 'saves', u.uid), { name: localStorage.getItem(NAME_KEY) ?? '', data: JSON.stringify(snapshot()), at: fb.f.serverTimestamp() });
}

async function pull(uid) {
  // from the server only: a cached "no save" would upload this browser's progress over the account's
  const s = await within(fb.f.getDocFromServer(fb.f.doc(fb.db, 'saves', uid)), 10000);
  if (!s.exists()) return false;
  const data = JSON.parse(s.data().data || '{}');
  Object.keys(snapshot()).forEach((k) => localStorage.removeItem(k));
  for (const [k, v] of Object.entries(data)) if (ours(k)) localStorage.setItem(k, v);
  return true;
}

const MSG = {
  'auth/invalid-credential': 'WRONG NAME OR PASSWORD (NEW? PRESS REGISTER)',
  'auth/wrong-password': 'WRONG NAME OR PASSWORD',
  'auth/user-not-found': 'NO SUCH DRIVER (PRESS REGISTER)',
  'auth/email-already-in-use': 'THAT NAME IS TAKEN',
  'auth/weak-password': 'PASSWORD: 6 OR MORE LETTERS',
  'auth/too-many-requests': 'TOO MANY TRIES, WAIT A BIT',
  'auth/network-request-failed': 'OFFLINE, TRY AGAIN',
  'auth/configuration-not-found': 'ACCOUNTS NOT SET UP YET (FIREBASE SIGN-IN OFF)',
  'auth/operation-not-allowed': 'ACCOUNTS NOT SET UP YET (FIREBASE SIGN-IN OFF)',
  'permission-denied': 'SAVE SERVER REFUSED (FIRESTORE SETUP)',
  'timeout': 'SAVE SERVER NOT ANSWERING, TRY AGAIN',
};
const fail = (e) => new Error(MSG[e?.code] ?? 'COULD NOT REACH THE SERVER');
const check = (name, pass) => {
  if (!userId(name)) throw new Error('ACCOUNT NAMES NEED A LETTER OR DIGIT (A-Z, 0-9)');
  if (!pass) throw new Error('TYPE A PASSWORD');
};

export const account = {
  enabled: !!FIREBASE,
  get user() { return fb?.auth.currentUser ? localStorage.getItem(NAME_KEY) || null : null; },
  ready: null,
  async login(name, pass) {
    check(name, pass);
    await account.ready;
    let cred;
    try { cred = await fb.a.signInWithEmailAndPassword(fb.auth, email(name), pass); } catch (e) { throw fail(e); }
    // the cloud save replaces this browser's; a first log-in with no save keeps it and uploads it
    let had = false;
    try { had = await pull(cred.user.uid); } catch (e) { await fb.a.signOut(fb.auth); throw fail(e); }
    localStorage.setItem(NAME_KEY, name);
    if (!had) await within(push(), 8000).catch(() => {});
  },
  async register(name, pass) {
    check(name, pass);
    await account.ready;
    try { await fb.a.createUserWithEmailAndPassword(fb.auth, email(name), pass); } catch (e) { throw fail(e); }
    localStorage.setItem(NAME_KEY, name); // this browser's progress becomes the account's
    await within(push(), 8000).catch(() => {}); // (if it times out, Firestore keeps retrying in the background)
  },
  async logout() {
    await within(push(), 5000).catch(() => {});
    await fb?.a.signOut(fb.auth);
    localStorage.removeItem(NAME_KEY);
  },
};

if (FIREBASE) {
  account.ready = (async () => {
    const [app, a, f] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map((m) => import(SDK + m)));
    const fa = app.initializeApp(FIREBASE);
    fb = { auth: a.getAuth(fa), db: f.getFirestore(fa), a, f };
    await fb.auth.authStateReady();
    // Any game key written while logged in is uploaded 3 s later (one write per burst).
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      set.call(this, k, v);
      if (this === localStorage && ours(k) && fb.auth.currentUser) { clearTimeout(timer); timer = setTimeout(() => push().catch(() => {}), 3000); }
    };
    addEventListener('pagehide', () => { if (timer) push().catch(() => {}); });
  })().catch((e) => { console.warn('accounts offline:', e); account.enabled = false; });
}

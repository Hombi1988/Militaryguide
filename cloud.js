// Quelle von cloud.bundle.js – buendeln mit:
// npx esbuild src/cloud.js --bundle --minify --format=iife --target=es2019 --outfile=site/cloud.bundle.js
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, setDoc, updateDoc, deleteDoc, getDoc, getDocs, collection } from 'firebase/firestore/lite';

const COL = { ex: 'exercises', en: 'entries', pl: 'plans', pp: 'people', ph: 'photos' };
let auth, db;
const limit = (p, ms = 20000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('Zeit abgelaufen'), { code: 'timeout' })), ms))]);

function init() {
  if (db) return;
  const app = initializeApp(window.FIREBASE_CONFIG);
  auth = getAuth(app); db = getFirestore(app);
  if (location.hostname === 'localhost' && new URLSearchParams(location.search).get('emu') === '1') {
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, 'localhost', 8080);
  }
}
async function ready() {
  init();
  await limit(auth.authStateReady());
  if (!auth.currentUser) await limit(signInAnonymously(auth));
}
async function join(code) {
  await ready();
  let last;
  for (const role of ['m', 'f']) {
    try { await limit(setDoc(doc(db, 'roles', auth.currentUser.uid), { role, code })); return role; }
    catch (e) { last = e; if (e.code !== 'permission-denied') throw e; }
  }
  throw last;
}
async function run(op, data) {
  const r = doc(db, COL[op.col], op.id);
  try { await limit(op.op === 'del' ? deleteDoc(r) : op.op === 'upd' ? updateDoc(r, op.data) : setDoc(r, data || op.data), 45000); }
  catch (e) {
    // Aenderung an etwas, das der andere inzwischen geloescht hat
    if (op.op === 'upd' && e.code === 'permission-denied' && !(await limit(getDoc(r))).exists()) throw Object.assign(new Error('weg'), { code: 'not-found' });
    throw e;
  }
}
async function pull() {
  const out = {};
  await Promise.all(['ex', 'en', 'pl', 'pp'].map(async k => {
    out[k] = {}; (await limit(getDocs(collection(db, COL[k])))).forEach(d => { out[k][d.id] = d.data(); });
  }));
  return out;
}
async function photo(id) { const d = await limit(getDoc(doc(db, COL.ph, id)), 45000); return d.exists() ? d.data().data : null; }
window.CloudLib = { ready, join, run, pull, photo };

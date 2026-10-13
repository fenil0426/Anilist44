'use strict';

/* =========================================================
   AniHub — anime watchlist tracker, seasonal calendar,
   characters, Google sign-in with cloud sync.
   Data: AniList GraphQL API (public, no key needed)
   Accounts: Firebase Auth + Firestore (optional, see SETUP.md)
   ========================================================= */

const API = 'https://graphql.anilist.co';
const FIREBASE_VERSION = '10.12.2';
const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const modal = $('#modal');
const modalBody = $('#modalBody');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* ---------- Storage (wrapped: may be unavailable in private mode) ---------- */
const store = {
  get(key, fallback, area = localStorage) {
    try { const v = area.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, val, area = localStorage) {
    try { area.setItem(key, JSON.stringify(val)); } catch { /* storage full or blocked */ }
  },
};

/* ---------- Kinds, statuses, units ---------- */
const KINDS = ['anime', 'manga', 'novel'];
const KIND_LABEL = { anime: 'Anime', manga: 'Manga', novel: 'Light Novel' };
const UNIT_FOR = { anime: 'ep', manga: 'ch', novel: 'vol' };
const UNIT_SHORT = { ep: 'Ep', ch: 'Ch', vol: 'Vol' };
const UNIT_PLURAL = { ep: 'eps', ch: 'ch', vol: 'vols' };
const STATUS_KEYS = ['watching', 'plan', 'completed', 'dropped'];
const STATUS_TEXT = {
  anime: { watching: 'Watching', plan: 'Plan to Watch', completed: 'Completed', dropped: 'Dropped' },
  read: { watching: 'Reading', plan: 'Plan to Read', completed: 'Completed', dropped: 'Dropped' },
  all: { watching: 'In Progress', plan: 'Planned', completed: 'Completed', dropped: 'Dropped' },
};
const statusLabel = (s, kind = 'anime') =>
  STATUS_TEXT[kind === 'anime' ? 'anime' : kind === 'all' ? 'all' : 'read'][s] || '';

/* ---------- Saved data: list, favourite characters, deletion markers ---------- */
const LIST_KEY = 'anihub.list';
const FAV_KEY = 'anihub.favChars';
const DEL_KEY = 'anihub.deleted';

// Every item goes through here (local storage, cloud, imports) so the shape is always valid.
function fixItem(id, i) {
  if (!i || !i.title || !STATUS_KEYS.includes(i.status)) return null;
  const kind = KINDS.includes(i.kind) ? i.kind : 'anime';
  return {
    id: Number(i.id ?? id),
    kind,
    title: String(i.title),
    image: String(i.image || ''),
    total: Number(i.total ?? i.episodes) || null,
    unit: UNIT_SHORT[i.unit] ? i.unit : UNIT_FOR[kind],
    status: i.status,
    progress: Math.max(0, Number(i.progress) || 0),
    addedAt: Number(i.addedAt) || Date.now(),
    updatedAt: Number(i.updatedAt) || Date.now(),
  };
}
function fixList(raw) {
  const out = {};
  for (const [id, i] of Object.entries(raw || {})) { const f = fixItem(id, i); if (f && f.id) out[f.id] = f; }
  return out;
}
function fixFavs(raw) {
  const out = {};
  for (const [id, c] of Object.entries(raw || {})) {
    if (c?.name) out[Number(id)] = { id: Number(id), name: String(c.name), image: String(c.image || '') };
  }
  return out;
}
function fixDeleted(raw) {
  const out = {};
  const cutoff = Date.now() - 180 * 86400e3;
  for (const [id, t] of Object.entries(raw || {})) if (Number(t) > cutoff) out[id] = Number(t);
  return out;
}

let list = fixList(store.get(LIST_KEY, {}));
let favChars = fixFavs(store.get(FAV_KEY, {}));
let deleted = fixDeleted(store.get(DEL_KEY, {}));

// The previous version of the site (same address) kept lists under different keys.
// Carry them over once so nobody loses their list; "On Hold" becomes "Watching".
(function migratePreviousVersion() {
  const OLD_LIST_KEY = 'anihub_watchlist_v1';
  const OLD_FAV_KEY = 'anihub_fav_chars_v1';
  const oldList = store.get(OLD_LIST_KEY, null);
  const oldFavs = store.get(OLD_FAV_KEY, null);
  if (!oldList && !oldFavs) return;
  const mapped = {};
  for (const [id, i] of Object.entries(oldList || {})) {
    if (i) mapped[id] = { ...i, status: i.status === 'on_hold' ? 'watching' : i.status };
  }
  for (const [id, item] of Object.entries(fixList(mapped))) {
    if (!list[id] || item.updatedAt > list[id].updatedAt) list[id] = item;
  }
  favChars = { ...fixFavs(oldFavs), ...favChars };
  saveLocal();
  try { localStorage.removeItem(OLD_LIST_KEY); localStorage.removeItem(OLD_FAV_KEY); } catch { /* blocked */ }
})();

function saveLocal() {
  store.set(LIST_KEY, list);
  store.set(FAV_KEY, favChars);
  store.set(DEL_KEY, deleted);
}
function persist() {
  saveLocal();
  scheduleCloudSave();
}

/* ---------- AniList client: serialised + gently throttled ---------- */
let lastCall = 0;
let chain = Promise.resolve();
function gql(query, variables = {}) {
  const run = async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const wait = lastCall + 350 - Date.now();
      if (wait > 0) await sleep(wait);
      lastCall = Date.now();
      let res;
      try {
        res = await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ query, variables }),
        });
      } catch {
        throw new Error('Could not reach AniList. Check your internet connection.');
      }
      if (res.status === 429) {
        const retry = Number(res.headers.get('Retry-After')) || 5 * (attempt + 1);
        await sleep(Math.min(retry, 30) * 1000);
        continue;
      }
      if (res.status >= 500) { await sleep(1500 * (attempt + 1)); continue; }
      const json = await res.json().catch(() => null);
      if (!res.ok || !json || json.errors) {
        throw new Error(json?.errors?.[0]?.message ? `AniList: ${json.errors[0].message}` : `AniList returned an error (${res.status}).`);
      }
      return json.data;
    }
    throw new Error('AniList is busy right now. Please try again in a minute.');
  };
  const p = chain.then(run, run);
  chain = p.catch(() => {});
  return p;
}

const MEDIA_FIELDS = `
  id type format status
  title { romaji english }
  coverImage { extraLarge large }
  episodes chapters volumes averageScore seasonYear genres siteUrl
  startDate { year }
  description(asHtml: false)
  nextAiringEpisode { airingAt episode }
  trailer { id site }
  externalLinks { site url type icon color }`;

const CHAR_FIELDS = `
  id
  name { full native alternative }
  image { large }
  description(asHtml: false)
  favourites siteUrl
  media(perPage: 6, sort: POPULARITY_DESC, type: ANIME) {
    edges { characterRole node { id title { romaji english } } }
  }`;

const KIND_FILTER = { anime: 'type: ANIME' };

/* ---------- Normalisers ---------- */
const animeCache = new Map();
const FORMATS = {
  TV: 'TV', TV_SHORT: 'TV Short', MOVIE: 'Movie', SPECIAL: 'Special', OVA: 'OVA', ONA: 'ONA', MUSIC: 'Music',
  MANGA: 'Manga', NOVEL: 'Light Novel', ONE_SHOT: 'One-shot',
};
const MEDIA_STATUS = {
  FINISHED: 'Finished', RELEASING: 'Airing', NOT_YET_RELEASED: 'Upcoming', CANCELLED: 'Cancelled', HIATUS: 'On hiatus',
};

// AniList descriptions mix HTML, markdown links and ~!spoiler!~ blocks. Reduce to plain text.
function cleanText(s) {
  if (!s) return '';
  const md = s
    .replace(/~!([\s\S]*?)!~/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(__|\*\*)(.*?)\1/g, '$2');
  const text = new DOMParser().parseFromString(md, 'text/html').body.textContent || '';
  return text.replace(/\(Source:[^)]*\)/gi, '').replace(/\n{3,}/g, '\n\n').trim();
}

const kindOf = m => m.type === 'MANGA' ? (m.format === 'NOVEL' ? 'novel' : 'manga') : 'anime';

function normMedia(m, cache = true) {
  const kind = kindOf(m);
  const unit = UNIT_FOR[kind];
  const total = kind === 'anime' ? m.episodes : kind === 'novel' ? m.volumes : m.chapters;
  const item = {
    id: m.id,
    kind,
    unit,
    total: total ?? null,
    chapters: m.chapters ?? null,
    volumes: m.volumes ?? null,
    title: m.title.english || m.title.romaji,
    altTitle: m.title.english && m.title.romaji !== m.title.english ? m.title.romaji : '',
    image: m.coverImage?.extraLarge || m.coverImage?.large || '',
    score: m.averageScore ? m.averageScore / 10 : null,
    type: FORMATS[m.format] || '',
    year: m.seasonYear || m.startDate?.year || null,
    status: m.status === 'RELEASING' && kind !== 'anime' ? 'Publishing' : MEDIA_STATUS[m.status] || '',
    synopsis: cleanText(m.description),
    genres: m.genres || [],
    next: m.nextAiringEpisode ? { at: m.nextAiringEpisode.airingAt * 1000, ep: m.nextAiringEpisode.episode } : null,
    trailerId: m.trailer?.site === 'youtube' && m.trailer.id ? m.trailer.id : null,
    watch: watchLinks(m.externalLinks),
    url: m.siteUrl || `https://anilist.co/${kind === 'anime' ? 'anime' : 'manga'}/${m.id}`,
  };
  if (cache) animeCache.set(item.id, item);
  return item;
}

// Official streaming services AniList lists for a show (one button per service).
function watchLinks(links) {
  const seen = new Set();
  return (links || []).filter(l => l && l.type === 'STREAMING' && /^https:\/\//.test(l.url || '') && l.site && !seen.has(l.site) && seen.add(l.site))
    .map(l => ({
      site: String(l.site).slice(0, 40),
      url: l.url,
      icon: /^https:\/\//.test(l.icon || '') ? l.icon : '',
      color: /^#[0-9a-f]{6}$/i.test(l.color || '') ? l.color : '',
    }));
}

function normChar(c) {
  return {
    id: c.id,
    name: c.name.full,
    kanji: c.name.native || '',
    image: c.image?.large || '',
    about: cleanText(c.description),
    favorites: c.favourites || 0,
    nicknames: (c.name.alternative || []).filter(Boolean),
    url: c.siteUrl || `https://anilist.co/character/${c.id}`,
    anime: (c.media?.edges || []).map(e => ({
      id: e.node.id,
      title: e.node.title.english || e.node.title.romaji,
      role: (e.characterRole || '').toLowerCase(),
    })),
  };
}

const dedupe = arr => {
  const seen = new Set();
  return (arr || []).filter(a => !seen.has(a.id) && seen.add(a.id));
};

function mediaMeta(a) {
  const amount = a.total
    ? `${a.total} ${a.total === 1 ? a.unit : UNIT_PLURAL[a.unit]}`
    : a.kind !== 'anime' && a.status === 'Publishing' ? 'Ongoing' : null;
  return [a.kind === 'anime' ? a.type : KIND_LABEL[a.kind], amount, a.year].filter(Boolean).join(' · ');
}

/* ---------- List operations ---------- */
function setStatus(a, status) {
  const cur = list[a.id];
  const item = fixItem(a.id, {
    id: a.id,
    kind: a.kind || cur?.kind,
    title: a.title,
    image: a.image,
    total: a.total ?? cur?.total,
    unit: a.unit || cur?.unit,
    status,
    progress: cur?.progress ?? 0,
    addedAt: cur?.addedAt ?? Date.now(),
    updatedAt: Date.now(),
  });
  if (status === 'completed' && item.total) item.progress = item.total;
  list[a.id] = item;
  delete deleted[a.id];
  persist();
  toast(cur ? `Moved to ${statusLabel(status, item.kind)}` : `Added to ${statusLabel(status, item.kind)}`);
}

function removeFromList(id) {
  const item = list[id];
  if (!item) return;
  delete list[id];
  deleted[id] = Date.now(); // remembered so other devices don't bring it back when syncing
  persist();
  toast(`Removed “${item.title}”`);
}

function stepProgress(id, delta) {
  const item = list[id];
  if (!item) return;
  const max = item.total || Infinity;
  item.progress = Math.max(0, Math.min(max, item.progress + delta));
  if (item.progress > 0 && item.status === 'plan') item.status = 'watching';
  if (item.total && item.progress === item.total && item.status !== 'completed') {
    item.status = 'completed';
    toast(`Finished “${item.title}”! 🎉`);
  }
  item.updatedAt = Date.now();
  persist();
}

/* =========================================================
   Accounts: Google sign-in + Firestore sync (optional)
   ========================================================= */
const cloud = {
  status: 'off', // off (not configured) | loading | ready | error
  user: null,
  fb: null,
  ref: null,
  unsub: null,
  timer: null,
  syncing: false,
  saveFailed: false,
  justSignedIn: false,
};
let accountMenuOpen = false;

const GOOGLE_G = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

let cloudReadyDone;
const cloudReady = new Promise(r => { cloudReadyDone = r; });

async function initCloud() {
  const cfg = window.ANIHUB_FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) { cloud.status = 'off'; renderAccount(); cloudReadyDone(); return; }
  cloud.status = 'loading';
  renderAccount();
  try {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`),
    ]);
    const fbApp = appMod.initializeApp(cfg);
    cloud.fb = { auth: authMod.getAuth(fbApp), db: fsMod.getFirestore(fbApp), authMod, fsMod };
    cloud.status = 'ready';
    authMod.getRedirectResult(cloud.fb.auth).catch(err => toast(authErrorText(err)));
    authMod.onAuthStateChanged(cloud.fb.auth, onUser);
  } catch (err) {
    console.error(err);
    cloud.status = 'error';
  }
  renderAccount();
  cloudReadyDone();
}

function authErrorText(err) {
  switch (err?.code) {
    case 'auth/unauthorized-domain': return 'This website address is not authorised in Firebase yet (see SETUP.md, step 3).';
    case 'auth/network-request-failed': return 'Network error — check your connection and try again.';
    case 'auth/operation-not-allowed': return 'Google sign-in is not enabled in Firebase yet (see SETUP.md, step 2).';
    default: return 'Sign-in failed. Please try again.';
  }
}

async function signIn() {
  if (cloud.status === 'off') { showSetupHelp(); return; }
  if (cloud.status !== 'ready') {
    toast(cloud.status === 'error' ? 'Sign-in failed to load. Refresh the page and try again.' : 'Sign-in is still loading…');
    return;
  }
  const { auth, authMod } = cloud.fb;
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  cloud.justSignedIn = true;
  try {
    await authMod.signInWithPopup(auth, provider);
  } catch (err) {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
      await authMod.signInWithRedirect(auth, provider);
      return;
    }
    cloud.justSignedIn = false;
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return;
    toast(authErrorText(err));
  }
}

async function signOutUser() {
  if (!cloud.user) return;
  accountMenuOpen = false;
  clearTimeout(cloud.timer);
  await pushCloud(); // flush anything not yet saved
  await cloud.fb.authMod.signOut(cloud.fb.auth);
}

// Merge two lists: newest edit of each show wins; deletions win over older edits.
function mergeLists(a, b, del) {
  const out = {};
  for (const src of [a, b]) {
    for (const [id, item] of Object.entries(src)) {
      if (del[id] && del[id] >= item.updatedAt) continue;
      if (!out[id] || item.updatedAt > out[id].updatedAt) out[id] = item;
    }
  }
  return out;
}

async function onUser(user) {
  cloud.unsub?.();
  cloud.unsub = null;
  const wasSignedIn = !!cloud.user;
  cloud.user = user;
  cloud.ref = null;

  if (!user) {
    if (wasSignedIn) {
      // Clear this device so the next person using it doesn't see the list. It's safe in the cloud.
      list = {}; favChars = {}; deleted = {};
      saveLocal();
      toast('Signed out — your list is saved to your account');
      rerender();
    }
    renderAccount();
    renderReviewForm();
    renderReviewList();
    watchMyScores();
    return;
  }

  cloud.syncing = true;
  renderAccount();
  const { db, fsMod } = cloud.fb;
  cloud.ref = fsMod.doc(db, 'users', user.uid);
  try {
    const snap = await fsMod.getDoc(cloud.ref);
    const remote = snap.exists() ? snap.data() : {};
    const remoteDeleted = fixDeleted(remote.deleted);
    for (const [id, t] of Object.entries(remoteDeleted)) deleted[id] = Math.max(deleted[id] || 0, t);
    // Anything added on this device before signing in is kept and merged into the account.
    list = mergeLists(fixList(remote.list), list, deleted);
    favChars = { ...fixFavs(remote.favChars), ...favChars };
    saveLocal();
    await pushCloud();
    cloud.unsub = fsMod.onSnapshot(cloud.ref, s => {
      if (s.metadata.hasPendingWrites || !s.exists()) return;
      const d = s.data();
      list = fixList(d.list);
      favChars = fixFavs(d.favChars);
      deleted = fixDeleted(d.deleted);
      saveLocal();
      rerender();
    }, err => console.error(err));
    if (cloud.justSignedIn) toast(`Signed in as ${user.displayName || 'you'} ☁`);
  } catch (err) {
    console.error(err);
    cloud.saveFailed = true;
    toast('Could not load your saved list — check the Firestore setup (SETUP.md, steps 4–5).');
  }
  cloud.justSignedIn = false;
  cloud.syncing = false;
  renderAccount();
  rerender();
  renderReviewForm();
  renderReviewList();
  watchMyScores();
}

function scheduleCloudSave() {
  if (!cloud.user) return;
  clearTimeout(cloud.timer);
  cloud.syncing = true;
  renderAccount();
  cloud.timer = setTimeout(pushCloud, 700);
}

async function pushCloud() {
  if (!cloud.user || !cloud.ref) return;
  const { fsMod } = cloud.fb;
  try {
    await fsMod.setDoc(cloud.ref, { list, favChars, deleted, updatedAt: fsMod.serverTimestamp() });
    cloud.saveFailed = false;
  } catch (err) {
    console.error(err);
    if (!cloud.saveFailed) toast('Could not save to your account. It will retry on your next change.');
    cloud.saveFailed = true;
  }
  cloud.syncing = false;
  renderAccount();
}

function renderAccount() {
  const el = $('#account');
  if (!el) return;
  const u = cloud.user;
  if (!u) {
    el.innerHTML = `
      <button class="btn ghost small signin" data-sign-in ${cloud.status === 'loading' ? 'disabled' : ''}>
        ${GOOGLE_G}<span class="signin-long">Sign in with Google</span><span class="signin-short">Sign in</span>
      </button>`;
    return;
  }
  const initial = esc((u.displayName || u.email || '?').trim()[0].toUpperCase());
  const dot = cloud.saveFailed ? 'bad' : cloud.syncing ? 'busy' : '';
  el.innerHTML = `
    <button class="avatar-btn" data-account-menu aria-haspopup="true" aria-expanded="${accountMenuOpen}" aria-label="Account menu">
      ${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<span>${initial}</span>`}
      <i class="sync-dot ${dot}"></i>
    </button>
    ${accountMenuOpen ? `
      <div class="account-menu" role="menu">
        <p class="am-name">${esc(u.displayName || 'Signed in')}</p>
        ${u.email ? `<p class="am-mail">${esc(u.email)}</p>` : ''}
        <p class="am-sync ${dot}">${cloud.saveFailed ? '⚠ Last save failed — will retry' : cloud.syncing ? '↻ Saving…' : '☁ List synced to your account'}</p>
        <button class="btn ghost small" data-sign-out role="menuitem">Sign out</button>
      </div>` : ''}`;
}

function syncBanner() {
  if (cloud.user) {
    return `<div class="sync-banner ok">☁ Synced to <b>${esc(cloud.user.displayName || 'your')}</b>'s Google account — sign in on any device to see this list.</div>`;
  }
  return `<div class="sync-banner">
    <span>📱 Right now your list is only saved on this device. Sign in with Google to keep it safe and use it anywhere.</span>
    <button class="btn small" data-sign-in>${GOOGLE_G} Sign in</button>
  </div>`;
}

function showSetupHelp() {
  modalAnimeId = null;
  modalBody.innerHTML = `
    <button class="icon-btn modal-close" data-close aria-label="Close">✕</button>
    <h2 style="padding-right:48px;margin-bottom:10px">Sign-in isn't switched on yet</h2>
    <p>AniHub uses Google's free <b>Firebase</b> service to store lists for signed-in users. The site owner needs to connect it once:</p>
    <ol class="setup-steps">
      <li>Create a free Firebase project and turn on Google sign-in.</li>
      <li>Create a Firestore database and paste in the rules from <code>firestore.rules</code>.</li>
      <li>Paste the project's web config into <code>firebase-config.js</code> and redeploy.</li>
    </ol>
    <p class="sub">Full step-by-step instructions are in <code>SETUP.md</code>. Until then, lists are saved on each device.</p>`;
  if (!modal.open) modal.showModal();
}

/* ---------- Shared UI ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function mediaCard(a, extra = '') {
  const entry = list[a.id];
  const meta = mediaMeta(a);
  const addLabel = entry ? 'In your list' : `Add to ${statusLabel('plan', a.kind)}`;
  return `
    <article class="card" data-open="${a.id}" tabindex="0" aria-label="${esc(a.title)}">
      <div class="poster">
        ${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : ''}
        ${a.score ? `<span class="score">★ ${a.score.toFixed(1)}</span>` : ''}
        ${entry ? `<span class="badge">${esc(statusLabel(entry.status, entry.kind))}</span>` : ''}
        <button class="quick-add ${entry ? 'added' : ''}" data-quick-add="${a.id}" aria-label="${addLabel}" title="${addLabel}">${entry ? '✓' : '+'}</button>
      </div>
      <div class="card-body">
        <h3 class="card-title">${esc(a.title)}</h3>
        ${meta ? `<p class="card-meta">${esc(meta)}</p>` : ''}
        ${extra}
      </div>
    </article>`;
}

const skeletonGrid = (n = 12) => `<div class="grid">${'<div class="skeleton"></div>'.repeat(n)}</div>`;
const errorBox = (msg, retryAttr) => `
  <div class="error"><span>${esc(msg)}</span>
  <button class="btn small ghost" ${retryAttr}>Try again</button></div>`;

/* ---------- Detail modal ---------- */
let modalAnimeId = null;

async function openMedia(id) {
  id = Number(id);
  modalAnimeId = id;
  let a = animeCache.get(id);
  if (!a || a.trailerId === undefined || a.watch === undefined) {
    modalBody.innerHTML = `<p class="loading-note" style="margin:0">Loading…</p>`;
    if (!modal.open) modal.showModal();
    try {
      a = normMedia((await gql(`query ($id: Int) { Media(id: $id) { ${MEDIA_FIELDS} } }`, { id })).Media);
    } catch (err) {
      modalBody.innerHTML = `<button class="icon-btn modal-close" data-close aria-label="Close">✕</button>
        <p style="margin:0;padding-right:48px">${esc(err.message)}</p>`;
      return;
    }
    if (modalAnimeId !== id) return;
  }
  renderModal(a);
  if (!modal.open) modal.showModal();
  modalBody.scrollTop = 0;
  modal.scrollTop = 0;
  watchReviews(a.id);
}

// Full render: only when a show is opened. Later updates touch just the status area and
// the reviews, so a playing trailer or a half-written review is never wiped out.
function renderModal(a) {
  if (!a) return;
  modalAnimeId = a.id;
  const meta = [a.type, a.total ? `${a.total} episodes` : null, a.status, a.year,
    a.score ? `★ ${a.score.toFixed(1)}` : null].filter(Boolean).join(' · ');
  const nextLine = a.next
    ? `<p class="meta" style="color:var(--accent);font-weight:600">Episode ${a.next.ep} airs ${esc(fmtDate(a.next.at))}, ${esc(fmtTime(a.next.at))} · <span data-at="${a.next.at}">${fmtCountdown(a.next.at - Date.now())}</span></p>`
    : '';
  modalBody.innerHTML = `
    <button class="icon-btn modal-close" data-close aria-label="Close">✕</button>
    <div class="detail">
      <div class="detail-side">
        ${a.image ? `<img src="${esc(a.image)}" alt="">` : ''}
        ${a.trailerId ? `<button class="btn trailer-btn" data-trailer-toggle aria-expanded="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>Watch Trailer</span></button>` : ''}
      </div>
      <div>
        <h2>${esc(a.title)}</h2>
        ${a.altTitle ? `<p class="alt">${esc(a.altTitle)}</p>` : '<div style="height:10px"></div>'}
        ${a.genres.length ? `<div class="chips">${a.genres.map(g => `<span class="chip">${esc(g)}</span>`).join('')}</div>` : ''}
        <p class="meta">${esc(meta)}</p>
        ${nextLine}
        <div id="modalStatus">${modalStatusHTML(a)}</div>
        ${watchHTML(a)}
        ${a.synopsis ? `<p class="synopsis">${esc(a.synopsis)}</p>` : ''}
      </div>
    </div>
    <div class="trailer" id="trailerBox" hidden></div>
    <section class="reviews" id="reviews">
      <h3 class="reviews-title">Reviews</h3>
      <div id="reviewSummary"></div>
      <div id="reviewForm"></div>
      <div id="reviewList"></div>
    </section>`;
  renderReviewForm();
  renderReviewList();
}

function watchHTML(a) {
  if (!a.watch?.length) {
    return a.status === 'Upcoming' ? '' : '<p class="watch-none">No official streaming links listed yet.</p>';
  }
  return `
    <div class="watch">
      <p class="watch-title">Where to watch</p>
      <div class="watch-links">
        ${a.watch.map(l => `
          <a class="watch-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"${l.color ? ` style="--brand:${l.color}"` : ''}>
            ${l.icon ? `<img src="${esc(l.icon)}" alt="" loading="lazy">` : ''}${esc(l.site)}</a>`).join('')}
      </div>
      <p class="watch-note">Availability depends on your country.</p>
    </div>`;
}

function modalStatusHTML(a) {
  const entry = list[a.id];
  return `
    <div class="status-picker" role="group" aria-label="List status">
      ${STATUS_KEYS.map(k => `<button class="pill ${entry?.status === k ? 'active' : ''}" data-set-status="${k}" data-id="${a.id}">${statusLabel(k)}</button>`).join('')}
    </div>
    ${entry ? `<button class="remove-link" data-modal-remove="${a.id}">Remove from my list</button>` : ''}`;
}

function refreshModalStatus() {
  const box = $('#modalStatus');
  const a = animeCache.get(modalAnimeId);
  if (box && a && modal.open) box.innerHTML = modalStatusHTML(a);
}

function toggleTrailer() {
  const box = $('#trailerBox');
  const btn = $('[data-trailer-toggle]');
  const a = animeCache.get(modalAnimeId);
  if (!box || !btn || !a?.trailerId) return;
  const opening = box.hidden;
  box.hidden = !opening;
  box.innerHTML = opening
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.trailerId)}?autoplay=1&rel=0"
        title="${esc(a.title)} trailer" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen></iframe>`
    : ''; // removing the iframe stops the video
  btn.querySelector('span').textContent = opening ? 'Hide Trailer' : 'Watch Trailer';
  btn.setAttribute('aria-expanded', String(opening));
  if (opening) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------- Public reviews (Firestore "reviews" collection, readable by everyone) ---------- */
// The signed-in person's own scores, used for "Mean Score" on My List.
const myScores = { map: {}, unsub: null };

function watchMyScores() {
  myScores.unsub?.();
  myScores.unsub = null;
  myScores.map = {};
  if (!cloud.user || cloud.status !== 'ready') { if (current === 'list') renderList(); return; }
  const { fsMod, db } = cloud.fb;
  const q = fsMod.query(fsMod.collection(db, 'reviews'), fsMod.where('uid', '==', cloud.user.uid), fsMod.limit(1000));
  myScores.unsub = fsMod.onSnapshot(q, snap => {
    const map = {};
    snap.docs.forEach(d => { const r = d.data(); if (Number.isInteger(r.score)) map[r.animeId] = r.score; });
    myScores.map = map;
    if (current === 'list') renderList();
  }, err => console.error(err));
}

const reviews = { animeId: null, state: 'idle', items: [], error: '', unsub: null, draftScore: 0, formFor: '' };
const REVIEW_MAX = 1000;

const myReview = () => cloud.user && reviews.items.find(r => r.uid === cloud.user.uid);
const safePhoto = url => (/^https:\/\//.test(url || '') ? url : '');

function stopReviews() {
  reviews.unsub?.();
  reviews.unsub = null;
}

async function watchReviews(animeId) {
  stopReviews();
  Object.assign(reviews, { animeId, state: 'loading', items: [], error: '', draftScore: 0, formFor: '' });
  renderReviewList();
  await cloudReady;
  if (reviews.animeId !== animeId) return;
  if (cloud.status !== 'ready') {
    reviews.state = 'off';
    renderReviewForm();
    renderReviewList();
    return;
  }
  const { fsMod, db } = cloud.fb;
  const q = fsMod.query(fsMod.collection(db, 'reviews'), fsMod.where('animeId', '==', animeId), fsMod.limit(200));
  reviews.unsub = fsMod.onSnapshot(q, snap => {
    if (reviews.animeId !== animeId) return;
    reviews.items = snap.docs.map(d => d.data())
      .filter(r => r && Number.isInteger(r.score) && r.score >= 1 && r.score <= 10 && typeof r.uid === 'string')
      .sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0));
    reviews.state = 'ready';
    renderReviewForm(); // only re-renders when the signed-in person or their review changed
    renderReviewList();
  }, err => {
    console.error(err);
    reviews.state = 'error';
    reviews.error = err.code === 'permission-denied'
      ? 'Reviews aren\'t switched on yet. The site owner needs to update the Firestore rules.'
      : 'Could not load reviews right now.';
    renderReviewList();
  });
}

function renderReviewList() {
  const summary = $('#reviewSummary');
  const listBox = $('#reviewList');
  if (!summary || !listBox || modalAnimeId !== reviews.animeId) return;
  const items = reviews.items;
  if (items.length) {
    const avg = items.reduce((n, r) => n + r.score, 0) / items.length;
    summary.innerHTML = `
      <div class="review-summary">
        <b>${avg.toFixed(1)}</b><span>/ 10</span>
        <small>from ${items.length} review${items.length === 1 ? '' : 's'}</small>
      </div>`;
  } else {
    summary.innerHTML = '';
  }
  if (reviews.state === 'loading') { listBox.innerHTML = '<p class="loading-note">Loading reviews…</p>'; return; }
  if (reviews.state === 'off') { listBox.innerHTML = '<p class="sub">Reviews are unavailable right now.</p>'; return; }
  if (reviews.state === 'error') { listBox.innerHTML = `<p class="sub">${esc(reviews.error)}</p>`; return; }
  if (!items.length) { listBox.innerHTML = '<p class="sub">No reviews yet. Be the first to rate this anime!</p>'; return; }
  listBox.innerHTML = items.map(r => {
    const mine = cloud.user && r.uid === cloud.user.uid;
    const name = String(r.name || 'Anonymous').slice(0, 60);
    const photo = safePhoto(r.photo);
    const when = r.updatedAt ? new Date(r.updatedAt).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : '';
    return `
      <article class="review ${mine ? 'mine' : ''}">
        ${photo ? `<img class="review-avatar" src="${esc(photo)}" alt="" referrerpolicy="no-referrer" loading="lazy">`
          : `<span class="review-avatar">${esc(name[0].toUpperCase())}</span>`}
        <div class="review-body">
          <div class="review-head">
            <b>${esc(name)}</b>${mine ? '<span class="tag">You</span>' : ''}
            <span class="review-score">★ ${r.score}/10</span>
            <time>${esc(when)}</time>
          </div>
          ${r.text ? `<p>${esc(String(r.text).slice(0, REVIEW_MAX))}</p>` : ''}
        </div>
      </article>`;
  }).join('');
}

function renderReviewForm() {
  const box = $('#reviewForm');
  if (!box || modalAnimeId !== reviews.animeId) return;
  const mine = myReview();
  const key = `${reviews.animeId}|${cloud.user?.uid || ''}|${mine ? mine.updatedAt : 'none'}|${reviews.state}`;
  if (key === reviews.formFor) return; // nothing changed: keep whatever is being typed
  reviews.formFor = key;

  if (cloud.status === 'off' || reviews.state === 'off') { box.innerHTML = ''; return; }
  if (!cloud.user) {
    box.innerHTML = `
      <div class="review-cta">
        <span>Sign in to rate this anime and share what you think.</span>
        <button class="btn small" data-sign-in>${GOOGLE_G} Sign in</button>
      </div>`;
    return;
  }
  reviews.draftScore = mine ? mine.score : 0;
  const text = mine?.text || '';
  box.innerHTML = `
    <form class="review-form" id="reviewFormEl">
      <p class="review-form-title">${mine ? 'Your review' : 'Rate this anime'}</p>
      <div class="score-pick" role="radiogroup" aria-label="Score from 1 to 10">
        ${Array.from({ length: 10 }, (_, i) => i + 1).map(n => `
          <button type="button" class="score-btn ${n === reviews.draftScore ? 'active' : ''}" data-score="${n}"
            role="radio" aria-checked="${n === reviews.draftScore}">${n}</button>`).join('')}
      </div>
      <textarea name="text" maxlength="${REVIEW_MAX}" rows="3" placeholder="What did you think? (optional)">${esc(text)}</textarea>
      <div class="review-actions">
        <span class="char-count">${text.length}/${REVIEW_MAX}</span>
        ${mine ? '<button type="button" class="btn ghost small" data-delete-review>Delete</button>' : ''}
        <button type="submit" class="btn small">${mine ? 'Update review' : 'Post review'}</button>
      </div>
      <p class="hint">Everyone can see your review, with your Google name and photo.</p>
    </form>`;
}

function pickScore(n) {
  reviews.draftScore = n;
  document.querySelectorAll('.score-btn').forEach(b => {
    const on = Number(b.dataset.score) === n;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', String(on));
  });
}

async function submitReview(form) {
  if (!cloud.user) { signIn(); return; }
  const animeId = reviews.animeId;
  const score = reviews.draftScore;
  if (!score) { toast('Pick a score from 1 to 10 first'); return; }
  const text = form.text.value.trim().slice(0, REVIEW_MAX);
  const u = cloud.user;
  const mine = myReview();
  const btn = form.querySelector('[type="submit"]');
  btn.disabled = true;
  const { fsMod, db } = cloud.fb;
  try {
    await fsMod.setDoc(fsMod.doc(db, 'reviews', `${animeId}_${u.uid}`), {
      animeId,
      uid: u.uid,
      name: (u.displayName || 'Anonymous').slice(0, 60),
      photo: safePhoto(u.photoURL).slice(0, 500),
      score,
      text,
      createdAt: mine?.createdAt || Date.now(),
      updatedAt: Date.now(),
    });
    toast(mine ? 'Review updated' : 'Review posted — thanks!');
  } catch (err) {
    console.error(err);
    toast(err.code === 'permission-denied'
      ? 'Reviews aren\'t switched on yet (Firestore rules need updating).'
      : 'Could not post your review. Please try again.');
    btn.disabled = false;
  }
}

async function deleteReview() {
  if (!cloud.user || !myReview()) return;
  if (!confirm('Delete your review?')) return;
  const { fsMod, db } = cloud.fb;
  try {
    await fsMod.deleteDoc(fsMod.doc(db, 'reviews', `${reviews.animeId}_${cloud.user.uid}`));
    toast('Review deleted');
  } catch (err) {
    console.error(err);
    toast('Could not delete your review. Please try again.');
  }
}

/* =========================================================
   VIEW: My List
   ========================================================= */
let listFilter = 'all';

function renderList() {
  const items = Object.values(list).sort((a, b) => b.updatedAt - a.updatedAt);
  const count = s => items.filter(i => i.status === s).length;
  const episodes = items.filter(i => i.unit === 'ep').reduce((n, i) => n + i.progress, 0);
  const shown = listFilter === 'all' ? items : items.filter(i => i.status === listFilter);
  const scores = Object.values(myScores.map);
  const mean = scores.length ? scores.reduce((n, s) => n + s, 0) / scores.length : null;

  app.innerHTML = `
    <section class="view-head">
      <div>
        <h1>My List</h1>
        <p class="sub">Track every show and the episode you're on.</p>
      </div>
    </section>

    ${syncBanner()}

    <div class="stats">
      <div class="stat"><b>${count('watching')}</b><span>Watching</span></div>
      <div class="stat"><b>${count('completed')}</b><span>Completed</span></div>
      <div class="stat"><b>${count('plan')}</b><span>Plan to Watch</span></div>
      <div class="stat"><b>${episodes}</b><span>Episodes watched</span></div>
      <div class="stat gold"><b>${mean ? `★ ${mean.toFixed(1)}` : '—'}</b><span>Mean Score</span>
        <small>${scores.length ? `Across ${scores.length} rated anime` : cloud.user ? 'Rate a show to start' : 'Sign in to rate shows'}</small></div>
    </div>

    <div class="filters" role="group" aria-label="Filter by status">
      ${[['all', 'All', items.length], ...STATUS_KEYS.map(k => [k, statusLabel(k), count(k)])]
        .map(([k, l, n]) => `<button class="pill ${listFilter === k ? 'active' : ''}" data-list-filter="${k}">${l}<span class="count">${n}</span></button>`).join('')}
    </div>

    ${shown.length ? `<ul class="rows">${shown.map(listRow).join('')}</ul>` : `
      <div class="empty">
        <div class="big">🌸</div>
        <h3>${items.length ? `Nothing in “${esc(statusLabel(listFilter))}” yet` : 'Your list is empty'}</h3>
        <p>Search for a show or browse what's airing this season.</p>
        <a class="btn" href="#search">Find anime</a>
        <a class="btn ghost" href="#season">This season</a>
      </div>`}`;
}

function listRow(i) {
  const pct = i.total ? Math.min(100, (i.progress / i.total) * 100) : (i.status === 'completed' ? 100 : 0);
  const unit = UNIT_SHORT[i.unit];
  return `
    <li class="row" data-status="${i.status}">
      ${i.image ? `<img class="row-img" src="${esc(i.image)}" alt="" loading="lazy" data-open="${i.id}">` : `<div class="row-img" data-open="${i.id}"></div>`}
      <div class="row-main">
        <h3 class="row-title" data-open="${i.id}" title="${esc(i.title)}">${esc(i.title)}</h3>
        <div class="row-controls">
          ${myScores.map[i.id] ? `<span class="my-score" title="Your score">★ ${myScores.map[i.id]}</span>` : ''}
          <select data-status-select="${i.id}" aria-label="Status for ${esc(i.title)}">
            ${STATUS_KEYS.map(k => `<option value="${k}" ${i.status === k ? 'selected' : ''}>${statusLabel(k, i.kind)}</option>`).join('')}
          </select>
          <div class="stepper">
            <button data-step="-1" data-id="${i.id}" aria-label="Back one ${unit}">−</button>
            <span>${unit} <b>${i.progress}</b> / ${i.total ?? '?'}</span>
            <button data-step="1" data-id="${i.id}" aria-label="Forward one ${unit}">+</button>
          </div>
        </div>
        <div class="bar"><span style="width:${pct}%"></span></div>
      </div>
      <button class="icon-btn danger" data-remove="${i.id}" aria-label="Remove ${esc(i.title)}">✕</button>
    </li>`;
}

/* =========================================================
   VIEW: Search
   ========================================================= */
const searchState = { kind: 'anime', q: '', results: null, loading: false, error: '', top: {}, topError: '', token: 0 };

function renderSearch() {
  app.innerHTML = `
    <section class="view-head">
      <div>
        <h1>Search</h1>
        <p class="sub">Find any anime and add it to your list.</p>
      </div>
    </section>
    <form class="searchbar" id="searchForm" role="search">
      <input type="search" name="q" placeholder="Try “Frieren”, “One Piece”, “Spy x Family”…"
        value="${esc(searchState.q)}" autocomplete="off" aria-label="Search anime">
      <button class="btn" type="submit">Search</button>
    </form>
    <div id="searchResults">${searchResultsHTML()}</div>`;
  if (!searchState.q && !searchState.top[searchState.kind] && !searchState.topError) loadTop();
}

function searchResultsHTML() {
  const kindName = 'anime';
  if (searchState.loading) return `<h2 class="section-title">Searching…</h2>${skeletonGrid(12)}`;
  if (searchState.error) return `<div style="margin-top:16px">${errorBox(searchState.error, 'data-retry-search')}</div>`;
  if (searchState.results) {
    if (!searchState.results.length) {
      return `<div class="empty" style="margin-top:16px"><div class="big">🔍</div><h3>No ${esc(kindName)} found for “${esc(searchState.q)}”</h3><p>Try the Japanese or English title.</p></div>`;
    }
    return `<h2 class="section-title">Results <small>${searchState.results.length} ${esc(kindName)}</small></h2>
      <div class="grid">${searchState.results.map(a => mediaCard(a)).join('')}</div>`;
  }
  if (searchState.topError) return `<div style="margin-top:16px">${errorBox(searchState.topError, 'data-retry-top')}</div>`;
  const top = searchState.top[searchState.kind];
  const sub = 'currently airing';
  if (!top) return `<h2 class="section-title">Trending ${esc(kindName)}</h2>${skeletonGrid(12)}`;
  return `<h2 class="section-title">Trending ${esc(kindName)} <small>${sub}</small></h2>
    <div class="grid">${top.map(a => mediaCard(a)).join('')}</div>`;
}

function refreshSearchResults() {
  const box = $('#searchResults');
  if (current === 'search' && box) box.innerHTML = searchResultsHTML();
}

async function loadTop() {
  const kind = searchState.kind;
  searchState.topError = '';
  try {
    const status = kind === 'anime' ? ', status: RELEASING' : '';
    const data = await gql(`query { Page(perPage: 18) {
      media(${KIND_FILTER[kind]}${status}, isAdult: false, sort: TRENDING_DESC) { ${MEDIA_FIELDS} } } }`);
    searchState.top[kind] = dedupe(data.Page.media).map(m => normMedia(m));
  } catch (err) {
    if (searchState.kind === kind) searchState.topError = err.message;
  }
  if (searchState.kind === kind) refreshSearchResults();
}

async function runSearch(q) {
  searchState.q = q.trim();
  const token = ++searchState.token;
  if (!searchState.q) {
    searchState.results = null;
    searchState.error = '';
    refreshSearchResults();
    if (!searchState.top[searchState.kind]) loadTop();
    return;
  }
  searchState.loading = true;
  searchState.error = '';
  refreshSearchResults();
  try {
    const data = await gql(`query ($q: String) { Page(perPage: 24) {
      media(search: $q, ${KIND_FILTER[searchState.kind]}, isAdult: false, sort: [SEARCH_MATCH, POPULARITY_DESC]) { ${MEDIA_FIELDS} } } }`,
      { q: searchState.q });
    if (token !== searchState.token) return;
    searchState.results = dedupe(data.Page.media).map(m => normMedia(m));
  } catch (err) {
    if (token !== searchState.token) return;
    searchState.error = err.message;
  }
  searchState.loading = false;
  refreshSearchResults();
}

/* =========================================================
   VIEW: This Season (airing calendar with countdowns)
   ========================================================= */
const seasonState = { items: null, loading: false, error: '', label: '', page: 0, onlyMine: false };
const SEASON_KEY = 'anihub.season.v5';
const DAY_MS = 86400e3;

function currentSeason() {
  const d = new Date();
  const season = ['WINTER', 'SPRING', 'SUMMER', 'FALL'][Math.floor(d.getMonth() / 3)];
  return { season, year: d.getFullYear(), label: `${season[0]}${season.slice(1).toLowerCase()} ${d.getFullYear()}` };
}

const startOfLocalDay = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

function fmtCountdown(ms) {
  if (ms <= 0) return 'Just aired';
  const m = Math.floor(ms / 60000);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mins = m % 60;
  if (d > 0) return `in ${d}d ${h}h`;
  if (h > 0) return `in ${h}h ${mins}m`;
  return `in ${mins}m`;
}

const fmtTime = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const fmtDate = t => new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

async function loadSeason(force = false) {
  const { season, year, label } = currentSeason();
  const cached = store.get(SEASON_KEY, null, sessionStorage);
  if (!force && cached && cached.label === label && Date.now() - cached.at < 30 * 60e3) {
    seasonState.items = cached.items;
    seasonState.label = label;
    cached.items.forEach(a => animeCache.set(a.id, a));
    return;
  }
  seasonState.loading = true;
  seasonState.error = '';
  seasonState.page = 0;
  const raw = [];
  try {
    // 1) Everything premiering this season.
    for (let page = 1; page <= 6; page++) {
      seasonState.page = page;
      if (current === 'season') renderSeason();
      const data = await gql(`query ($page: Int, $season: MediaSeason, $year: Int) {
        Page(page: $page, perPage: 50) {
          pageInfo { hasNextPage }
          media(season: $season, seasonYear: $year, type: ANIME, isAdult: false, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } } }`,
        { page, season, year });
      raw.push(...data.Page.media);
      if (!data.Page.pageInfo.hasNextPage) break;
    }
    // 2) Long-running shows still airing from earlier seasons (One Piece, etc.).
    const cont = await gql(`query { Page(perPage: 50) {
      media(type: ANIME, status: RELEASING, isAdult: false, sort: POPULARITY_DESC) { ${MEDIA_FIELDS} } } }`);
    raw.push(...cont.Page.media);

    seasonState.items = dedupe(raw).map(m => normMedia(m));
    seasonState.label = label;
    store.set(SEASON_KEY, { at: Date.now(), label, items: seasonState.items }, sessionStorage);
  } catch (err) {
    seasonState.error = err.message;
  }
  seasonState.loading = false;
}

function renderSeason() {
  const head = `
    <section class="view-head">
      <div>
        <h1>This Season <span style="color:var(--accent)">· ${esc(seasonState.label || currentSeason().label)}</span></h1>
        <p class="sub">What's airing, shown in your local time with live countdowns.</p>
      </div>
      <div class="head-actions">
        <label class="toggle"><input type="checkbox" data-only-mine ${seasonState.onlyMine ? 'checked' : ''}> Only shows in my list</label>
      </div>
    </section>`;

  if (seasonState.error) { app.innerHTML = head + errorBox(seasonState.error, 'data-retry-season'); return; }
  if (!seasonState.items) {
    app.innerHTML = head + `<p class="loading-note">Loading the airing schedule${seasonState.page > 1 ? ` (page ${seasonState.page})` : ''}…</p>${skeletonGrid(12)}`;
    if (!seasonState.loading) loadSeason().then(() => current === 'season' && renderSeason());
    return;
  }

  const now = Date.now();
  const today = startOfLocalDay(now);
  let pool = seasonState.items;
  if (seasonState.onlyMine) pool = pool.filter(a => list[a.id]);

  const groups = new Map();
  const unscheduled = [];
  for (const a of pool) {
    const t = a.next?.at;
    if (!t) { unscheduled.push(a); continue; }
    const offset = Math.max(0, Math.round((startOfLocalDay(t) - today) / DAY_MS));
    const key = offset > 6 ? 'later' : offset;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ a, t });
  }

  const label = (key, t) => key === 0 ? 'Today' : key === 1 ? 'Tomorrow' : key === 'later' ? 'Coming later'
    : new Date(t).toLocaleDateString([], { weekday: 'long' });

  const sections = [...groups.entries()]
    .sort(([a], [b]) => (a === 'later' ? 99 : a) - (b === 'later' ? 99 : b))
    .map(([key, rows]) => {
      rows.sort((x, y) => x.t - y.t || (y.a.score || 0) - (x.a.score || 0));
      const sub = key === 'later' ? `premieres & breaks · ${rows.length}` : `${fmtDate(rows[0].t)} · ${rows.length} show${rows.length === 1 ? '' : 's'}`;
      return `<h2 class="section-title">${esc(label(key, rows[0].t))} <small>${esc(sub)}</small></h2>
        <div class="grid">${rows.map(({ a, t }) => mediaCard(a, `
          <p class="airs"><span class="when">Ep ${a.next.ep} · ${esc(key === 'later' ? fmtDate(t) : fmtTime(t))}</span>
          <span class="countdown" data-at="${t}">${fmtCountdown(t - now)}</span></p>`)).join('')}</div>`;
    }).join('');

  const rest = unscheduled.length ? `
    <h2 class="section-title">Also this season <small>movies, finished & unscheduled · ${unscheduled.length}</small></h2>
    <div class="grid">${unscheduled.sort((x, y) => (y.score || 0) - (x.score || 0)).map(a => mediaCard(a)).join('')}</div>` : '';

  const empty = !pool.length ? `
    <div class="empty"><div class="big">📅</div>
      <h3>None of your shows are airing this season</h3>
      <p>Turn off the filter to browse everything airing now.</p></div>` : '';

  app.innerHTML = head + empty + sections + rest;
}

// Tick countdowns without re-rendering.
setInterval(() => {
  const now = Date.now();
  document.querySelectorAll('[data-at]').forEach(el => { el.textContent = fmtCountdown(Number(el.dataset.at) - now); });
}, 30000);

/* =========================================================
   VIEW: Characters (character of the day, random, saved)
   ========================================================= */
const charState = { daily: null, dailyError: '', current: null, loadingCurrent: false, currentError: '' };
const DAILY_KEY = 'anihub.daily.v4';

const localDayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / DAY_MS);
const hasRealImage = c => c.image?.large && !/default\.(jpg|png)/.test(c.image.large);

// A real line the character said in their anime, from AnimeChan (community-collected quotes).
// We fetch a few of their quotes and keep the most motivating one. Not every character is in
// their collection, so this can come back empty.
const QUOTE_LIST_API = 'https://api.animechan.io/v1/quotes?character=';
const UPLIFTING = /\b(dream|dreams|never give up|give up|keep (going|moving|walking)|forward|future|believe|stronger|strong|strength|courage|hope|goal|ambition|effort|work hard|try|grow|overcome|protect|fight|win|chance|challenge|regret|fear|path|journey|live|life|matter|set your heart|you can|i will|we will|become|yourself|surpass|limit|rise|keep)\b/gi;
const DOWNBEAT = /\b(scared|hide|lie in bed|do nothing|lazy|sleep|eat|food|hungry|kill you|stupid|idiot|hate|boring|whatever)\b/gi;

function upliftScore(text) {
  const up = (text.match(UPLIFTING) || []).length;
  const down = (text.match(DOWNBEAT) || []).length;
  const len = text.length;
  return up * 2 - down * 3 + (len >= 50 && len <= 260 ? 1 : 0);
}

async function fetchQuote(c) {
  const parts = c.name.trim().split(/\s+/);
  const names = [c.name, parts.length === 2 ? `${parts[1]} ${parts[0]}` : null].filter(Boolean);
  for (const name of names) {
    try {
      const res = await fetch(QUOTE_LIST_API + encodeURIComponent(name));
      if (res.status === 429) return null; // their free limit was reached; try again another day
      if (!res.ok) continue;
      const quotes = ((await res.json())?.data || [])
        .filter(q => q?.content)
        .map(q => ({ text: String(q.content).trim().slice(0, 600), anime: String(q.anime?.name || '').slice(0, 120) }));
      if (!quotes.length) continue;
      quotes.forEach(q => { q.score = upliftScore(q.text); });
      quotes.sort((x, y) => y.score - x.score);
      return quotes[0];
    } catch {
      return null;
    }
  }
  return null;
}

async function loadDaily() {
  const day = localDayNumber();
  const cached = store.get(DAILY_KEY, null);
  if (cached?.day === day && cached.char) { charState.daily = cached.char; return; }
  charState.dailyError = '';
  try {
    // Deterministic pick from the 250 most-loved characters, so everyone sees the same one today.
    const data = await gql(`query ($page: Int) { Page(page: $page, perPage: 25) {
      characters(sort: FAVOURITES_DESC) { ${CHAR_FIELDS} } } }`, { page: (day % 10) + 1 });
    const chars = data.Page.characters;
    // Prefer today's pick, but if they have no uplifting quote, try the next two in line.
    let pick = null;
    for (let k = 0; k < 3; k++) {
      const c = normChar(chars[(day * 7 + k) % chars.length]);
      c.quote = await fetchQuote(c);
      if (!pick || (c.quote && (!pick.quote || pick.quote.score <= 0))) pick = c;
      if (c.quote && c.quote.score > 0) break; // found an uplifting one
    }
    charState.daily = pick;
    store.set(DAILY_KEY, { day, char: charState.daily });
  } catch (err) {
    charState.dailyError = err.message;
  }
}

async function loadCharacter(idOrRandom) {
  charState.loadingCurrent = true;
  charState.currentError = '';
  if (current === 'characters') renderCharacters();
  try {
    if (idOrRandom === 'random') {
      // AniList has no "random" endpoint: pick a random spot among the ~3000 most-favourited characters.
      let pick = null;
      for (let i = 0; i < 4 && !pick; i++) {
        const data = await gql(`query ($page: Int) { Page(page: $page, perPage: 1) {
          characters(sort: FAVOURITES_DESC) { ${CHAR_FIELDS} } } }`, { page: 1 + Math.floor(Math.random() * 3000) });
        const c = data.Page.characters[0];
        if (c && hasRealImage(c)) pick = c;
      }
      if (!pick) throw new Error('Could not find a character — try again.');
      charState.current = normChar(pick);
      charState.current.quote = await fetchQuote(charState.current);
    } else {
      const data = await gql(`query ($id: Int) { Character(id: $id) { ${CHAR_FIELDS} } }`, { id: Number(idOrRandom) });
      charState.current = normChar(data.Character);
      charState.current.quote = await fetchQuote(charState.current);
    }
  } catch (err) {
    charState.currentError = err.message;
  }
  charState.loadingCurrent = false;
  if (current === 'characters') renderCharacters();
}

function trimAbout(text, max = 520) {
  return text.length > max ? text.slice(0, text.lastIndexOf(' ', max)) + '…' : text;
}

function charHero(c, eyebrow) {
  const fav = !!favChars[c.id];
  return `
    <article class="char-hero">
      ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.name)}">` : '<div></div>'}
      <div>
        <p class="eyebrow">${esc(eyebrow)}</p>
        <h2>${esc(c.name)}${c.kanji ? `<span class="kanji">${esc(c.kanji)}</span>` : ''}</h2>
        <p class="char-meta">♥ ${c.favorites.toLocaleString()} fans on AniList${c.nicknames.length ? ` · aka ${esc(c.nicknames.slice(0, 2).join(', '))}` : ''}</p>
        ${c.anime.length ? `<div class="chips">${c.anime.map(x =>
          `<button class="chip" data-open="${x.id}" title="${esc(x.role)} role">${esc(x.title)}</button>`).join('')}</div>` : ''}
        ${c.quote ? `
          <blockquote class="quote">
            <p>“${esc(c.quote.text)}”</p>
            <footer>— ${esc(c.name)}${c.quote.anime ? `, <cite>${esc(c.quote.anime)}</cite>` : ''}</footer>
          </blockquote>` : ''}
        ${c.about ? `<p class="about">${esc(trimAbout(c.about, c.quote ? 300 : 520))}</p>` : '<p class="about" style="color:var(--muted)">No bio yet.</p>'}
        <div class="actions">
          <button class="btn ${fav ? 'ghost fav on' : ''}" data-fav-char="${c.id}">${fav ? '♥ Saved' : '♡ Save character'}</button>
          <a class="btn ghost" href="${esc(c.url)}" target="_blank" rel="noopener">Full profile ↗</a>
        </div>
      </div>
    </article>`;
}

function renderCharacters() {
  const dateLabel = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const daily = charState.daily
    ? charHero(charState.daily, `Character of the Day · ${dateLabel}`)
    : charState.dailyError ? errorBox(charState.dailyError, 'data-retry-daily')
    : `<div class="char-hero"><div class="skeleton" style="aspect-ratio:3/4.4"></div><p class="loading-note">Picking today's character…</p></div>`;

  const discover = charState.loadingCurrent
    ? `<div class="char-hero"><div class="skeleton" style="aspect-ratio:3/4.4"></div><p class="loading-note">Finding someone…</p></div>`
    : charState.currentError ? errorBox(charState.currentError, 'data-random-char')
    : charState.current ? charHero(charState.current, 'Discovered') : '';

  const favs = Object.values(favChars);
  app.innerHTML = `
    <section class="view-head">
      <div>
        <h1>Characters</h1>
        <p class="sub">A new favourite every day, plus random discoveries.</p>
      </div>
      <div class="head-actions">
        <button class="btn" data-random-char ${charState.loadingCurrent ? 'disabled' : ''}>🎲 Random character</button>
      </div>
    </section>
    ${daily}
    ${discover ? `<div style="margin-top:20px">${discover}</div>` : ''}
    <h2 class="section-title">Saved characters <small>${favs.length}</small></h2>
    ${favs.length ? `<div class="grid">${favs.map(c => `
      <article class="card char-tile" data-show-char="${c.id}" tabindex="0">
        <div class="poster">${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy">` : ''}</div>
        <div class="card-body"><h3 class="card-title">${esc(c.name)}</h3></div>
      </article>`).join('')}</div>`
      : `<div class="empty"><div class="big">💖</div><h3>No saved characters yet</h3><p>Tap “Save character” on anyone you like.</p></div>`}`;

  if (!charState.daily && !charState.dailyError) {
    loadDaily().then(() => current === 'characters' && renderCharacters());
  }
}

function toggleFavChar(id) {
  id = Number(id);
  const c = [charState.daily, charState.current].find(x => x?.id === id) || favChars[id];
  if (!c) return;
  if (favChars[id]) { delete favChars[id]; toast(`Removed ${c.name}`); }
  else { favChars[id] = { id, name: c.name, image: c.image || '' }; toast(`Saved ${c.name} ♥`); }
  persist();
  renderCharacters();
}

/* =========================================================
   Router + global events
   ========================================================= */
const views = { list: renderList, search: renderSearch, season: renderSeason, characters: renderCharacters };
let current = 'list';

function route() {
  const v = location.hash.slice(1);
  current = views[v] ? v : 'list';
  document.querySelectorAll('[data-view]').forEach(a => {
    const on = a.dataset.view === current;
    a.classList.toggle('active', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  views[current]();
  window.scrollTo(0, 0);
}

function rerender() {
  if (current === 'search') refreshSearchResults(); // keep the search box focused
  else views[current]();
  refreshModalStatus();
}

document.addEventListener('click', e => {
  if (accountMenuOpen && !e.target.closest('#account')) { accountMenuOpen = false; renderAccount(); }

  const t = e.target.closest('button, [data-open], [data-show-char], [data-close]');
  if (!t) return;
  const d = t.dataset;

  if ('close' in d) { modal.close(); return; }
  if ('trailerToggle' in d) { toggleTrailer(); return; }
  if (d.score) { pickScore(Number(d.score)); return; }
  if ('deleteReview' in d) { deleteReview(); return; }
  if ('signIn' in d) { signIn(); return; }
  if ('signOut' in d) { signOutUser(); return; }
  if ('accountMenu' in d) { accountMenuOpen = !accountMenuOpen; renderAccount(); return; }
  if (d.quickAdd) {
    e.stopPropagation();
    const id = Number(d.quickAdd);
    if (list[id]) { openMedia(id); return; }
    const a = animeCache.get(id);
    if (!a) return;
    setStatus(a, 'plan');
    rerender();
    return;
  }
  if (d.setStatus) {
    const a = animeCache.get(Number(d.id));
    if (!a) return;
    setStatus(a, d.setStatus);
    rerender();
    return;
  }
  if (d.modalRemove) { removeFromList(d.modalRemove); rerender(); return; }
  if (d.remove) { removeFromList(d.remove); renderList(); return; }
  if (d.step) { stepProgress(d.id, Number(d.step)); renderList(); return; }
  if (d.listFilter) { listFilter = d.listFilter; renderList(); return; }
  if ('retrySearch' in d) { runSearch(searchState.q); return; }
  if ('retryTop' in d) { searchState.topError = ''; refreshSearchResults(); loadTop(); return; }
  if ('retrySeason' in d) { seasonState.error = ''; loadSeason(true).then(() => current === 'season' && renderSeason()); renderSeason(); return; }
  if ('retryDaily' in d) { charState.dailyError = ''; renderCharacters(); return; }
  if ('randomChar' in d) { loadCharacter('random'); return; }
  if (d.favChar) { toggleFavChar(d.favChar); return; }
  if (d.showChar) { loadCharacter(Number(d.showChar)); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (d.open) { openMedia(d.open); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && accountMenuOpen) { accountMenuOpen = false; renderAccount(); return; }
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = e.target.closest?.('.card[data-open], .card[data-show-char]');
  if (el && e.target === el) { e.preventDefault(); el.click(); }
});

document.addEventListener('input', e => {
  if (e.target.name === 'text' && e.target.form?.id === 'reviewFormEl') {
    const c = e.target.form.querySelector('.char-count');
    if (c) c.textContent = `${e.target.value.length}/${REVIEW_MAX}`;
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.statusSelect) {
    const item = list[t.dataset.statusSelect];
    if (item) setStatus(item, t.value);
    renderList();
  } else if ('onlyMine' in t.dataset) {
    seasonState.onlyMine = t.checked;
    renderSeason();
  }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'reviewFormEl') { e.preventDefault(); submitReview(e.target); return; }
  if (e.target.id !== 'searchForm') return;
  e.preventDefault();
  runSearch(new FormData(e.target).get('q') || '');
});

modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
modal.addEventListener('close', () => {
  modalAnimeId = null;
  stopReviews();
  reviews.animeId = null;
  modalBody.innerHTML = ''; // stops a playing trailer
});

/* ---------- Theme toggle ---------- */
const THEME_KEY = 'anihub.theme';
const savedTheme = store.get(THEME_KEY, null);
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
$('#themeToggle').addEventListener('click', () => {
  const isDark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = isDark ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  store.set(THEME_KEY, next);
});

window.addEventListener('hashchange', route);
renderAccount();
route();
initCloud();

'use strict';

/* =========================================================
   Anime Draft — online PvP for 2–4 players (AniHub)
   Games: Bleach, Jujutsu Kaisen, Demon Slayer, Brawl Stars, Marvel (MCU) (pvp-data*.js).
   Rooms live in Firestore: rooms/{CODE}. Every move is a
   transaction, so two players can never act at once.
   Add ?local=1 to the address to try the game alone on one
   device (no sign-in, nothing saved online).
   ========================================================= */

const FIREBASE_VERSION = '10.12.2';
const ANILIST = 'https://graphql.anilist.co';
const GAMES = window.DRAFT_GAMES;
const GAME_IDS = ['bleach', 'jjk', 'ds', 'bs', 'marvel'].filter(id => GAMES[id]);
for (const g of Object.values(GAMES)) g.byId = Object.fromEntries(g.chars.map(c => [c.id, c]));
const gameOf = r => GAMES[r?.game] || GAMES.bleach; // rooms made before multi-game support are Bleach
const MAX_PLAYERS = 4;
const MIN_PLAYERS = 2;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LEN = 5;

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* blocked */ } },
};

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* =========================================================
   Game rules (pure functions: room in → new room out)
   ========================================================= */
const emptySlots = G => Object.fromEntries(G.slots.map(s => [s.key, null]));
const currentUid = r => r.order[r.turn % r.order.length];
const totalTurns = r => r.order.length * gameOf(r).slots.length;
// Draft modes (every game lists `modes` in its data file):
//   single = draw 1 character a turn, with rerolls (default, and what older rooms use)
//   double = draw 2, keep 1 (the other goes back into the pool), no rerolls, 1 swap and 1 snatch per player.
//            Snatch: instead of drawing, take the card the previous player just skipped.
const modesOf = G => G.modes || null;
const modeInfo = (G, id) => modesOf(G)?.find(m => m.id === id) || null;
const modeOf = r => (r?.mode === 'double' && modeInfo(gameOf(r), 'double')) ? 'double' : 'single';
const isDouble = r => modeOf(r) === 'double';
const modeLabel = r => modesOf(gameOf(r)) ? modeInfo(gameOf(r), modeOf(r)).label : '';
const SWAPS_PER_PLAYER = 1;
const swapsUsed = (r, uid) => Number(r.swaps?.[uid]) || 0;
const swapsLeft = (r, uid) => isDouble(r) ? Math.max(0, SWAPS_PER_PLAYER - swapsUsed(r, uid)) : 0;
// Double Draft: when the last card is placed, anyone with a swap left gets one last chance to use it
// (status 'finalSwap'; r.finalPending = players still deciding). Then the results are shown.
const finishOrFinalSwap = (next) => {
  const pending = isDouble(next) ? next.order.filter(uid => swapsLeft(next, uid) > 0) : [];
  if (pending.length) { next.status = 'finalSwap'; next.finalPending = pending; }
  else next.status = 'done';
};
function swapSlots(next, r, me, action, G) {
  const a = G.slots.find(s => s.key === action.a);
  const b = G.slots.find(s => s.key === action.b);
  if (!a || !b || a.key === b.key) throw new GameError('Pick two different slots to swap.');
  const mine = r.slots[me.uid];
  if (!mine[a.key] || !mine[b.key]) throw new GameError('You can only swap two filled slots.');
  next.slots[me.uid][a.key] = mine[b.key];
  next.slots[me.uid][b.key] = mine[a.key];
  next.swaps = { ...(r.swaps || {}), [me.uid]: swapsUsed(r, me.uid) + 1 };
  next.last = `${me.name} swapped ${G.byId[mine[a.key]].name} ↔ ${G.byId[mine[b.key]].name} (${a.label} ↔ ${b.label})`;
}
const SNATCHES_PER_PLAYER = 1;
const snatchesUsed = (r, uid) => Number(r.snatches?.[uid]) || 0;
const snatchesLeft = (r, uid) => isDouble(r) ? Math.max(0, SNATCHES_PER_PLAYER - snatchesUsed(r, uid)) : 0;
// The card the previous player skipped, if I'm allowed to snatch it right now
const snatchable = (r, uid) => (isDouble(r) && r.skipped && r.skipped.by !== uid && !r.choices?.length
  && !r.used.includes(r.skipped.id) && snatchesLeft(r, uid) > 0) ? r.skipped : null;

// Rerolls per player depend on the game (Bleach has the biggest pool, so it gets 3). None in Double Draft.
// r.rerolls[uid] counts how many were used; old rooms stored true for "used".
const rerollMax = r => isDouble(r) ? 0 : (gameOf(r).rerolls ?? 1);
const rerollsUsed = (r, uid) => { const v = r.rerolls?.[uid]; return v === true ? 1 : (Number(v) || 0); };
const rerollsLeft = (r, uid) => Math.max(0, rerollMax(r) - rerollsUsed(r, uid));

// Grade of a character in a slot. Teammate value (tm) defaults to overall strength (ov);
// healers and supporters have a higher tm set in the data files.
const gradeOf = (c, stat) => c[stat] ?? (stat === 'tm' ? c.ov : 1);

function scoreFor(G, slots) {
  let total = 0;
  const parts = {};
  for (const s of G.slots) {
    const c = G.byId[slots?.[s.key]];
    parts[s.key] = c ? gradeOf(c, s.stat) : 0;
    total += parts[s.key];
  }
  return { total, parts };
}

function randomChar(G, used) {
  const pool = G.chars.filter(c => !used.includes(c.id));
  if (!pool.length) throw new GameError('No characters left in the pool.');
  // Weighted draw: everyone has weight 1 unless the data says otherwise (GOD PULLs are rarer).
  const total = pool.reduce((sum, c) => sum + (c.weight ?? 1), 0);
  let roll = Math.random() * total;
  for (const c of pool) {
    roll -= c.weight ?? 1;
    if (roll < 0) return c.id;
  }
  return pool[pool.length - 1].id;
}

function shuffle(a) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

class GameError extends Error {}

function newRoom(code, me, game, mode = 'single') {
  return {
    code,
    game,
    mode,             // single | double (only matters for games with modes)
    hostUid: me.uid,
    status: 'lobby', // lobby | playing | done | closed
    players: [me],
    playerIds: [me.uid],
    order: [],
    turn: 0,
    draw: null,
    slots: {},
    rerolls: {},
    choices: null,    // Double Draft: the 2 cards drawn this turn
    swaps: {},        // Double Draft: swaps used per player
    snatches: {},     // Double Draft: snatches used per player
    skipped: null,    // Double Draft: { id, by } — the card the last player didn't keep (can be snatched)
    snatching: false, // Double Draft: the current card was snatched
    used: [],
    last: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// Every move goes through here. Throws GameError when the move isn't allowed.
function applyAction(r, me, action) {
  if (!r) throw new GameError('This room no longer exists.');
  const nameOf = uid => r.players.find(p => p.uid === uid)?.name || 'Someone';
  const isPlayer = r.playerIds.includes(me.uid);
  const G = gameOf(r);
  const CHAR = G.byId;
  const next = structuredClone(r);
  next.updatedAt = Date.now();

  switch (action.type) {
    case 'join': {
      if (isPlayer) return null; // already in, nothing to change
      if (r.status !== 'lobby') throw new GameError('That game has already started.');
      if (r.playerIds.length >= MAX_PLAYERS) throw new GameError(`That room is full (${MAX_PLAYERS} players max).`);
      next.players.push(me);
      next.playerIds.push(me.uid);
      next.last = `${me.name} joined`;
      return next;
    }
    case 'leave': {
      if (!isPlayer) return null;
      if (r.status === 'lobby') {
        if (r.hostUid === me.uid) { next.status = 'closed'; next.last = `${me.name} closed the room`; return next; }
        next.players = r.players.filter(p => p.uid !== me.uid);
        next.playerIds = r.playerIds.filter(id => id !== me.uid);
        next.last = `${me.name} left`;
        return next;
      }
      if (r.status === 'playing') { next.status = 'closed'; next.last = `${me.name} left, so the game ended`; return next; }
      if (r.status === 'finalSwap') { // counts as "no swap"
        next.finalPending = (r.finalPending || []).filter(id => id !== me.uid);
        if (!next.finalPending.length) next.status = 'done';
        return next;
      }
      return null;
    }
    case 'game': {
      if (r.hostUid !== me.uid) throw new GameError('Only the host can change the game.');
      if (r.status !== 'lobby') throw new GameError('The game has already started.');
      if (!GAMES[action.game] || action.game === G.id) return null;
      next.game = action.game;
      next.last = `${me.name} switched to ${GAMES[action.game].title}`;
      return next;
    }
    case 'mode': {
      if (r.hostUid !== me.uid) throw new GameError('Only the host can change the mode.');
      if (r.status !== 'lobby') throw new GameError('The game has already started.');
      const m = modeInfo(G, action.mode);
      if (!m || action.mode === modeOf(r)) return null;
      next.mode = action.mode;
      next.last = `${me.name} switched to ${m.label}`;
      return next;
    }
    case 'start': {
      if (r.hostUid !== me.uid) throw new GameError('Only the host can start the game.');
      if (r.status !== 'lobby') throw new GameError('The game has already started.');
      if (r.playerIds.length < MIN_PLAYERS) throw new GameError(`You need at least ${MIN_PLAYERS} players.`);
      next.status = 'playing';
      next.order = shuffle(r.playerIds);
      next.turn = 0;
      next.draw = null;
      next.used = [];
      next.slots = Object.fromEntries(r.playerIds.map(id => [id, emptySlots(G)]));
      next.rerolls = Object.fromEntries(r.playerIds.map(id => [id, 0]));
      next.swaps = Object.fromEntries(r.playerIds.map(id => [id, 0]));
      next.snatches = Object.fromEntries(r.playerIds.map(id => [id, 0]));
      next.choices = null;
      next.skipped = null;
      next.snatching = false;
      next.last = `${nameOf(next.order[0])} goes first`;
      return next;
    }
    case 'skipSwap': {
      if (r.status !== 'finalSwap') return null;
      if (!r.finalPending?.includes(me.uid)) return null;
      next.finalPending = r.finalPending.filter(id => id !== me.uid);
      next.last = `${me.name} kept their team as it is`;
      if (!next.finalPending.length) next.status = 'done';
      return next;
    }
    case 'draw':
    case 'reroll':
    case 'place':
    case 'swap':
    case 'snatch': {
      if (r.status === 'finalSwap' && action.type === 'swap') { // last-chance swap after all cards are drawn
        if (!r.finalPending?.includes(me.uid) || swapsLeft(r, me.uid) <= 0) throw new GameError('You have no swap left.');
        swapSlots(next, r, me, action, G);
        next.finalPending = r.finalPending.filter(id => id !== me.uid);
        if (!next.finalPending.length) next.status = 'done';
        return next;
      }
      if (r.status !== 'playing') throw new GameError('The game is not running.');
      if (currentUid(r) !== me.uid) throw new GameError("It's not your turn.");
      const god = id => CHAR[id].god ? ' — ✨ GOD PULL ✨' : '';
      if (action.type === 'swap') { // Double Draft: swap two of your placed characters (doesn't end your turn)
        if (!isDouble(r)) throw new GameError('Swaps are only in Double Draft.');
        if (swapsLeft(r, me.uid) <= 0) throw new GameError('You already used your swap.');
        swapSlots(next, r, me, action, G);
        return next;
      }
      if (action.type === 'snatch') { // Double Draft: take the card the previous player skipped (instead of drawing)
        if (!isDouble(r)) throw new GameError('Snatch is only in Double Draft.');
        if (snatchesLeft(r, me.uid) <= 0) throw new GameError('You already used your snatch.');
        if (r.choices?.length) throw new GameError('You can only snatch before you draw.');
        const sk = snatchable(r, me.uid);
        if (!sk) throw new GameError('There is no skipped card to snatch right now.');
        next.choices = [sk.id];
        next.snatching = true;
        next.skipped = null;
        next.snatches = { ...(r.snatches || {}), [me.uid]: snatchesUsed(r, me.uid) + 1 };
        next.last = `🫳 ${me.name} snatched ${CHAR[sk.id].name} from ${nameOf(sk.by)}!${god(sk.id)}`;
        return next;
      }
      if (action.type === 'draw' && isDouble(r)) { // Double Draft: show 2 cards, nothing leaves the pool yet
        if (r.choices?.length) return null; // already drawn
        next.skipped = null; // drawing instead of snatching: the skipped card is just back in the pool
        const first = randomChar(G, r.used);
        let second = null;
        try { second = randomChar(G, [...r.used, first]); } catch { /* only one character left */ }
        next.choices = second ? [first, second] : [first];
        next.last = `${me.name} drew ${next.choices.map(id => CHAR[id].name).join(' and ')}${next.choices.some(id => CHAR[id].god) ? ' — ✨ GOD PULL ✨' : ''}`;
        return next;
      }
      if (action.type === 'place' && isDouble(r)) { // Double Draft: keep one card, the other goes back
        if (!r.choices?.length) throw new GameError('Draw your two cards first.');
        if (!r.choices.includes(action.pick)) throw new GameError('Tap one of your two cards first.');
        const slot = G.slots.find(s => s.key === action.slot);
        if (!slot) throw new GameError('Unknown slot.');
        if (r.slots[me.uid][slot.key]) throw new GameError('That slot is already filled.');
        const other = r.choices.find(id => id !== action.pick);
        next.slots[me.uid][slot.key] = action.pick;
        next.used.push(action.pick);
        next.choices = null;
        next.skipped = other && !r.snatching ? { id: other, by: me.uid } : null; // the next player may snatch it
        next.snatching = false;
        next.last = r.snatching
          ? `${me.name} put the snatched ${CHAR[action.pick].name} in ${slot.label}`
          : `${me.name} kept ${CHAR[action.pick].name}${other ? ` over ${CHAR[other].name}` : ''} for ${slot.label}`;
        next.turn = r.turn + 1;
        if (next.turn >= totalTurns(r)) finishOrFinalSwap(next);
        return next;
      }
      if (action.type === 'reroll' && isDouble(r)) throw new GameError('There are no rerolls in Double Draft.');
      if (action.type === 'draw') {
        if (r.draw) return null; // already drawn
        next.draw = randomChar(G, r.used);
        next.used.push(next.draw);
        next.last = `${me.name} drew ${CHAR[next.draw].name}${god(next.draw)}`;
        return next;
      }
      if (!r.draw) throw new GameError('Draw a character first.');
      if (action.type === 'reroll') {
        if (rerollsLeft(r, me.uid) <= 0) throw new GameError('You have no rerolls left.');
        next.draw = randomChar(G, r.used);
        next.used.push(next.draw);
        next.rerolls = { ...r.rerolls, [me.uid]: rerollsUsed(r, me.uid) + 1 };
        next.last = `${me.name} rerolled ${CHAR[r.draw].name} and got ${CHAR[next.draw].name}${god(next.draw)}`;
        return next;
      }
      const slot = G.slots.find(s => s.key === action.slot);
      if (!slot) throw new GameError('Unknown slot.');
      if (r.slots[me.uid][slot.key]) throw new GameError('That slot is already filled.');
      next.slots[me.uid][slot.key] = r.draw;
      next.last = `${me.name} put ${CHAR[r.draw].name} in ${slot.label}`;
      next.draw = null;
      next.turn = r.turn + 1;
      if (next.turn >= totalTurns(r)) next.status = 'done';
      return next;
    }
    case 'again': {
      if (r.hostUid !== me.uid) throw new GameError('Only the host can start a new game.');
      if (r.status !== 'done') return null;
      Object.assign(next, { status: 'lobby', order: [], turn: 0, draw: null, choices: null, slots: {}, rerolls: {}, swaps: {}, snatches: {}, skipped: null, snatching: false, finalPending: null, used: [], last: 'New game — waiting for the host to start' });
      return next;
    }
    default:
      throw new GameError('Unknown move.');
  }
}

/* =========================================================
   Backends: Firestore (online) or memory (?local=1 test mode)
   ========================================================= */
const LOCAL_MODE = new URLSearchParams(location.search).has('local');

const online = {
  status: 'loading', // loading | ready | error | off
  fb: null,
  async init() {
    const cfg = window.ANIHUB_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey) { this.status = 'off'; return; }
    try {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-auth.js`),
        import(`${base}/firebase-firestore.js`),
      ]);
      const fbApp = appMod.initializeApp(cfg);
      this.fb = { auth: authMod.getAuth(fbApp), db: fsMod.getFirestore(fbApp), authMod, fsMod };
      this.status = 'ready';
      authMod.getRedirectResult(this.fb.auth).catch(err => toast(authErrorText(err)));
      authMod.onAuthStateChanged(this.fb.auth, onUser);
    } catch (err) {
      console.error(err);
      this.status = 'error';
      render();
    }
  },
  ref(code) { return this.fb.fsMod.doc(this.fb.db, 'rooms', code); },
  async exists(code) { return (await this.fb.fsMod.getDoc(this.ref(code))).exists(); },
  async create(room) { await this.fb.fsMod.setDoc(this.ref(room.code), room); },
  async mutate(code, fn) {
    const { fsMod, db } = this.fb;
    return fsMod.runTransaction(db, async tx => {
      const snap = await tx.get(this.ref(code));
      const next = fn(snap.exists() ? snap.data() : null);
      if (next) tx.set(this.ref(code), next);
      return next;
    });
  },
  subscribe(code, cb, onErr) {
    return this.fb.fsMod.onSnapshot(this.ref(code), snap => cb(snap.exists() ? snap.data() : null), onErr);
  },
};

const memory = {
  status: 'ready',
  rooms: {},
  subs: {},
  async exists(code) { return !!this.rooms[code]; },
  async create(room) { this.rooms[room.code] = structuredClone(room); this.emit(room.code); },
  async mutate(code, fn) {
    const next = fn(this.rooms[code] ? structuredClone(this.rooms[code]) : null);
    if (next) { this.rooms[code] = next; this.emit(code); }
    return next;
  },
  subscribe(code, cb) {
    (this.subs[code] ||= []).push(cb);
    queueMicrotask(() => cb(this.rooms[code] ? structuredClone(this.rooms[code]) : null));
    return () => { this.subs[code] = this.subs[code].filter(f => f !== cb); };
  },
  emit(code) { for (const cb of this.subs[code] || []) cb(structuredClone(this.rooms[code])); },
};

const backend = LOCAL_MODE ? memory : online;

/* =========================================================
   Session state
   ========================================================= */
const state = {
  user: null,        // { uid, name, photo }
  authReady: false,
  code: null,        // room code we're in
  room: null,        // latest room data
  unsub: null,
  busy: false,
  joinError: '',
  localPlayers: [],  // test mode only
  pick: 'bleach',    // game chosen on the home screen
  mode: 'single',    // draft mode chosen on the home screen (games with modes only)
  choice: null,      // Double Draft: the card I tapped this turn
  swapping: false,   // Double Draft: choosing two slots to swap
  swapSel: [],
  selFor: '',        // which turn the choice/swap selection belongs to
};
const PICK_KEY = 'anihub.pvpGame';
const MODE_KEY = 'anihub.pvpMode';
if (GAMES[store.get(PICK_KEY, '')]) state.pick = store.get(PICK_KEY, 'bleach');
if (store.get(MODE_KEY, '') === 'double') state.mode = 'double';
const homeMode = () => (modeInfo(GAMES[state.pick], state.mode) ? state.mode : 'single');

function authErrorText(err) {
  switch (err?.code) {
    case 'auth/unauthorized-domain': return 'This website address is not authorised in Firebase yet.';
    case 'auth/network-request-failed': return 'Network error — check your connection and try again.';
    case 'auth/operation-not-allowed': return 'Google sign-in is not enabled in Firebase yet.';
    default: return 'Sign-in failed. Please try again.';
  }
}

function onUser(u) {
  state.authReady = true;
  state.user = u ? { uid: u.uid, name: (u.displayName || 'Player').slice(0, 40), photo: u.photoURL || '' } : null;
  renderAccount();
  if (state.user && !state.code) {
    const code = new URLSearchParams(location.search).get('room');
    if (code) { joinRoom(code); return; }
  }
  if (!state.user && state.code) leaveView();
  render();
}

async function signIn() {
  if (online.status !== 'ready') { toast('Sign-in is still loading…'); return; }
  const { auth, authMod } = online.fb;
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await authMod.signInWithPopup(auth, provider);
  } catch (err) {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
      await authMod.signInWithRedirect(auth, provider);
      return;
    }
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return;
    toast(authErrorText(err));
  }
}

// In test mode, "me" is whoever's turn it is (everyone plays on one screen).
function me() {
  if (!LOCAL_MODE) return state.user;
  const r = state.room;
  if (r?.status === 'playing') return r.players.find(p => p.uid === currentUid(r));
  if (r?.status === 'finalSwap') return r.players.find(p => r.finalPending?.includes(p.uid)) || state.localPlayers[0];
  return state.localPlayers[0];
}

function setRoomInUrl(code) {
  const url = new URL(location.href);
  if (code) url.searchParams.set('room', code); else url.searchParams.delete('room');
  history.replaceState(null, '', url);
}

function watch(code) {
  state.unsub?.();
  state.code = code;
  state.room = null;
  setRoomInUrl(code);
  state.unsub = backend.subscribe(code, room => {
    const prev = state.room;
    state.room = room;
    if (room) loadPhotos(gameOf(room));
    if (!room) { toast('That room no longer exists.'); leaveView(); render(); return; }
    if (!LOCAL_MODE && !room.playerIds.includes(state.user?.uid)) {
      toast(room.status === 'lobby' ? 'You are no longer in that room.' : 'That game has already started.');
      leaveView(); render(); return;
    }
    if (room.status === 'closed') { toast(room.last || 'The room was closed.'); leaveView(); render(); return; }
    if (prev && room.last && room.last !== prev.last && room.updatedAt !== prev.updatedAt) announce(prev, room);
    render();
  }, err => {
    console.error(err);
    toast(err.code === 'permission-denied' ? 'Rooms are blocked by the Firestore rules — publish the new rules first.' : 'Lost connection to the room.');
    leaveView(); render();
  });
}

function announce(prev, room) {
  if (room.status === 'done' && prev.status !== 'done') return; // results screen speaks for itself
  if (room.status === 'playing' && prev.status === 'playing' && currentUid(room) === state.user?.uid && currentUid(prev) !== state.user?.uid && !LOCAL_MODE) {
    toast("⚔️ Your turn!");
  }
}

function leaveView() {
  state.unsub?.();
  state.unsub = null;
  state.code = null;
  state.room = null;
  setRoomInUrl(null);
}

async function act(action) {
  if (state.busy || !state.code) return;
  state.busy = true;
  render();
  try {
    await backend.mutate(state.code, r => applyAction(r, me(), action));
  } catch (err) {
    toast(err instanceof GameError ? err.message : friendlyError(err));
    if (!(err instanceof GameError)) console.error(err);
  } finally {
    state.busy = false;
    render();
  }
}

function friendlyError(err) {
  if (err?.code === 'permission-denied') return 'Rooms are blocked by the Firestore rules — publish the new rules first.';
  if (err?.code === 'unavailable') return "You're offline — check your connection.";
  return 'Something went wrong. Please try again.';
}

function makeCode() {
  let s = '';
  const buf = crypto.getRandomValues(new Uint32Array(CODE_LEN));
  for (const n of buf) s += CODE_CHARS[n % CODE_CHARS.length];
  return s;
}

async function createRoom() {
  if (state.busy) return;
  const localCount = LOCAL_MODE ? Number(new FormData($('#localForm')).get('players')) || 2 : 0; // read before re-render
  state.busy = true;
  render();
  try {
    let code;
    for (let i = 0; i < 5; i++) { code = makeCode(); if (!(await backend.exists(code))) break; }
    if (LOCAL_MODE) {
      state.localPlayers = Array.from({ length: localCount },(_, i) => ({ uid: `p${i + 1}`, name: `Player ${i + 1}`, photo: '' }));
      const room = newRoom(code, state.localPlayers[0], state.pick, homeMode());
      room.players = state.localPlayers;
      room.playerIds = state.localPlayers.map(p => p.uid);
      await backend.create(room);
    } else {
      await backend.create(newRoom(code, state.user, state.pick, homeMode()));
    }
    watch(code);
  } catch (err) {
    console.error(err);
    toast(friendlyError(err));
  } finally {
    state.busy = false;
    render();
  }
}

async function joinRoom(raw) {
  const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== CODE_LEN) { state.joinError = `Room codes are ${CODE_LEN} letters/numbers.`; render(); return; }
  state.joinError = '';
  state.busy = true;
  render();
  try {
    const res = await backend.mutate(code, r => {
      if (!r || r.status === 'closed') throw new GameError('No room with that code. Check the code and try again.');
      return applyAction(r, me(), { type: 'join' });
    });
    void res;
    watch(code);
  } catch (err) {
    state.joinError = err instanceof GameError ? err.message : friendlyError(err);
    if (!(err instanceof GameError)) console.error(err);
    setRoomInUrl(null);
  } finally {
    state.busy = false;
    render();
  }
}

async function leaveRoom() {
  const r = state.room;
  if (!r) return;
  if (r.status === 'playing' && !confirm('Leaving now ends the game for everyone. Leave anyway?')) return;
  if (r.status === 'lobby' && r.hostUid === me()?.uid && r.playerIds.length > 1 && !confirm('You are the host. Leaving closes the room for everyone. Leave anyway?')) return;
  const code = state.code;
  leaveView();
  render();
  if (r.status === 'done') return;
  try { await backend.mutate(code, room => applyAction(room, LOCAL_MODE ? (room?.status === 'finalSwap' ? me() : r.players[0]) : state.user, { type: 'leave' })); }
  catch (err) { console.error(err); }
}

async function shareRoom() {
  const url = new URL(location.href);
  url.search = '';
  url.searchParams.set('room', state.code);
  const title = `${gameOf(state.room).title} Draft`;
  const text = `Join my ${title} game on AniHub! Room code: ${state.code}`;
  if (navigator.share) {
    try { await navigator.share({ title, text, url: url.href }); return; } catch { /* cancelled */ }
  }
  try { await navigator.clipboard.writeText(`${text}\n${url.href}`); toast('Invite link copied'); }
  catch { toast(`Room code: ${state.code}`); }
}

/* =========================================================
   Character photos (AniList), cached on this device
   ========================================================= */
const PHOTO_KEY = 'anihub.pvpPhotos';
const PHOTO_TTL = 7 * 86400e3;
let photos = (() => {
  const saved = store.get(PHOTO_KEY, null);
  return saved && saved.t > Date.now() - PHOTO_TTL ? saved.map : {};
})();

const photosAsked = new Set();
async function loadPhotos(G) {
  if (!G || photosAsked.has(G.id)) return;
  photosAsked.add(G.id);
  const ids = G.chars.filter(c => !c.img).map(c => c.al).filter(id => id && !photos[id]);
  if (!ids.length) return;
  for (let i = 0; i < ids.length; i += 50) { // AniList returns at most 50 per page
    try {
      const res = await fetch(ANILIST, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          query: 'query($ids:[Int]){Page(perPage:50){characters(id_in:$ids){id image{large}}}}',
          variables: { ids: ids.slice(i, i + 50) },
        }),
      });
      const d = await res.json();
      for (const c of d.data?.Page?.characters || []) if (c.image?.large) photos[c.id] = c.image.large;
    } catch { /* photos are optional — name cards are shown instead */ }
  }
  store.set(PHOTO_KEY, { t: Date.now(), map: photos });
  render();
}

function initials(name) {
  return name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

function portrait(c, cls = '') {
  const src = c.img || photos[c.al];
  // Hero badge (Marvel): no photo, so the card uses the character's two colours + a symbol
  const cols = !src && c.col ? String(c.col).split(',').filter(x => /^#[0-9a-f]{3,8}$/i.test(x.trim())) : [];
  const style = cols.length === 2 ? ` style="background: linear-gradient(150deg, ${cols[0].trim()}, ${cols[1].trim()})"` : '';
  return `<div class="portrait ${cls}${style ? ' badge' : ''}"${style}>
    ${src ? `<img src="${esc(src)}" alt="${esc(c.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
    <span class="portrait-fallback" aria-hidden="true">${c.sym && style ? `<i class="badge-sym">${esc(c.sym)}</i>` : ''}<span>${esc(initials(c.name))}</span></span>
  </div>`;
}

function avatar(p) {
  return p.photo
    ? `<img class="p-avatar" src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer">`
    : `<span class="p-avatar">${esc((p.name || '?')[0].toUpperCase())}</span>`;
}

/* =========================================================
   Rendering
   ========================================================= */
const GOOGLE_G = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

function renderAccount() {
  const el = $('#account');
  if (LOCAL_MODE) { el.innerHTML = '<span class="chip">Test mode</span>'; return; }
  const u = state.user;
  if (!u) {
    el.innerHTML = `<button class="btn ghost small signin" data-sign-in ${online.status !== 'ready' ? 'disabled' : ''}>
      ${GOOGLE_G}<span class="signin-long">Sign in with Google</span><span class="signin-short">Sign in</span></button>`;
    return;
  }
  el.innerHTML = `<a class="avatar-btn" href="index.html#list" title="${esc(u.name)}" aria-label="Signed in as ${esc(u.name)}">
    ${u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc(u.name[0].toUpperCase())}</span>`}</a>`;
}

const HOW_TO = (G, mode = 'single') => `
  <ol class="how">
    <li>One player picks a game${modesOf(G) ? ' and a mode' : ''}, creates a room and shares the code. 2–4 players can join.</li>
    ${mode === 'double'
      ? `<li>Players take turns. On your turn you <b>draw 2 random ${esc(G.title)} ${esc(G.unit || 'character')}s and keep one</b> — the other goes back into the pool.</li>`
      : `<li>Players take turns. On your turn you <b>draw a random ${esc(G.title)} ${esc(G.unit || 'character')}</b>.</li>`}
    <li>Put them in one of your empty slots: <b>${G.slots.map(s => esc(s.label)).join(', ').replace(/, ([^,]*)$/, ' or $1')}</b>. ${mode === 'double' ? 'They stay there unless you use your swap.' : 'Once placed, they stay there.'}</li>
    ${mode === 'double'
      ? `<li>No rerolls in Double Draft, but each player gets <b>one swap</b>: on your turn, swap two of your placed characters between their slots.</li>
         <li>Each player also gets <b>one snatch</b>: instead of drawing, take the card the previous player just skipped.</li>`
      : `<li>Don't like your draw? Each player gets <b>${(G.rerolls ?? 1) === 1 ? 'one reroll' : (G.rerolls ?? 1) + ' rerolls'}</b> per game. Every character can only be drawn once.</li>`}
    <li>When everyone has filled all ${G.slots.length} slots, every character is graded 1–10 <b>for the slot you put them in</b>. Highest total wins!</li>
    <li>${G.tip ? esc(G.tip) : 'Careful: a character only scores in a power slot if they really have that power. ' + esc(G.rule)}</li>
  </ol>`;

function render() {
  document.body.dataset.game = (state.room ? gameOf(state.room) : GAMES[state.pick]).id; // colour theme per anime
  if (!backend.status || backend.status === 'loading' || (!LOCAL_MODE && !state.authReady && backend.status === 'ready')) {
    app.innerHTML = `<div class="empty"><div class="big">⚔️</div><h3>Loading Anime Draft…</h3></div>`;
    return;
  }
  if (backend.status === 'error' || backend.status === 'off') {
    app.innerHTML = `<div class="empty"><div class="big">⚠️</div><h3>Online play couldn't load</h3>
      <p>Refresh the page to try again.</p><button class="btn" onclick="location.reload()">Refresh</button></div>`;
    return;
  }
  if (!LOCAL_MODE && !state.user) { app.innerHTML = renderSignedOut(); return; }
  const r = state.room;
  if (!state.code) { app.innerHTML = renderHome(); return; }
  if (!r) { app.innerHTML = `<div class="empty"><div class="big">🌀</div><h3>Entering room ${esc(state.code)}…</h3></div>`; return; }
  if (r.status === 'lobby') app.innerHTML = renderLobby(r);
  else if (r.status === 'playing') app.innerHTML = renderGame(r);
  else if (r.status === 'finalSwap') app.innerHTML = renderFinalSwap(r);
  else if (r.status === 'done') app.innerHTML = renderResults(r);
}

function head(sub, G) {
  return `<div class="view-head"><div>
    <h1 class="pvp-title">${G ? esc(G.title) : 'Anime'} <span>Draft</span></h1>
    <p class="sub">${sub}</p></div></div>`;
}

function gamePicker(interactive) {
  return `<div class="game-pick" role="${interactive ? 'radiogroup' : 'list'}" aria-label="Choose a game">
    ${GAME_IDS.map(id => {
      const g = GAMES[id];
      const on = id === state.pick;
      const inner = `<span class="gp-emoji" aria-hidden="true">${g.emoji}</span><b>${esc(g.title)}</b>
        <small>${esc(g.blurb)} · ${g.chars.length} ${esc(g.unit || 'character')}s</small>`;
      return interactive
        ? `<button class="gp ${on ? 'on' : ''}" data-game-id="${id}" data-pick="${id}" role="radio" aria-checked="${on}">${inner}</button>`
        : `<div class="gp" data-game-id="${id}" role="listitem">${inner}</div>`;
    }).join('')}
  </div>`;
}

// Shown under the game picker once a game with modes (Bleach) is selected
function modePicker(G) {
  const modes = modesOf(G);
  if (!modes) return '';
  const cur = homeMode();
  return `<p class="pick-title">Choose a mode</p>
    <div class="game-pick mode-pick" role="radiogroup" aria-label="Choose a mode">
    ${modes.map(m => `<button class="gp ${m.id === cur ? 'on' : ''}" data-mode="${m.id}" role="radio" aria-checked="${m.id === cur}">
        <span class="gp-emoji" aria-hidden="true">${m.emoji}</span><b>${esc(m.label)}</b><small>${esc(m.blurb)}</small></button>`).join('')}
    </div>`;
}

function renderSignedOut() {
  return `${head('Draft anime characters or brawlers into your squad and battle up to 3 friends online.')}
    ${gamePicker(false)}
    <section class="pvp-panel center">
      <h2>Sign in to play</h2>
      <p class="sub">Your Google name and photo are shown to the other players in your room.</p>
      <button class="btn" data-sign-in>${GOOGLE_G} Sign in with Google</button>
    </section>
    <section class="pvp-panel"><h2>How to play</h2>${HOW_TO(GAMES[state.pick], homeMode())}</section>`;
}

function renderHome() {
  const G = GAMES[state.pick];
  const b = state.busy ? 'disabled' : '';
  const local = LOCAL_MODE ? `
    <form id="localForm" class="local-pick">
      <span>Test mode — everyone plays on this screen.</span>
      <label><input type="radio" name="players" value="2" checked> 2 players</label>
      <label><input type="radio" name="players" value="3"> 3 players</label>
      <label><input type="radio" name="players" value="4"> 4 players</label>
    </form>` : '';
  return `${head('Pick a game, draft its characters into your squad and battle up to 3 friends online.')}
    ${gamePicker(true)}
    ${modePicker(G)}
    <div class="pvp-start">
      <section class="pvp-panel">
        <h2>Create a room</h2>
        <p class="sub">You'll get a code to send to your friends.</p>
        ${local}
        <button class="btn" data-create ${b}>Create ${esc(G.title)}${modesOf(G) ? ' · ' + esc(modeInfo(G, homeMode()).label) : ''} room</button>
      </section>
      ${LOCAL_MODE ? '' : `<section class="pvp-panel">
        <h2>Join a room</h2>
        <p class="sub">Enter the code your friend sent you.</p>
        <form id="joinForm" class="join-form">
          <input name="code" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" spellcheck="false"
            placeholder="ABCDE" aria-label="Room code" required>
          <button class="btn" ${b}>Join</button>
        </form>
        ${state.joinError ? `<p class="form-error" role="alert">${esc(state.joinError)}</p>` : ''}
      </section>`}
    </div>
    <section class="pvp-panel"><h2>How to play</h2>${HOW_TO(G, homeMode())}</section>`;
}

function renderLobby(r) {
  const amHost = r.hostUid === me()?.uid;
  const players = r.players.map(p => `<li class="p-row">${avatar(p)}<span>${esc(p.name)}</span>
    ${p.uid === r.hostUid ? '<span class="chip">Host</span>' : ''}${p.uid === state.user?.uid ? '<span class="chip">You</span>' : ''}</li>`).join('');
  const empty = Array.from({ length: LOCAL_MODE ? 0 : MAX_PLAYERS - r.players.length },() => `<li class="p-row waiting"><span class="p-avatar">?</span><span>Waiting for a player…</span></li>`).join('');
  const canStart = r.playerIds.length >= MIN_PLAYERS;
  const G = gameOf(r);
  const switcher = `<div class="filters">${GAME_IDS.map(id => `<button class="pill ${id === G.id ? 'active' : ''}" data-setgame="${id}" ${state.busy ? 'disabled' : ''}>${GAMES[id].emoji} ${esc(GAMES[id].title)}</button>`).join('')}</div>`;
  const modeSwitch = modesOf(G) ? `<p class="sub">Mode</p><div class="filters">${modesOf(G).map(m => `<button class="pill ${m.id === modeOf(r) ? 'active' : ''}" data-setmode="${m.id}" ${state.busy ? 'disabled' : ''}>${m.emoji} ${esc(m.label)}</button>`).join('')}</div>` : '';
  return `${head('Waiting room', G)}
    <section class="pvp-panel center">
      <p class="eyebrow">Room code</p>
      <div class="room-code" aria-label="Room code ${esc(r.code.split('').join(' '))}">${esc(r.code)}</div>
      <p class="sub room-game">${G.emoji} ${esc(G.title)}${modeLabel(r) ? ' · ' + esc(modeLabel(r)) : ''}</p>
      ${LOCAL_MODE ? '' : `<button class="btn ghost" data-share>Copy invite link</button>`}
    </section>
    ${amHost ? `<section class="pvp-panel"><h2>Game</h2><p class="sub">You can switch before starting.</p>${switcher}${modeSwitch}</section>` : ''}
    <section class="pvp-panel">
      <h2>Players <small>${r.players.length}/${MAX_PLAYERS}</small></h2>
      <ul class="p-list">${players}${empty}</ul>
      <div class="actions">
        ${amHost
          ? `<button class="btn" data-start ${!canStart || state.busy ? 'disabled' : ''}>${canStart ? 'Start game' : `Need ${MIN_PLAYERS - r.playerIds.length} more player`}</button>`
          : `<p class="sub">Waiting for the host to start…</p>`}
        <button class="btn ghost" data-leave>${amHost ? 'Close room' : 'Leave'}</button>
      </div>
    </section>`;
}

function slotCell(r, uid, s, { pickable, reveal, swappable } = {}) {
  const c = gameOf(r).byId[r.slots[uid]?.[s.key]];
  const pts = reveal && c ? `<span class="pts">${gradeOf(c, s.stat)}</span>` : '';
  if (c && swappable) {
    const sel = state.swapSel.includes(s.key);
    return `<button class="slot filled swap ${sel ? 'sel' : ''}" data-swap-slot="${s.key}" aria-pressed="${sel}" ${state.busy ? 'disabled' : ''}>${portrait(c, 'sm')}<div class="slot-text">
      <span class="slot-label">${s.icon} ${esc(s.label)}</span><b>${esc(c.name)}</b></div><span class="swap-mark" aria-hidden="true">${sel ? '✔' : '🔁'}</span></button>`;
  }
  if (c) {
    return `<div class="slot filled">${portrait(c, 'sm')}<div class="slot-text">
      <span class="slot-label">${s.icon} ${esc(s.label)}</span><b>${esc(c.name)}</b></div>${pts}</div>`;
  }
  if (pickable) {
    return `<button class="slot empty pick" data-place="${s.key}" ${state.busy ? 'disabled' : ''}>
      <span class="slot-icon">${s.icon}</span><div class="slot-text"><span class="slot-label">${esc(s.label)}</span><b>Place here</b></div></button>`;
  }
  return `<div class="slot empty"><span class="slot-icon">${s.icon}</span><div class="slot-text">
    <span class="slot-label">${esc(s.label)}</span><b>Empty</b></div></div>`;
}

function renderGame(r) {
  const turnUid = currentUid(r);
  const turnP = r.players.find(p => p.uid === turnUid);
  const mine = LOCAL_MODE || turnUid === state.user?.uid;
  const round = Math.floor(r.turn / r.order.length) + 1;
  const G = gameOf(r);
  const drawn = G.byId[r.draw];
  const rerollLeft = rerollsLeft(r, turnUid);
  const double = isDouble(r);
  const choices = (r.choices || []).map(id => G.byId[id]).filter(Boolean);
  // Forget the tapped card / swap selection when the turn or the cards change
  const selKey = `${r.code}:${r.turn}:${(r.choices || []).join(',')}`;
  if (state.selFor !== selKey) { state.selFor = selKey; state.choice = null; state.swapping = false; state.swapSel = []; }
  if (state.choice && !r.choices?.includes(state.choice)) state.choice = null;
  if (!state.choice && r.choices?.length === 1) state.choice = r.choices[0]; // only one card: it's already chosen

  let stage;
  if (double && !choices.length) {
    const sk = snatchable(r, turnUid);
    const skc = sk && G.byId[sk.id];
    const snatchOffer = !skc ? '' : `<div class="snatch-offer">
        ${portrait(skc, 'sm' + (skc.god ? ' god' : ''))}
        <div class="snatch-text"><span>${esc(r.players.find(p => p.uid === sk.by)?.name || 'Someone')} skipped</span><b>${esc(skc.name)}</b></div>
        <button class="btn snatch-btn" data-snatch ${state.busy || state.swapping ? 'disabled' : ''}>🫳 Snatch</button>
      </div>`;
    stage = mine
      ? `<div class="stage-empty"><p class="eyebrow">${LOCAL_MODE ? esc(turnP.name) + "'s turn" : 'Your turn'}</p>
          <h2>Draw your 2 cards</h2>
          <button class="btn big-btn" data-draw ${state.busy || state.swapping ? 'disabled' : ''}>🃏 Draw 2 characters</button>
          ${snatchOffer ? `<p class="or">or use your one snatch</p>${snatchOffer}` : ''}</div>`
      : `<div class="stage-empty"><p class="eyebrow">Round ${round} of ${G.slots.length}</p>
          <h2>${esc(turnP.name)} is drawing…</h2><div class="spinner" aria-hidden="true"></div></div>`;
  } else if (double) {
    const fresh = state.revealed !== selKey;
    state.revealed = selKey;
    const picked = G.byId[state.choice];
    const card = c => {
      const inner = `${portrait(c, (fresh ? 'reveal' : '') + (c.god ? ' god' : ''))}
        <b>${esc(c.name)}</b>${c.god ? '<span class="god-pull">✨ GOD PULL ✨</span>' : ''}<small>${esc(c.group)}</small>`;
      return mine
        ? `<button class="choice ${state.choice === c.id ? 'on' : ''}" data-choose="${c.id}" aria-pressed="${state.choice === c.id}" ${state.busy || state.swapping ? 'disabled' : ''}>${inner}</button>`
        : `<div class="choice">${inner}</div>`;
    };
    stage = `<div class="double-stage">
      <p class="eyebrow">${r.snatching
        ? `🫳 ${mine && !LOCAL_MODE ? 'You' : esc(turnP.name)} snatched`
        : `${mine ? (LOCAL_MODE ? esc(turnP.name) + ' drew' : 'You drew') : esc(turnP.name) + ' drew'}${choices.length > 1 ? ' — keep one' : ''}`}</p>
      <div class="choices">${choices.map(card).join('')}</div>
      ${mine
        ? `<p class="hint">${state.swapping ? 'Finish or cancel your swap first.' : picked ? `Now pick a slot for <b>${esc(picked.name)}</b> below.` : 'Tap the card you want to keep, then pick a slot.'}</p>`
        : `<p class="hint">Waiting for ${esc(turnP.name)} to choose…</p>`}
    </div>`;
  } else if (!drawn) {
    stage = mine
      ? `<div class="stage-empty"><p class="eyebrow">${LOCAL_MODE ? esc(turnP.name) + "'s turn" : 'Your turn'}</p>
          <h2>Draw your character</h2>
          <button class="btn big-btn" data-draw ${state.busy ? 'disabled' : ''}>⚔️ Draw a character</button></div>`
      : `<div class="stage-empty"><p class="eyebrow">Round ${round} of ${G.slots.length}</p>
          <h2>${esc(turnP.name)} is drawing…</h2><div class="spinner" aria-hidden="true"></div></div>`;
  } else {
    // Only play the reveal animation the first time this draw is shown, not on every re-render.
    const fresh = state.revealed !== `${r.turn}:${drawn.id}`;
    state.revealed = `${r.turn}:${drawn.id}`;
    stage = `<div class="drawn">
      ${portrait(drawn, (fresh ? 'lg reveal' : 'lg') + (drawn.god ? ' god' : ''))}
      <div class="drawn-info">
        <p class="eyebrow">${mine ? (LOCAL_MODE ? esc(turnP.name) + ' drew' : 'You drew') : esc(turnP.name) + ' drew'}</p>
        <h2>${esc(drawn.name)}</h2>
        ${drawn.god ? '<p class="god-pull">✨ GOD PULL ✨ <small>10 in every slot</small></p>' : ''}
        <p class="sub">${esc(drawn.group)}</p>
        ${mine
          ? `<p class="hint">Pick one of your empty slots below.</p>
             <button class="btn ghost" data-reroll ${!rerollLeft || state.busy ? 'disabled' : ''}>🎲 ${rerollLeft ? `Reroll (${rerollLeft} left)` : 'No rerolls left'}</button>`
          : `<p class="hint">Waiting for ${esc(turnP.name)} to choose a slot…</p>`}
      </div></div>`;
  }

  const boardOrder = LOCAL_MODE ? r.order : [state.user.uid, ...r.order.filter(id => id !== state.user.uid)];
  const boards = boardOrder.map(uid => {
    const p = r.players.find(x => x.uid === uid);
    const myTurnBoard = uid === turnUid && mine;
    const pickable = myTurnBoard && !state.swapping && (double ? !!state.choice : !!drawn);
    const isMe = !LOCAL_MODE && uid === state.user.uid;
    const filled = G.slots.filter(s => r.slots[uid]?.[s.key]).length;
    const canSwap = double && myTurnBoard && swapsLeft(r, uid) > 0 && filled >= 2;
    const swapping = canSwap && state.swapping;
    const swapBtn = !canSwap ? ''
      : swapping ? `<button class="btn ghost small swap-btn" data-swap-cancel>Cancel swap</button>`
      : `<button class="btn ghost small swap-btn" data-swap-start ${state.busy ? 'disabled' : ''}>🔁 Swap</button>`;
    const tag = double
      ? `<span class="reroll-tag" title="Swap and snatch left">🔁 ${swapsLeft(r, uid) || '✗'} · 🫳 ${snatchesLeft(r, uid) || '✗'}</span>`
      : `<span class="reroll-tag" title="Rerolls left">🎲 ${rerollsLeft(r, uid) || 'used'}</span>`;
    return `<section class="board ${uid === turnUid ? 'active' : ''} ${pickable ? 'picking' : ''} ${swapping ? 'swapping' : ''}">
      <header>${avatar(p)}<b>${esc(p.name)}${isMe ? ' (you)' : ''}</b>
        ${uid === turnUid ? '<span class="chip turn">Turn</span>' : ''}
        ${swapBtn}${tag}</header>
      ${swapping ? `<p class="swap-hint">${state.swapSel.length ? 'Now tap the second character to swap with.' : 'Tap two of your characters to swap their slots.'}</p>` : ''}
      <div class="slots">${G.slots.map(s => slotCell(r, uid, s, { pickable, swappable: swapping })).join('')}</div>
    </section>`;
  }).join('');

  return `<div class="game-top">
      <div><span class="eyebrow">${G.emoji} ${esc(G.title)}${modeLabel(r) ? ' · ' + esc(modeLabel(r)) : ''} · Room ${esc(r.code)}</span> · <span class="sub">Turn ${r.turn + 1} of ${totalTurns(r)}</span></div>
      <button class="btn ghost small" data-leave>Leave</button>
    </div>
    ${r.last ? `<p class="last-move">${esc(r.last)}</p>` : ''}
    <section class="pvp-panel stage">${stage}</section>
    <div class="boards ${r.order.length === 4 ? 'four' : ''}">${boards}</div>`;
}

// Double Draft: all cards are drawn — players with a swap left choose to use it or not
function renderFinalSwap(r) {
  const G = gameOf(r);
  const meP = me();
  const pending = r.finalPending || [];
  const nameOf = uid => r.players.find(p => p.uid === uid)?.name || 'Someone';
  const deciding = !!meP && pending.includes(meP.uid);
  const selKey = `${r.code}:final:${meP?.uid}:${pending.join(',')}`;
  if (state.selFor !== selKey) { state.selFor = selKey; state.swapping = false; state.swapSel = []; }
  const you = LOCAL_MODE ? esc(meP?.name || '') : 'You';
  const others = pending.filter(id => id !== meP?.uid).map(id => esc(nameOf(id)));

  const panel = deciding
    ? (state.swapping
      ? `<p class="eyebrow">🔁 Last swap</p><h2>Tap two of ${LOCAL_MODE ? esc(meP.name) + "'s" : 'your'} characters to swap</h2>
         <p class="sub">${state.swapSel.length ? 'Now tap the second character.' : 'Pick the first character on the board below.'}</p>
         <div class="actions center"><button class="btn ghost" data-swap-cancel>Back</button></div>`
      : `<p class="eyebrow">🔁 All cards are drawn</p><h2>${you} still ${LOCAL_MODE ? 'has' : 'have'} a swap left!</h2>
         <p class="sub">Use it to move two of your characters before the results are shown?</p>
         <div class="actions center">
           <button class="btn swap-yes" data-swap-start ${state.busy ? 'disabled' : ''}>🔁 Yes, swap</button>
           <button class="btn ghost" data-skip-swap ${state.busy ? 'disabled' : ''}>No, show results</button>
         </div>`)
    : `<p class="eyebrow">🔁 All cards are drawn</p><h2>Waiting for ${others.join(' & ') || 'the last player'} to decide on ${others.length > 1 ? 'their' : 'a'} last swap…</h2>
       <div class="spinner" aria-hidden="true"></div>`;

  const boardOrder = LOCAL_MODE || !state.user ? r.order : [state.user.uid, ...r.order.filter(id => id !== state.user.uid)];
  const boards = boardOrder.map(uid => {
    const p = r.players.find(x => x.uid === uid);
    const isDeciding = pending.includes(uid);
    const swapping = deciding && uid === meP.uid && state.swapping;
    return `<section class="board ${isDeciding ? 'active' : ''} ${swapping ? 'swapping' : ''}">
      <header>${avatar(p)}<b>${esc(p.name)}${!LOCAL_MODE && uid === state.user?.uid ? ' (you)' : ''}</b>
        <span class="reroll-tag">${isDeciding ? '🔁 deciding…' : '✔ ready'}</span></header>
      ${swapping ? `<p class="swap-hint">${state.swapSel.length ? 'Now tap the second character to swap with.' : 'Tap two of your characters to swap their slots.'}</p>` : ''}
      <div class="slots">${G.slots.map(s => slotCell(r, uid, s, { swappable: swapping })).join('')}</div>
    </section>`;
  }).join('');

  return `<div class="game-top">
      <div><span class="eyebrow">${G.emoji} ${esc(G.title)}${modeLabel(r) ? ' · ' + esc(modeLabel(r)) : ''} · Room ${esc(r.code)}</span> · <span class="sub">Final swaps</span></div>
      <button class="btn ghost small" data-leave>Leave</button>
    </div>
    ${r.last ? `<p class="last-move">${esc(r.last)}</p>` : ''}
    <section class="pvp-panel stage final-swap"><div class="stage-empty">${panel}</div></section>
    <div class="boards ${r.order.length === 4 ? 'four' : ''}">${boards}</div>`;
}

function renderResults(r) {
  const G = gameOf(r);
  const ranked = r.players
    .map(p => ({ p, ...scoreFor(G, r.slots[p.uid]) }))
    .sort((a, b) => b.total - a.total);
  const top = ranked[0].total;
  const winners = ranked.filter(x => x.total === top);
  const banner = winners.length > 1
    ? `It's a tie between ${winners.map(w => esc(w.p.name)).join(' & ')}!`
    : `${esc(winners[0].p.name)} wins!`;
  const amHost = r.hostUid === me()?.uid;
  const max = G.slots.length * 10;

  const cards = ranked.map((x, i) => {
    const place = ranked.filter(y => y.total > x.total).length + 1;
    const medal = ['🥇', '🥈', '🥉', '4️⃣'][place - 1] || '';
    return `<section class="board result ${x.total === top ? 'winner' : ''}" style="--i:${i}">
      <header><span class="medal">${medal}</span>${avatar(x.p)}<b>${esc(x.p.name)}</b>
        <span class="total"><b>${x.total}</b>/${max}</span></header>
      <div class="bar"><span style="width:${(x.total / max) * 100}%"></span></div>
      <div class="slots">${G.slots.map(s => slotCell(r, x.p.uid, s, { reveal: true })).join('')}</div>
    </section>`;
  }).join('');

  return `${head(`Final results${modeLabel(r) ? ' · ' + esc(modeLabel(r)) : ''} — every character graded 1–10 for the slot they were placed in.`, G)}
    <section class="pvp-panel center win-banner"><div class="big">🏆</div><h2>${banner}</h2>
      <p class="sub">${winners.length > 1 ? 'Same total score' : `${top} out of ${max} points`}</p>
      <div class="actions center">
        ${amHost ? `<button class="btn" data-again ${state.busy ? 'disabled' : ''}>Play again</button>` : '<p class="sub">The host can start a rematch.</p>'}
        <button class="btn ghost" data-leave>Leave room</button>
      </div>
    </section>
    <div class="boards results ${r.players.length === 4 ? 'four' : ''}">${cards}</div>`;
}

/* =========================================================
   Events
   ========================================================= */
document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if ('signIn' in d) signIn();
  else if (d.pick) { state.pick = d.pick; store.set(PICK_KEY, d.pick); loadPhotos(GAMES[d.pick]); render(); }
  else if (d.mode) { state.mode = d.mode; store.set(MODE_KEY, d.mode); render(); }
  else if (d.setgame) act({ type: 'game', game: d.setgame });
  else if (d.setmode) act({ type: 'mode', mode: d.setmode });
  else if (d.choose) { state.choice = d.choose; render(); }
  else if ('snatch' in d) act({ type: 'snatch' });
  else if ('skipSwap' in d) act({ type: 'skipSwap' });
  else if ('swapStart' in d) { state.swapping = true; state.swapSel = []; render(); }
  else if ('swapCancel' in d) { state.swapping = false; state.swapSel = []; render(); }
  else if (d.swapSlot) {
    const sel = state.swapSel.includes(d.swapSlot) ? state.swapSel.filter(k => k !== d.swapSlot) : [...state.swapSel, d.swapSlot];
    if (sel.length === 2) { state.swapping = false; state.swapSel = []; act({ type: 'swap', a: sel[0], b: sel[1] }); }
    else { state.swapSel = sel; render(); }
  }
  else if ('create' in d) createRoom();
  else if ('share' in d) shareRoom();
  else if ('start' in d) act({ type: 'start' });
  else if ('draw' in d) act({ type: 'draw' });
  else if ('reroll' in d) act({ type: 'reroll' });
  else if (d.place) act({ type: 'place', slot: d.place, pick: state.choice });
  else if ('again' in d) act({ type: 'again' });
  else if ('leave' in d) leaveRoom();
});

document.addEventListener('submit', e => {
  if (e.target.id === 'joinForm') { e.preventDefault(); joinRoom(new FormData(e.target).get('code')); }
  if (e.target.id === 'localForm') e.preventDefault();
});

/* ---------- Theme toggle (shared with the rest of AniHub) ---------- */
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

renderAccount();
render();
loadPhotos(GAMES[state.pick]);
if (!LOCAL_MODE) online.init().then(() => { renderAccount(); render(); });

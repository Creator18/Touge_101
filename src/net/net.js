// Up to six players by room code, peer to peer (WebRTC data channels via PeerJS). The free
// public PeerJS server only introduces the browsers to each other (the code is the host's
// peer id); after that the game's messages go between them. A star: every guest links to
// the host only, and the host passes on what the others need. Nothing to run on a server
// of our own, so the game can live on any static host.
//
//   const net = createNet({ onOpen(role, id), onMessage(msg, from), onLeft(id), onClose(reason), onStatus(text) });
//   const code = await net.host();   // 'KZQP': read it to your friends
//   await net.join('KZQP');
//   net.send({ t: 's', ... }, to?);  // any JSON; host: to one guest (its id) or all; guest: to the host
//   net.sendFast(msg, to?);          // the same, on a fire-and-forget channel (see FAST)
//   net.leave();
// Host: onOpen / onLeft fire per guest (id = that guest's peer id). Guest: onOpen once, and
// every message comes from 'host'. onClose: the whole room is gone (for a guest, the host).

const PREFIX = 'touge101-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // (no I or O: read out loud, they're mistaken for 1 and 0)
const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
export const MAX_PLAYERS = 6;
// Everyone in a room must have the same cars and speak the same messages: each player's car is worked out on their own
// machine, so a copy of the game from before a grip change would simply be faster. Raise this whenever the driving
// (drive.js, specs.js) or a message changes; a copy with another number is turned away. (Copies from before it send none.)
export const BUILD = 2;
// Players on different networks (mobile data, campus or office wifi) usually can't reach each
// other directly and need a relay (TURN). PeerJS's built-in relay is dead (no relay candidates,
// Dec 2026), so this is an expressturn.com free-plan account.
const TURN = [{ urls: ['turn:free.expressturn.com:3478', 'turn:free.expressturn.com:3478?transport=tcp'], username: '000000002112448042', credential: 'ecO4/IvheHQzrNWOlSVRIcP7ltA=' }];
const OPTS = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...TURN] } };

// Car states go on a second channel that never resends and never waits: a lost update is
// simply skipped (the next one's 50 ms behind). On the main (PeerJS) channel a lost packet
// is resent, and everything after it waits for it, so updates arrive late in a bunch: the
// other cars rubberband. PeerJS can't open such a channel itself; both ends add it to the
// connection's own RTCPeerConnection, pre-agreed (negotiated) on this id, no signalling.
const FAST = { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 };

let loading = null;
function loadPeer() {
  if (window.Peer) return Promise.resolve(window.Peer);
  loading ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = PEERJS;
    s.onload = () => ok(window.Peer);
    s.onerror = () => { loading = null; fail(new Error('could not load PeerJS (offline?)')); };
    document.head.appendChild(s);
  });
  return loading;
}
const newCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
export const cleanCode = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

export function createNet({ onOpen, onMessage, onLeft, onClose, onStatus } = {}) {
  let peer = null, role = null, closed = false;
  const conns = new Map(); // id → open connection (a guest has one: 'host')
  const fast = new Map();  // id → its fire-and-forget channel, once open

  function attach(c, id) {
    c.on('open', () => {
      conns.set(id, c);
      try {
        const ch = c.peerConnection.createDataChannel('state', FAST);
        ch.onopen = () => fast.set(id, ch);
        ch.onclose = () => fast.delete(id);
        ch.onmessage = (e) => { try { onMessage?.(JSON.parse(e.data), id); } catch (err) { console.warn('net: bad message', err); } };
      } catch (e) { console.warn('net: no fast channel, states go the slow way', e); }
      onStatus?.('connected'); onOpen?.(role, id);
    });
    c.on('data', (d) => { try { onMessage?.(typeof d === 'string' ? JSON.parse(d) : d, id); } catch (e) { console.warn('net: bad message', e); } });
    const gone = (why) => {
      if (role === 'guest') return end(why);
      fast.delete(id);
      if (conns.delete(id)) onLeft?.(id);
    };
    c.on('close', () => gone('HOST LEFT'));
    c.on('error', (e) => { console.warn('net', e); gone('LINK LOST'); });
  }
  function end(reason) {
    if (closed) return;
    closed = true;
    for (const c of conns.values()) try { c.close(); } catch {}
    conns.clear();
    fast.clear();
    try { peer?.destroy(); } catch {}
    peer = null;
    onClose?.(reason);
  }

  return {
    get role() { return role; },
    get connected() { return [...conns.values()].some((c) => c.open); },
    get count() { return conns.size; },
    async host() {
      const Peer = await loadPeer();
      role = 'host'; closed = false;
      onStatus?.('opening a room…');
      for (let tries = 0; tries < 5; tries++) {
        const code = newCode();
        const ok = await new Promise((done) => {
          peer = new Peer(PREFIX + code, OPTS);
          peer.on('open', () => done(true));
          peer.on('error', (e) => {
            if (e.type === 'unavailable-id') { peer.destroy(); done(false); } // that code's taken: another
            else if (!conns.size) { onStatus?.(`error: ${e.type}`); done(null); }
          });
        });
        if (ok === null) throw new Error('could not reach the matchmaking server');
        if (!ok) continue;
        peer.on('connection', (c) => {
          if (conns.size >= MAX_PLAYERS - 1) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; }
          attach(c, c.peer);
        });
        peer.on('disconnected', () => { if (!closed) peer.reconnect(); }); // keep the room open for more to join
        onStatus?.('waiting for your rivals…');
        return code;
      }
      throw new Error('no free room code, try again');
    },
    async join(code) {
      code = cleanCode(code);
      if (code.length !== 4) throw new Error('the code is 4 letters');
      const Peer = await loadPeer();
      role = 'guest'; closed = false;
      onStatus?.('calling the host…');
      await new Promise((ok, fail) => {
        peer = new Peer(OPTS);
        peer.on('open', ok);
        peer.on('error', (e) => fail(new Error(e.type === 'peer-unavailable' ? 'no room with that code' : `error: ${e.type}`)));
      });
      const c = peer.connect(PREFIX + code, { serialization: 'json' });
      attach(c, 'host');
      // No answer in time: no such room (or a network that won't let the two meet).
      await new Promise((ok, fail) => {
        const t = setTimeout(() => fail(new Error('no answer from that room')), 15000);
        c.on('open', () => { clearTimeout(t); ok(); });
        peer.on('error', (e) => { clearTimeout(t); fail(new Error(e.type === 'peer-unavailable' ? 'no room with that code' : `error: ${e.type}`)); });
      });
    },
    send(msg, to) {
      if (to != null) { const c = conns.get(to); if (c?.open) c.send(msg); return; }
      for (const c of conns.values()) if (c.open) c.send(msg);
    },
    // As send, but lost is lost (car states). Until that channel's open, the main one.
    sendFast(msg, to) {
      // (dev) window.__netSim = { lag: ms, jitter: ms, loss: 0..1 } fakes a bad link on this channel
      const sim = window.__netSim;
      if (sim && !msg.__sim) {
        if (Math.random() < (sim.loss ?? 0)) return;
        setTimeout(() => this.sendFast({ ...msg, __sim: 1 }, to), (sim.lag ?? 0) + Math.random() * (sim.jitter ?? 0));
        return;
      }
      const str = JSON.stringify(msg);
      for (const [id, c] of to != null ? [[to, conns.get(to)]] : conns) {
        const ch = fast.get(id);
        if (ch?.readyState === 'open' && ch.bufferedAmount < 64e3) ch.send(str);
        else if (!ch && c?.open) c.send(msg);
      }
    },
    // Round trip to a peer (s), as WebRTC measures it on the link in use; null if unknown.
    async rtt(to) {
      const c = to != null ? conns.get(to) : conns.values().next().value;
      if (!c?.peerConnection) return null;
      let r = null;
      (await c.peerConnection.getStats()).forEach((s) => {
        if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded' && s.currentRoundTripTime != null) r = s.currentRoundTripTime;
      });
      return r;
    },
    // (host) turn one guest away; (either) shut the room and say why
    drop(id) { const c = conns.get(id); setTimeout(() => { try { c?.close(); } catch {} }, 300); },
    quit(reason) { end(reason); },
    leave() { this.send({ t: 'bye' }); setTimeout(() => end(null), 60); },
  };
}

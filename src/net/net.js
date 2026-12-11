// Two-player link by room code, peer to peer (WebRTC data channel via PeerJS). The free
// public PeerJS server only introduces the two browsers to each other (the code is the
// host's peer id); after that the game's messages go straight between them. Nothing to
// run on a server of our own, so the game can live on any static host.
//
//   const net = createNet({ onOpen(role), onMessage(msg), onClose(reason), onStatus(text) });
//   const code = await net.host();   // 'KZQP': read it to the friend
//   await net.join('KZQP');
//   net.send({ t: 's', ... });       // any JSON
//   net.leave();

const PREFIX = 'touge101-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // (no I or O: read out loud, they're mistaken for 1 and 0)
const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';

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

export function createNet({ onOpen, onMessage, onClose, onStatus } = {}) {
  let peer = null, conn = null, role = null, closed = false;

  function attach(c) {
    conn = c;
    c.on('open', () => { onStatus?.('connected'); onOpen?.(role); });
    c.on('data', (d) => { try { onMessage?.(typeof d === 'string' ? JSON.parse(d) : d); } catch (e) { console.warn('net: bad message', e); } });
    c.on('close', () => end('RIVAL LEFT'));
    c.on('error', (e) => { console.warn('net', e); end('LINK LOST'); });
  }
  function end(reason) {
    if (closed) return;
    closed = true;
    try { conn?.close(); } catch {}
    try { peer?.destroy(); } catch {}
    conn = peer = null;
    onClose?.(reason);
  }

  return {
    get role() { return role; },
    get connected() { return !!conn?.open; },
    async host() {
      const Peer = await loadPeer();
      role = 'host'; closed = false;
      onStatus?.('opening a room…');
      for (let tries = 0; tries < 5; tries++) {
        const code = newCode();
        const ok = await new Promise((done) => {
          peer = new Peer(PREFIX + code);
          peer.on('open', () => done(true));
          peer.on('error', (e) => {
            if (e.type === 'unavailable-id') { peer.destroy(); done(false); } // that code's taken: another
            else if (!conn) { onStatus?.(`error: ${e.type}`); done(null); }
          });
        });
        if (ok === null) throw new Error('could not reach the matchmaking server');
        if (!ok) continue;
        peer.on('connection', (c) => {
          if (conn) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; } // two players only
          attach(c);
        });
        peer.on('disconnected', () => { if (!conn) peer.reconnect(); }); // keep the room open while waiting
        onStatus?.('waiting for your rival…');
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
        peer = new Peer();
        peer.on('open', ok);
        peer.on('error', (e) => fail(new Error(e.type === 'peer-unavailable' ? 'no room with that code' : `error: ${e.type}`)));
      });
      const c = peer.connect(PREFIX + code, { serialization: 'json' });
      attach(c);
      // No answer in time: no such room (or a network that won't let the two meet).
      await new Promise((ok, fail) => {
        const t = setTimeout(() => fail(new Error('no answer from that room')), 12000);
        c.on('open', () => { clearTimeout(t); ok(); });
        peer.on('error', (e) => { clearTimeout(t); fail(new Error(e.type === 'peer-unavailable' ? 'no room with that code' : `error: ${e.type}`)); });
      });
    },
    send(msg) { if (conn?.open) conn.send(msg); },
    leave() { if (conn?.open) conn.send({ t: 'bye' }); setTimeout(() => end(null), 60); },
  };
}

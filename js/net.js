// Room-code networking. Two interchangeable transports behind one tiny Room API:
//  - PeerJS (WebRTC, no server of our own) for real play between two devices
//  - BroadcastChannel for two tabs of the same browser (used for testing / offline demos)

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeCode(len = 5) {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

export function useLocalTransport() {
  try { return new URLSearchParams(location.search).get('net') === 'local'; } catch { return false; }
}

class Room {
  constructor(code, isHost) {
    this.code = code; this.isHost = isHost;
    this.onMessage = () => {}; this.onClose = () => {}; this.onPeer = () => {};
    this.closed = false; this.peerHere = false;
  }
  send() {}
  close() { this.closed = true; }
}

// ---------- PeerJS ----------
class PeerRoom extends Room {
  constructor(code, isHost, peer) { super(code, isHost); this.peer = peer; this.conn = null; }
  attach(conn) {
    this.conn = conn;
    conn.on('data', (d) => this.onMessage(d));
    conn.on('close', () => { this.peerHere = false; if (!this.closed) this.onClose(); });
    conn.on('error', () => { if (!this.closed) this.onClose(); });
  }
  send(msg) { if (this.conn && this.conn.open) this.conn.send(msg); }
  close() { this.closed = true; try { this.conn && this.conn.close(); this.peer.destroy(); } catch { /* ignore */ } }
}

function peerAvailable() {
  if (typeof window.Peer !== 'function') throw new Error('Online play could not load. Check your connection and refresh.');
}

async function hostPeer(code) {
  peerAvailable();
  return new Promise((resolve, reject) => {
    const peer = new window.Peer(`penfight-${code}`);
    const room = new PeerRoom(code, true, peer);
    const timer = setTimeout(() => reject(new Error('Could not reach the matchmaking server.')), 12000);
    peer.on('open', () => { clearTimeout(timer); resolve(room); });
    peer.on('connection', (conn) => {
      if (room.conn && room.conn.open) { conn.on('open', () => { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 200); }); return; }
      room.attach(conn);
      conn.on('open', () => { room.peerHere = true; room.onPeer(); });
    });
    peer.on('error', (e) => {
      clearTimeout(timer);
      if (e.type === 'unavailable-id') reject(Object.assign(new Error('taken'), { taken: true }));
      else if (!room.peerHere && !room.closed) reject(new Error('Network error. Please try again.'));
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch { /* ignore */ } });
  });
}

async function joinPeer(code) {
  peerAvailable();
  return new Promise((resolve, reject) => {
    const peer = new window.Peer();
    const room = new PeerRoom(code, false, peer);
    let done = false;
    const fail = (m) => { if (!done) { done = true; clearTimeout(timer); try { peer.destroy(); } catch { /* ignore */ } reject(new Error(m)); } };
    const timer = setTimeout(() => fail('Room not found. Check the code and try again.'), 12000);
    peer.on('error', (e) => fail(e.type === 'peer-unavailable' ? 'Room not found. Check the code and try again.' : 'Network error. Please try again.'));
    peer.on('open', () => {
      const conn = peer.connect(`penfight-${code}`, { reliable: true });
      room.attach(conn);
      conn.on('open', () => { if (!done) { done = true; clearTimeout(timer); room.peerHere = true; resolve(room); } });
    });
  });
}

// ---------- BroadcastChannel (same browser) ----------
class LocalRoom extends Room {
  constructor(code, isHost) {
    super(code, isHost);
    this.id = Math.random().toString(36).slice(2);
    this.ch = new BroadcastChannel(`penfight-${code}`);
    this.other = null;
    this.ch.onmessage = (ev) => this.handle(ev.data);
  }
  handle(m) {
    if (!m || m.id === this.id || this.closed) return;
    if (m.k === 'join' && this.isHost) {
      if (this.other && this.other !== m.id) { this.ch.postMessage({ k: 'full', id: this.id, to: m.id }); return; }
      this.other = m.id; this.peerHere = true;
      this.ch.postMessage({ k: 'ack', id: this.id, to: m.id });
      this.onPeer();
    } else if (m.k === 'ack' && !this.isHost && m.to === this.id) {
      this.other = m.id; this.peerHere = true; this.onAck && this.onAck();
    } else if (m.k === 'data' && m.to === this.id) {
      this.onMessage(m.d);
    } else if (m.k === 'bye' && m.id === this.other) {
      this.peerHere = false; this.onClose();
    }
  }
  send(msg) { if (this.other) this.ch.postMessage({ k: 'data', id: this.id, to: this.other, d: JSON.parse(JSON.stringify(msg)) }); }
  close() { this.closed = true; try { this.ch.postMessage({ k: 'bye', id: this.id }); this.ch.close(); } catch { /* ignore */ } }
}

async function hostLocal(code) { return new LocalRoom(code, true); }

async function joinLocal(code) {
  const room = new LocalRoom(code, false);
  return new Promise((resolve, reject) => {
    room.onAck = () => { clearTimeout(t); resolve(room); };
    const t = setTimeout(() => { room.close(); reject(new Error('Room not found. Check the code and try again.')); }, 1500);
    room.ch.postMessage({ k: 'join', id: room.id });
  });
}

// ---------- public ----------
export async function hostRoom() {
  const local = useLocalTransport();
  for (let i = 0; i < 4; i++) {
    const code = makeCode();
    try { return local ? await hostLocal(code) : await hostPeer(code); }
    catch (e) { if (!e.taken) throw e; }
  }
  throw new Error('Could not create a room. Please try again.');
}

export function joinRoom(code) {
  return useLocalTransport() ? joinLocal(code) : joinPeer(code);
}

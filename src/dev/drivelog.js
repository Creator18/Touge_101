// Drive log (dev only): on localhost, samples how the car is being driven 20 times a second
// and posts it to the dev server (tools/serve.py /__log), which appends it to
// logs/drive-<date>.jsonl. One JSON row per sample; a {"session": ...} row starts each page.
// Watches only; changes nothing. On itch (not localhost) it's off.
//
//   row: t s · m road metres · lat m (+ left of centre) · kmh · beta deg (drift angle, sign of s.slip) ·
//        yaw rad/s · wheel rad · k road curvature 1/m (+ left) · thr/brk/hb/key inputs ·
//        gear · rpm · grip (surface under the car) · drift (scoring) · pts (run) · hit · who

const HZ = 20, FLUSH_S = 2;
export const driveLogOn = ['localhost', '127.0.0.1'].includes(location.hostname);

export function createDriveLog({ carId } = {}) {
  if (!driveLogOn) return null;
  let t = 0, next = 0, sent = 0;
  const rows = [JSON.stringify({ session: new Date().toISOString(), car: carId })];
  const flush = () => {
    if (!rows.length) return;
    const body = rows.join('\n') + '\n';
    rows.length = 0;
    fetch('/__log', { method: 'POST', body, keepalive: true }).catch(() => {});
  };
  setInterval(flush, FLUSH_S * 1000);
  addEventListener('pagehide', flush);
  return {
    // input: what the driver got this frame; who: 'you' | 'auto' | 'other' (race, multiplayer, menus)
    step(dt, { s, input, who, course, pos, points }) {
      t += dt;
      if (t < next) return;
      next = t + 1 / HZ;
      const m = course.metresAt(pos.x, pos.z), c = course.at(m, 0), c2 = course.at(m + 4, 0);
      const lat = (pos.x - c.x) * Math.cos(c.heading) - (pos.z - c.z) * Math.sin(c.heading);
      let dh = c2.heading - c.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
      rows.push(JSON.stringify({
        t: r(t), m: r(m, 1), lat: r(lat), kmh: r(s.vel.length() * 3.6, 1),
        beta: s.vel.length() > 2 ? r(Math.atan2(s.slip, Math.abs(s.speed)) * 57.3, 1) : 0,
        yaw: r(s.yaw), wheel: r(s.steer, 3), k: r(dh / 4, 4),
        thr: r(input?.throttle ?? 0), brk: r(input?.brake ?? 0), hb: input?.handbrake ? 1 : 0, key: input?.steer ?? 0,
        gear: s.gear, rpm: Math.round(s.rpm), grip: s.surfaces?.[2] ?? '', drift: points?.drifting ? 1 : 0,
        pts: Math.round(points?.run ?? 0), hit: r(s.hit), who,
      }));
      if (++sent % (HZ * 60) === 0) flush();
    },
  };
}

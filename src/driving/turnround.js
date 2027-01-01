// Turning the car back round after a crash or a spin (auto drive; design/driving/157-turning-round.md). It does what a
// driver does: looks at the room there is, puts the wheel right over almost at a standstill, goes as far as the
// barriers, the wrecks and the other cars leave, stops short, and takes as many short moves as the road needs. The
// moves are worked out ahead (every order of forward and back, wheel left and right, up to MOVES of them; the
// quickest that ends facing our way), then worked out again from where the car really is at every stop.
// Pedals and wheel only.
//
//   const tr = createTurnRound({ course, car, driver });
//   tr.step(dt, { metres, lateral, off, v, agents }) -> input, or null when there is nothing for it to do
//     off: rad between the car's nose and the road ahead (+ = nose to the left); agents: traffic.agents
//     free: shut in between stopped cars (nothing to turn round for, no room to back out): work the car out past the one ahead
//   tr.active, tr.moves (the plan: [{ dir, steer, len }])
import { HALF } from '../world/track.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const TURN = {
  from: 1.15,   // rad off the road before it is a turn-round (less: the driver just steers out of it)
  done: 0.5,    // rad off the road, going forward: near enough, drive on
  back: 1.9,    // rad: past any slide that can still be caught: stop it first
  below: 4.5,   // m/s: not before it has slowed to this
  pace: 4.2,    // m/s at most while turning
  gas: 0.4, most: 1, // pedal per m/s short of that, and the most of it
  gap: 0.3,     // m kept from a barrier
  near: 0.45,   // m kept from another car
  post: 0.15,   // m kept from what stands in a lay-by
  walk: 1.5,    // s stood still between stopped cars with a way on, before it walks the car past them itself
  moves: 5, stop: 1.1, // most moves, and what each change of direction costs, s
};
const D = 0.25; // m between looks along a move

export function createTurnRound({ course, world, car, driver }) { // (world: the car's own view of it, for what stands in a lay-by)
  const o = car.userData.outline ?? {}, hw = Math.min(1.1, o.left != null ? Math.abs(o.left - o.right) / 2 : 0.9), L = driver.state.wheelbase ?? 2.6;
  const front = clamp(o.front ?? 2.15, 1.6, 2.6), rear = clamp(Math.abs(o.rear ?? 2.15), 1.6, 2.6), axle = L / 2, lock = driver.spec?.steerLock ?? 0.6;
  const corners = [[front, hw], [front, -hw], [-rear, hw], [-rear, -hw]], middle = [front - hw, 0, hw - rear];
  let active = false, out = false, moves = [], move = null, gone = 0, held = 0, push = 0, least = 0, limit = 0, begun = false, wait = 0, total = 0, rest = 0, barred = 0, stood = 0, sx = 0, sz = 0; // (stood: how long it has stood at sx, sz with a way on that the brain won't take)

  // Would the car, at y m along and x m left of the centre line, nose h off the road, touch anything? How much it has over.
  function room(P, x, y, h) {
    const s = Math.sin(h), c = Math.cos(h); let least = 9;
    for (const [f, w] of corners) {
      const px = x + s * f + c * w, py = y + c * f - s * w, lat = px - P.k * py * py / 2; // (the road bends away under it)
      least = Math.min(least, P.left(py) - lat - TURN.gap, P.right(py) + lat - TURN.gap);
    }
    for (const a of P.cars) for (const f of middle) for (const g of [-1.3, 0, 1.3]) {
      const dx = x + s * f - (a.x + P.k * a.y * a.y / 2), dy = y + c * f - (a.y + g);
      if (dx * dx + dy * dy < 9) least = Math.min(least, Math.hypot(dx, dy) - hw - 0.92 - TURN.near);
    }
    for (const b of P.posts) { // (its corners, and circles along it: a box can come between two corners)
      const near = (f, w) => { const dx = x + s * f + c * w - b.x, dy = y + c * f - s * w - b.y, u = Math.abs(dx * b.ax + dy * b.ay) - b.hl, v = Math.abs(dx * b.ay - dy * b.ax) - b.hw; return u > 0 || v > 0 ? Math.hypot(Math.max(0, u), Math.max(0, v)) : Math.max(u, v); };
      for (const [f, w] of corners) least = Math.min(least, near(f, w) - TURN.post);
      for (const f of middle) least = Math.min(least, near(f, 0) - hw - TURN.post);
    }
    return least;
  }
  // One bit of a move: the back axle rolls, the nose swings with the wheel.
  function roll(q, dir, steer, d) {
    const turn = (dir * d * Math.tan(steer * lock * 0.94)) / L, h = q.h + turn / 2;
    const bx = q.x - axle * Math.sin(q.h), by = q.y - axle * Math.cos(q.h);
    const h2 = q.h + turn, nx = bx + dir * d * Math.sin(h), ny = by + dir * d * Math.cos(h);
    return { x: nx + axle * Math.sin(h2), y: ny + axle * Math.cos(h2), h: h2 };
  }
  // What is left to do once it faces our way: pulling out round a stopped car just ahead costs time too (and often another go).
  const after = (P, q) => P.cars.reduce((t, a) => { const d = a.y - q.y - 4.4, side = Math.abs(a.x - q.x); return d < -4.4 || d > 9 || side > 2.1 ? t : t + (2.1 - side) * (d < 4 ? 3 : 1); }, 0);
  // Can it simply drive on from there: some way of holding the wheel that takes it 6 m on, clear of everything?
  const goes = (P, q) => [0, 0.5, -0.5, 1, -1].find((w) => { let p = q; for (let d = 0; d < 6; d += 0.5) { p = roll(p, 1, w, 0.5); if (room(P, p.x, p.y, p.h) < -0.1) return false; } return true; }) ?? null;
  const off = (P, q) => { const e = q.h - P.k * q.y; return Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); };

  function plan(P, start, first, tight = 0, any = false) {
    let best = null, most = null; P.least = Math.max(-0.28, Math.min(tight, room(P, start.x, start.y, start.h) - 0.03)); // (standing inside the margin: what it has is the margin)
    const seek = (q, dir, cost, list) => {
      if (best && cost >= best.cost) return;
      for (const steer of [1, -1]) {
        let p = q, len = 0, here = room(P, q.x, q.y, q.h); const stops = [];
        while (len < 9) {
          const n = roll(p, dir, steer, D), r = room(P, n.x, n.y, n.h);
          if (r < P.least && r <= here + 1e-3) break; // (already too close: only a move that opens it up)
          p = n; here = r; len += D;
          if (dir > 0 && off(P, p) < TURN.done && (!out || goes(P, p) != null)) { const c = cost + len / 2.4 + 0.5 + after(P, p); if (!best || c < best.cost) best = { cost: c, moves: [...list, { dir, steer, len }] }; stops.length = 0; break; }
          stops.push([p, len]);
        }
        if (!list.length && len >= 0.5 && len > (most?.len ?? 0)) most = { dir, steer, len };
        if (list.length + 1 >= TURN.moves || !stops.length) continue;
        // on from the end of it, or from part of the way
        for (const f of list.length < 3 ? [1, 0.7, 0.4] : [1]) { const [e, l] = stops[Math.max(0, Math.ceil(stops.length * f) - 1)]; if (l < 0.5) continue; seek(e, -dir, cost + l / 2.4 + TURN.stop, [...list, { dir, steer, len: l }]); }
      }
    };
    for (const dir of first ? [first] : [1, -1]) seek(start, dir, 0, []);
    return best?.moves ?? (any && most ? [most] : null); // (no way all round to be seen from here: the longest move there is, and look again)
  }

  const end = () => { active = out = false; moves = []; move = null; total = wait = held = 0; return null; };
  return {
    get active() { return active; }, get moves() { return moves; },
    step(dt, { metres, lateral, off: h, v, agents, free = false }) {
      rest = Math.max(0, rest - dt);
      if (!active) {
        if (rest > 0 || (Math.abs(h) < TURN.from && !(free && v < 1))) return null;
        if (v > TURN.below) { // still going, and facing back the way we came: on the brakes, wheels straight
          if (Math.abs(h) < TURN.back) return null;
          return driver.state.gear < 0 ? { throttle: 0.9, brake: 0, steer: 0, handbrake: 0, direct: true } : { throttle: 0, brake: 0.9, steer: 0, handbrake: 0, direct: true };
        }
        active = true; out = Math.abs(h) < TURN.from; total = 0; move = null; barred = 0; wait = 0; begun = false;
      }
      total += dt;
      if (total > 25) { rest = 6; return end(); } // (it isn't working: the old way out for a while)
      const s = driver.state, along = s.speed, dirNow = Math.abs(along) < 0.25 ? 0 : Math.sign(along);
      const edge = (side) => { const at = [-6, -3, 0, 3, 6].map((d) => course.edgeAt?.(metres + d, side) ?? HALF + 0.8); return (y) => at[clamp(Math.round(y / 3) + 2, 0, 4)]; };
      const a0 = course.at(metres - 6, 0).heading, a1 = course.at(metres + 6, 0).heading, k = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) / 12;
      const H = course.at(metres, 0).heading, sH = Math.sin(H), cH = Math.cos(H), at = car.position; // (what stands in a lay-by, in the road's terms, from where the car really is)
      const posts = (world?.solids?.(at.x, at.z) ?? []).filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < 12 + b.hl).map((b) => ({ x: lateral + (b.x - at.x) * cH - (b.z - at.z) * sH, y: (b.x - at.x) * sH + (b.z - at.z) * cH, ax: b.ax * cH - b.az * sH, ay: b.ax * sH + b.az * cH, hl: b.hl, hw: b.hw }));
      const P = { k, posts, left: edge(1), right: edge(-1), cars: agents.filter((a) => Math.abs(a.m - metres) < 14 && Math.abs(a.vm) < 1).map((a) => ({ x: a.lat, y: a.m - metres })) };
      const here = { x: lateral, y: 0, h };
      if (Math.abs(h) < TURN.done && along > -0.3) {
        if (!out) return end();
        // Between stopped cars, with a way on: the brain's to take. If it finds the gap too tight the two would wait for each other for good: then past them from here, at a walk.
        const w = goes(P, here);
        if (w != null) {
          if (Math.hypot(at.x - sx, at.z - sz) > 1.5 && stood < TURN.walk) { stood = 0; sx = at.x; sz = at.z; }
          stood += dt; push = dirNow === 0 && stood > TURN.walk ? push + dt : 0;
          if (push > 1.5) { stood = push = 0; rest = 3; return end(); } // (caught on something: the other ways out)
          if (stood < TURN.walk) return end();
          if (!P.cars.some((a) => a.y > -4.6 && a.y < 10 && Math.abs(a.x - lateral) < 2.8)) { stood = 0; return end(); }
          const inWay = agents.some((a) => { const d = a.m - metres; return Math.abs(a.vm) >= 1 && d > -2 && d < (a.vm < 0 ? 25 : 9) && Math.abs(a.lat - lateral) < 2.3; }); // (someone moving just ahead: let them clear)
          move = null; barred = 0; held = 0;
          if (inWay) { push = 0; return { throttle: 0, brake: 0, steer: w, handbrake: 1, direct: true }; }
          return { throttle: clamp((2.2 - along) * TURN.gas, 0, 0.6), brake: along > 3 ? 0.4 : 0, steer: w, handbrake: 0, direct: true };
        }
      }
      if (!move) {
        moves = plan(P, here, barred) ?? plan(P, here, 0) ?? plan(P, here, 0, -0.25) ?? plan(P, here, barred, -0.25, true) ?? plan(P, here, 0, -0.25, true) ?? []; least = P.least;
        limit = Math.max(least, Math.min(0, least + 0.12, room(P, here.x, 0, h) - 0.03)); // (a little more than the plan had, unless it is standing closer than that already)
        if (!moves.length) { rest = 3; return end(); }
        move = moves[0]; gone = held = push = 0;
      }
      // Look first: standing off someone's way with a car about to come through, let it by.
      const comes = agents.some((a) => { const d = (metres - a.m) * Math.sign(a.vm), t = d / Math.max(1, Math.abs(a.vm)); return Math.abs(a.vm) > 3 && d > 2 && t < (begun ? 2.5 : 4.5) && Math.abs(a.lat - lateral) > 2.4; }); // (the first move is the long sweep over both lanes)
      if (gone < 0.2 && v < 0.5 && comes && wait < 6) { wait += dt; return { throttle: 0, brake: 0, steer: move.steer, handbrake: 1, direct: true }; }
      // The wheel over before it rolls; the next move's lock already going on as this one stops.
      const turned = Math.abs(s.steer - move.steer * lock) < 0.22;
      held += dt;
      if (v < 0.4 && !turned && held < 0.6) return { throttle: 0, brake: 0, steer: move.steer, handbrake: 1, direct: true };
      const moving = dirNow === move.dir ? Math.abs(along) : 0;
      gone += moving * dt; if (gone > 0.2) begun = true;
      // how far on is it clear?
      const stopIn = (moving * moving) / (2 * 3.5) + moving * 0.2; let q = here, clear = 0, r0 = room(P, q.x, q.y, q.h);
      while (clear < stopIn + 1.5) { const n = roll(q, move.dir, move.steer, D), r = room(P, n.x, n.y, n.h); if (r < limit && r <= r0 + 1e-3) break; q = n; r0 = r; clear += D; }
      const left = moves.length > 1 || moves[0].len < 9 && gone > moves[0].len + 1.5 ? Math.min(clear, move.len - gone) : clear;
      push = dirNow === 0 && moving < 0.15 ? push + dt : 0; // (pushing and going nowhere)
      const jammed = push > 1.3;
      if (left <= stopIn || jammed) {
        if (moving > 0.6 && !jammed) { const b = 0.8, st = moving < 1 ? moves[1]?.steer ?? move.steer : move.steer; return move.dir > 0 ? { throttle: 0, brake: b, steer: st, handbrake: 0, direct: true } : { throttle: b, brake: 0, steer: st, handbrake: 0, direct: true }; }
        barred = -move.dir; move = null;
        return { throttle: 0, brake: 0, steer: moves[1]?.steer ?? 0, handbrake: 1, direct: true };
      }
      const want = Math.min(TURN.pace, Math.sqrt(2 * 3.2 * Math.max(0.1, left))), err = want - moving, go = dirNow && dirNow !== move.dir ? 0.8 : clamp(0.25 + err * TURN.gas, 0, TURN.most);
      return move.dir > 0 ? { throttle: go, brake: 0, steer: move.steer, handbrake: 0, direct: true } : { throttle: 0, brake: go, steer: move.steer, handbrake: 0, direct: true };
    },
  };
}

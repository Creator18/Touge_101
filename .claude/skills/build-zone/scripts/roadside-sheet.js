// Small things by the road, close up (build-zone): after skyline.js or boot.js + extra().
//   await (await import('/.claude/skills/build-zone/scripts/roadside-sheet.js')).default(O.course.greekMarks(7000, 14000).filter((q) => q.kind === 'shrine').slice(0, 6))
// Each mark: { m, across, sea (true: the sea's side), dir (a sign's: it faces a driver going that way) }
export default (marks, { cols = 3, fov = 40, dist = 3.2, up = 1.5, aim = 1.1 } = {}) => run(async () => {
  S0(cols, Math.ceil(marks.length / cols));
  for (const q of marks) { await go(q.m); const a = q.across * (q.sea ? 1 : -1), s = Math.sign(a); if (q.dir) S([-q.dir * dist, a - s * 0.3, up], [0, a, aim], fov); else S([-dist * 0.45, a - s * dist, up], [0, a, aim], fov); }
});

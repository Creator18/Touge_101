// Wait until the page is driving after a reload (build-zone):
//   await (await import('/.claude/skills/build-zone/scripts/ready.js')).default();
export default async function ready(ms = 20000) {
  const t = Date.now();
  while (Date.now() - t < ms && !(window.__dev?.course?.()?.netRuns && (__dev.intro().p >= 1 || !__dev.intro().on))) await new Promise((r) => setTimeout(r, 200));
  return Date.now() - t;
}

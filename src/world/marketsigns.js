// The lettering and picture signs of England's market town: the lower half of the one signs picture (harbour.js). Every name is invented.
//   NAMES[k]: [what the shop board says, its picture or null]; board k is painted for a shop front of colour SHOPS[k % 8] (markethouses.js).

export const NAMES = [
  ['MISS ROOK’S SWEETS', null], ['FENWARD CLOCKS', null], ['QUILLEY & SON SADDLERS', null], ['MARCHER BOOKS', 5], ['W. TANSLEY BUTCHER', null], ['THE DROWSY KETTLE', 4], ['HOBDEN IRONMONGER', 1], ['PIPPIN GREENGROCER', null],
  ['PENNYFOLD BAKERS', 3], ['CROCKET & DAY FISH', 2], ['OAKAPPLE ANTIQUES', null], ['J. STARLING TAILOR', 6], ['DUNNOCK WINES', null], ['HARROWBY CHEESE', null], ['GOSLING SHOES', 0], ['LARKSPUR FLOWERS', null],
  ['THIMBLE & THREAD', 6], ['THE PAPER MOTH', 5], ['E. WICKSTEED HATTER', null], ['THE BLUE CUP', 4], ['BRAMLING CHEMIST', null], ['MARLPIT POTTERY', null], ['TOLLEY LOCKSMITH', 1], ['TEASEL TOYS', null],
  ['ORCHARD TEA ROOMS', 4], ['BY THE BOOK', 5], ['PASCO & PIKE FISH', 2], ['COBBLEDICK SHOES', 0], ['THE CORNER LOAF', 3], ['OTTER & ELM', null], ['SLATE & PENCIL', null], ['HONEYCOTE BAKERS', 3]];
export const boardOf = (paint) => ((((paint >> 16) & 255) + ((paint >> 8) & 255)) < 260 ? 0.72 : 0.42); // how much darker than its shop front a board is
const Y0 = 1024;
export const MSIGN = { name: (k) => [(k & 1) * 512 + 2, Y0 + (k >> 1) * 48 + 2, 508, 44], picture: (k) => [k * 128 + 2, Y0 + 770, 124, 156], inn: [2, Y0 + 930, 700, 60] };
export const PSIGN = { high: [2, Y0 + 994, 348, 28], refuge: [354, Y0 + 994, 348, 28], pass: [706, Y0 + 930, 140, 92], hotel: [[850, Y0 + 930, 172, 44], [850, Y0 + 978, 172, 44]] }; // (the forest pass: firworks.js; invented too) // (a hair inside, or a neighbour's colour shows)

export function drawMarketSigns(g, SHOPS) {
  const css = (hex, k = 1) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return `rgb(${f(16)},${f(8)},${f(0)})`; }, INK = '#1d1a1a';
  const text = (t, c, x, y, px, max) => { g.font = `700 ${px}px Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y, max); };
  NAMES.forEach(([t], k) => { const x = (k & 1) * 512, y = Y0 + (k >> 1) * 48, p = SHOPS[k % 8]; g.fillStyle = css(p, boardOf(p)); g.fillRect(x, y, 512, 48); text(t, 'rgba(0,0,0,.5)', x + 258, y + 28, 37, 480); text(t, k % 3 ? '#e9d9a8' : '#f1ece0', x + 256, y + 26, 37, 480); });
  g.fillStyle = '#26221f'; g.fillRect(0, Y0 + 928, 704, 64); text('THE MOON & ROOK INN', '#e6c77c', 352, Y0 + 962, 50, 660);
  ['COL DE LA SERRE  2361 m', 'REFUGE DU COL'].forEach((t, k) => { g.fillStyle = k ? '#8e3328' : '#e9ece6'; g.fillRect(k * 352, Y0 + 992, 352, 32); if (!k) { g.fillStyle = '#2c5a50'; g.fillRect(4, Y0 + 996, 344, 24); } text(t, '#f4f2e8', 176 + k * 352, Y0 + 1009, k ? 24 : 21, 330); });
  g.fillStyle = '#e9ece6'; g.fillRect(704, Y0 + 928, 144, 96); g.fillStyle = '#2c5a50'; g.fillRect(710, Y0 + 934, 132, 84); [['COL DE', 20, 950], ['MALAVENTE', 21, 973], ['1607 m', 24, 1001]].forEach(([t, px, y]) => text(t, '#f4f2e8', 776, Y0 + y, px, 124));
  ['HÔTEL DES SAPINS', 'AUBERGE DU TÉTRAS'].forEach((t, k) => { g.fillStyle = '#5a3a2a'; g.fillRect(848, Y0 + 928 + k * 48, 176, 48); text(t, '#f1e3bd', 936, Y0 + 953 + k * 48, 21, 166); });
  const draw = [
    (l) => { l([[-14, -52], [14, -52], [12, 2], [40, 16], [46, 34], [-16, 34], [-16, 10]], '#6d3f2a'); l([[-18, 34], [48, 34], [48, 42], [-18, 42]], INK); for (const y of [-34, -20, -6]) l([[0, y], [13, y + 3]], null, '#e9d9a8'); }, // a boot
    (l, c) => { c(0, -34, 20, '#d6b25a'); c(0, -34, 9, '#2f4a40'); l([[-5, -14], [5, -14], [5, 50], [-5, 50]], '#d6b25a'); l([[5, 26], [24, 26], [24, 36], [5, 36]], '#d6b25a'); l([[5, 40], [20, 40], [20, 50], [5, 50]], '#d6b25a'); }, // a key
    (l, c) => { l([[-48, 0], [-22, -22], [14, -18], [30, 0], [14, 18], [-22, 22]], '#b9c6cc'); l([[26, 0], [50, -22], [44, 0], [50, 22]], '#8fa3ad'); l([[-14, -21], [4, -34], [10, -19]], '#8fa3ad'); c(-32, -5, 4, INK); for (const x of [-14, 0, 13]) l([[x, -13], [x + 5, 0], [x, 13]], null, INK); }, // a fish
    (l) => { l([[-44, 18], [-46, -4], [-30, -24], [0, -30], [30, -24], [46, -4], [44, 18], [0, 24]], '#c98a48'); for (const x of [-22, 0, 22]) l([[x - 8, -18], [x + 6, 4]], null, '#6b4020'); }, // a loaf
    (l) => { l([[-30, -10], [26, -10], [20, 26], [8, 36], [-12, 36], [-24, 26]], '#dfe6ea'); l([[26, -4], [44, -2], [42, 16], [22, 20]], null, '#dfe6ea'); l([[-42, 38], [38, 38], [28, 46], [-32, 46]], '#dfe6ea'); for (const x of [-14, 4]) l([[x, -18], [x + 8, -28], [x, -38], [x + 7, -50]], null, '#f1ece0'); }, // a cup
    (l) => { l([[0, -26], [-46, -34], [-46, 28], [0, 38]], '#efe6cf'); l([[0, -26], [46, -34], [46, 28], [0, 38]], '#ded2b4'); for (const y of [-18, -4, 10]) { l([[-38, y - 5], [-8, y]], null, '#5b4838'); l([[38, y - 5], [8, y]], null, '#5b4838'); } }, // a book
    (l, c) => { l([[-6, 8], [-26, -50], [-18, -52], [8, 6]], '#c4ccd0'); l([[6, 8], [26, -50], [18, -52], [-8, 6]], '#aab4ba'); for (const x of [-18, 18]) { c(x, 28, 16, '#b8433c'); c(x, 28, 7, '#e8e2d0'); } }, // scissors
    (l, c, bg) => { c(6, -14, 40, '#ecd488'); c(24, -24, 34, bg); l([[-34, 40], [-20, 14], [-2, 4], [16, 12], [12, 20], [26, 26], [6, 28], [-6, 40], [-12, 60], [-18, 42]], '#14161a'); l([[-60, 56], [60, 50], [60, 56], [-60, 62]], '#5b4838'); }]; // the moon and a rook on a bough
  const back = ['#d9cdb0', '#2f4a40', '#23404f', '#e8e2d0', '#6b2f2c', '#23303f', '#e8e2d0', '#23304a'];
  draw.forEach((f, k) => { const cx = k * 128 + 64, cy = Y0 + 768 + 80; g.fillStyle = INK; g.fillRect(k * 128, Y0 + 768, 128, 160); g.fillStyle = '#c9a552'; g.fillRect(k * 128 + 7, Y0 + 775, 114, 146); g.fillStyle = back[k]; g.fillRect(k * 128 + 12, Y0 + 780, 104, 136); g.save(); g.beginPath(); g.rect(k * 128 + 12, Y0 + 780, 104, 136); g.clip(); g.translate(cx, cy); g.lineJoin = g.lineCap = 'round';
    f((P, fill, line) => { g.beginPath(); P.forEach(([x, y], q) => (q ? g.lineTo(x, y) : g.moveTo(x, y))); if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); } g.strokeStyle = line ?? INK; g.lineWidth = line ? 4 : 3.5; g.stroke(); }, (x, y, R, fill) => { g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = fill; g.fill(); if (fill !== back[k]) { g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } }, back[k]); g.restore(); });
}

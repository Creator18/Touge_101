// The game's picture: always 16:9, the largest that fits in the window, centred, with
// black bars round it. index.html's CSS makes the page's body that frame (same sums, so
// position: fixed is fixed to the frame, and --vw / --vh are 1% of it: use those, never
// plain vw / vh). Code that needs the size reads it here, never innerWidth / innerHeight.
//
//   frame.w, frame.h         its size (px); 0 in a hidden pane
//   frame.left, frame.top    its corner in the window (take off a mouse event's clientX / Y)

export const ASPECT = 16 / 9;

export const frame = {
  get w() { return Math.min(innerWidth, innerHeight * ASPECT); },
  get h() { return Math.min(innerHeight, innerWidth / ASPECT); },
  get left() { return (innerWidth - this.w) / 2; },
  get top() { return (innerHeight - this.h) / 2; },
};

// The car select is laid out in px for 1280x720 and zoomed with the frame (manga.css,
// --menu). Set here, as the page loads, so it's right before the menu is
// built and measures its text.
export const menuScale = () => frame.w / 1280 || 1;
const setMenu = () => document.documentElement.style.setProperty('--menu', menuScale());
setMenu();
addEventListener('resize', setMenu);

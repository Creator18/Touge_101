// Radio: a YouTube playlist (or one video) playing instead of the game's own music.
//
//   const radio = createRadio(audio);   // audio.js: its Music / volume settings and mute
//   radio.key(e) → true if it used the key (Y opens / closes, [ ] previous / next track)
//   radio.enable(on) → only while driving: off, it's hidden and paused
//
// It plays through YouTube's own embedded player (IFrame Player API), kept on the page at
// 200×200 (a hidden player stops) but covered by a record spinning on a turntable: the
// music, not the video. (YouTube's terms want the video visible; the owner chose to
// cover it.) Closing the radio pauses the music. The link is kept per browser.
// While it plays, the game's own music steps aside (audio.holdMusic).

const KEY = 'touge101-radio';
let apiReady = null;

function loadApi() {
  apiReady ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { apiReady = null; reject(new Error('YouTube could not be reached')); };
    document.head.appendChild(s);
  });
  return apiReady;
}

// A playlist (list=…) or a single video (v=…, youtu.be/…, /shorts/…, /embed/…).
export function parseLink(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  let u;
  try { u = new URL(t.includes('://') ? t : `https://${t}`); } catch { return /^PL[\w-]{10,}$|^[\w-]{11}$/.test(t) ? (t.length === 11 ? { video: t } : { list: t }) : null; }
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)youtube-nocookie\.com$/.test(u.hostname)) return null;
  const list = u.searchParams.get('list');
  let video = u.searchParams.get('v');
  if (!video && u.hostname.endsWith('youtu.be')) video = u.pathname.slice(1);
  if (!video) video = u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1] ?? null;
  if (list && /^[\w-]+$/.test(list)) return { list, video: video && /^[\w-]{11}$/.test(video) ? video : null };
  if (video && /^[\w-]{11}$/.test(video)) return { video };
  return null;
}

export function createRadio(audio) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  const root = document.createElement('div');
  root.id = 'radio';
  root.className = 'closed';
  root.innerHTML = `
    <button class="rd-tab" title="YouTube radio">♪ RADIO <kbd>Y</kbd></button>
    <div class="rd-box">
      <header><b>RADIO</b><span class="rd-now">No playlist yet</span><button class="rd-x" title="Close (pauses)">✕</button></header>
      <div class="rd-screen"><div class="rd-player"></div><div class="rd-deck"><div class="rd-disc"><i></i></div><div class="rd-arm"></div></div><div class="rd-empty">PASTE A YOUTUBE<br>PLAYLIST LINK BELOW</div></div>
      <div class="rd-ctl">
        <button data-a="prev" title="Previous [">⏮</button><button data-a="play" title="Play / pause">⏯</button><button data-a="next" title="Next ]">⏭</button>
        <button data-a="shuffle" title="Shuffle">⤨</button><button data-a="link" class="rd-linkbtn">LINK</button>
      </div>
      <form class="rd-link">
        <input placeholder="YOUTUBE PLAYLIST LINK" autocomplete="off" spellcheck="false" />
        <button>LOAD</button>
        <p class="rd-err"></p>
      </form>
    </div>`;
  document.body.appendChild(root);
  const $ = (q) => root.querySelector(q);
  const input = $('.rd-link input'), err = $('.rd-err'), now = $('.rd-now');
  input.value = saved.url ?? '';

  let player = null, playing = false, shuffle = !!saved.shuffle, skips = 0;
  const save = () => localStorage.setItem(KEY, JSON.stringify({ url: saved.url ?? '', shuffle }));
  $('[data-a=shuffle]').classList.toggle('on', shuffle);
  const showLink = (on) => root.classList.toggle('linking', on);
  showLink(!saved.url);

  // The radio follows the game's own volume, Music slider and sound on / off (U).
  const volume = () => Math.round(100 * Math.min(1, (audio.settings.master / 0.5) * audio.settings.music * 0.7));
  setInterval(() => {
    if (!player?.setVolume) return;
    player.setVolume(volume());
    if (audio.on) player.unMute?.(); else player.mute?.();
  }, 500);

  function setPlaying(on) {
    playing = on;
    root.classList.toggle('playing', on);
    audio.holdMusic(on);
  }
  function showTitle() {
    const d = player?.getVideoData?.();
    if (d?.title) now.textContent = d.title;
  }

  async function load(link) {
    err.textContent = '';
    let YT;
    try { YT = await loadApi(); } catch (e) { err.textContent = 'YOUTUBE COULD NOT BE REACHED'; return; }
    root.classList.add('loaded');
    now.textContent = 'Loading…';
    const vars = { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 };
    if (link.list) Object.assign(vars, { listType: 'playlist', list: link.list });
    else Object.assign(vars, { loop: 1, playlist: link.video });
    player?.destroy?.();
    const host = document.createElement('div');
    $('.rd-player').replaceChildren(host);
    player = new YT.Player(host, {
      width: 200, height: 200,
      videoId: link.video ?? undefined,
      playerVars: vars,
      events: {
        onReady: () => {
          player.setVolume(volume());
          if (!audio.on) player.mute();
          if (link.list) { player.setShuffle(shuffle); player.setLoop(true); }
          if (!root.classList.contains('closed')) player.playVideo();
        },
        onStateChange: (e) => {
          const S = YT.PlayerState;
          if (e.data === S.PLAYING) { skips = 0; showTitle(); }
          setPlaying(e.data === S.PLAYING || e.data === S.BUFFERING);
          if (e.data === S.ENDED && !link.list) player.playVideo();
        },
        // 101 / 150: its owner doesn't allow embedding; 100: gone. Skip on (not forever).
        onError: (e) => {
          if (link.list && skips++ < 8) { now.textContent = 'Skipping a video that won’t play here…'; player.nextVideo(); }
          else { now.textContent = 'This video won’t play outside YouTube'; setPlaying(false); }
        },
      },
    });
  }

  $('.rd-link').addEventListener('submit', (e) => {
    e.preventDefault();
    const link = parseLink(input.value);
    if (!link) { err.textContent = 'THAT’S NOT A YOUTUBE LINK'; return; }
    saved.url = input.value.trim();
    save();
    showLink(false);
    load(link);
  });
  // Typing a link: the page's keys (steering, menus) don't see it.
  input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { showLink(false); input.blur(); } });

  const act = {
    prev: () => player?.previousVideo?.(),
    next: () => player?.nextVideo?.(),
    play: () => { if (!player?.getPlayerState) return; if (playing) player.pauseVideo(); else player.playVideo(); },
    shuffle: () => { shuffle = !shuffle; $('[data-a=shuffle]').classList.toggle('on', shuffle); save(); player?.setShuffle?.(shuffle); },
    link: () => { showLink(!root.classList.contains('linking')); if (root.classList.contains('linking')) setTimeout(() => input.focus(), 20); },
  };
  root.querySelectorAll('.rd-ctl button').forEach((b) => b.addEventListener('click', () => { act[b.dataset.a](); b.blur(); }));

  function open(on = root.classList.contains('closed')) {
    root.classList.toggle('closed', !on);
    if (on) {
      if (player?.playVideo) player.playVideo();
      else if (saved.url) { const l = parseLink(saved.url); if (l) load(l); }
      else setTimeout(() => input.focus(), 20);
    } else {
      player?.pauseVideo?.(); // never playing while hidden
      setPlaying(false);
      input.blur();
    }
  }
  $('.rd-tab').addEventListener('click', () => open(true));
  $('.rd-x').addEventListener('click', () => open(false));

  let enabled = false;
  function enable(on) {
    enabled = !!on;
    root.classList.toggle('enabled', enabled);
    if (!enabled && !root.classList.contains('closed')) open(false);
  }

  function key(e) {
    if (!enabled) return false;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
    if (e.code === 'KeyY') { open(); return true; }
    if (root.classList.contains('closed')) return false;
    if (e.code === 'BracketRight') { act.next(); return true; }
    if (e.code === 'BracketLeft') { act.prev(); return true; }
    return false;
  }

  return { key, open, enable, get playing() { return playing; } };
}

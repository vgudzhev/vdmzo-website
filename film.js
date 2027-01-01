// English security page: one scroll is one step. A swipe, a turn of the wheel or a key starts the next
// piece of our own 3D film; the old text leaves, the new one comes, and the film stops by itself.
// Without this file, with reduced motion or with data saving on, the page stays an ordinary page with
// still pictures. The visitor can still ask for the moving version there, with a button.
(() => {
  const story = document.querySelector('.story[data-film]');
  if (!story) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saving = navigator.connection && navigator.connection.saveData;
  const flat = window.matchMedia('(max-height: 520px) and (orientation: landscape)'); // a phone on its side

  if (calm || saving) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-ghost story-play';
    button.textContent = story.dataset.play;
    button.addEventListener('click', () => {
      button.remove();
      document.documentElement.classList.add('is-moving');
      start(1);
    });
    story.querySelector('.hero-cta').append(button);
  } else if (flat.matches) {
    // Too low for the picture and the text: start when the phone is turned upright
    flat.addEventListener('change', () => start(), { once: true });
  } else start();

  function start(first) {
    const root = document.documentElement;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const make = (tag, name, parent) => {
      const el = document.createElement(tag);
      el.className = name;
      if (parent) parent.append(el);
      return el;
    };

    /* ---------- the stage ---------- */
    const rests = story.dataset.stops.split(' ').map(Number); // where the film stands at each step, in seconds
    const rates = (story.dataset.rates || '').split(' ').map(Number); // how fast it runs to that place
    const STEPS = rests.length;
    const sections = [...story.querySelectorAll(':scope > section')];
    const poster = story.querySelector('.scene img'); // the first picture in high resolution
    const windows = story.querySelector('.film');
    const layer = () => {
      const stage = make('div', 'deck-stage', make('div', 'deck-track', story));
      return stage;
    };
    const back = layer();
    back.setAttribute('aria-hidden', 'true');
    const picture = make('div', 'deck-picture', back);
    const video = make('video', '', picture);
    make('span', 'deck-note', back).textContent = story.querySelector('figcaption').textContent;
    const front = layer();
    // Each section keeps its place on the page, for the links; its text moves to the stage
    const firsts = {}; // section id: its first step
    const slides = [];
    let count = 0;
    sections.forEach((section) => {
      const steps = Number(section.dataset.steps || 1);
      const slide = make('div', `slide slide-${section.id}${section.classList.contains('hero-scene') ? ' hero-scene' : ''}`, front);
      slide.append(section.querySelector(':scope > .container'));
      section.style.setProperty('--steps', steps);
      firsts[section.id] = count;
      slides.push({ slide, from: count, to: count + steps - 1, tell: Number(section.dataset.tell || 0) });
      count += steps;
    });
    front.append(windows);
    windows.hidden = false;
    const hint = make('span', 'deck-hint', slides[0].slide);
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = story.dataset.hint;
    const beats = [...front.querySelectorAll('.beats li')];
    const captions = beats.flatMap((el, i) => Array(Number(el.dataset.steps || 1)).fill(i)); // which caption each of the last steps has
    story.classList.add('deck');
    root.classList.add('is-steps');

    /* ---------- the picture: a video, and a still for each step for when it is not ready ---------- */
    const small = picture.clientWidth / picture.clientHeight < 0.8; // phones get a narrower cut
    const kind = small ? '-phone' : '';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.disableRemotePlayback = true;
    video.preload = 'auto';
    video.tabIndex = -1;
    let broken = false; // no video here: the stills do the work
    video.addEventListener('loadedmetadata', () => { if (scene > 0 && !run) rest(); });
    const source = `${story.dataset.film}film${kind}.mp4`;
    const load = (src) => {
      video.src = src;
      video.load();
    };
    video.addEventListener('error', () => {
      if (video.src.startsWith('blob:')) load(source); // not from memory, then from the address
      else {
        broken = true;
        useStill();
      }
    });
    // An iPhone or iPad does not load a video before it plays, so fetch the whole file first. Until then the stills do the work
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (apple) {
      window.fetch(source).then((reply) => {
        if (!reply.ok) throw new Error(reply.status);
        return reply.blob();
      }).then((file) => load(URL.createObjectURL(file))).catch(() => load(source));
    } else load(source);
    const stills = rests.map((_, i) => {
      const img = make('img', 'deck-still', picture);
      img.alt = '';
      img.decoding = 'async';
      if (!i) img.classList.add('is-poster');
      img.src = i ? `${story.dataset.film}step-${i}${kind}.webp` : poster.currentSrc || poster.src;
      return img;
    });
    let on = 0; // the still that covers the video, -1 for none
    const still = (n) => {
      on = n;
      stills.forEach((img, i) => img.classList.toggle('is-on', i === n));
    };
    still(0);

    /* ---------- where things are ---------- */
    const more = [...document.querySelectorAll('[data-stop]')]; // the parts below the film that have a step of their own
    let places; // the scroll position of every step
    let height;
    const measure = () => {
      height = window.innerHeight;
      // How far the heading of a text starts below its place, while the text under it is not there yet
      slides.forEach(({ slide, tell }) => {
        const head = slide.querySelector('h2');
        if (!tell || !head) return;
        const text = [...slide.querySelectorAll('p')].pop();
        slide.style.setProperty('--drop', `${text.offsetTop + text.offsetHeight - head.offsetTop - head.offsetHeight}px`);
      });
      const top = story.offsetTop;
      const slot = story.offsetHeight / STEPS;
      places = rests.map((_, i) => Math.round(top + i * slot));
      more.forEach((el, i) => {
        const at = el.getBoundingClientRect().top + window.scrollY;
        places.push(Math.round(at));
        // Taller than the screen, and something follows: its end is a step too
        const extra = el.offsetHeight - height;
        if (i < more.length - 1 && extra > 24) places.push(Math.round(at + extra));
        el.dataset.place = Math.round(at);
      });
    };
    const LAST = () => places.length - 1;

    let now = 0; // the step
    let scene = 0; // the step that is on the stage; it stays there while the page moves on below it
    let run; // the piece that is playing: { from, to, time, speed, still }
    const seconds = () => (run ? run.time : Infinity); // since the step began

    /* ---------- the windows on the picture ---------- */
    const phone = windows.querySelector('.film-phone');
    const terminal = windows.querySelector('.film-term');
    const tag = windows.querySelector('.film-tag');
    const link = windows.querySelector('.film-link');
    const pulse = windows.querySelector('.film-pulse');
    const counter = windows.querySelector('[data-count]');
    const clock = windows.querySelector('.film-time');
    // "6 1.5" is a second and a half after step 6 began
    const moment = (text, other) => (text ? text.split(' ').map(Number) : other);
    const timed = [...windows.querySelectorAll('[data-in], [data-out]')].map((el) => ({
      el, from: moment(el.dataset.in, [-1, 0]), to: moment(el.dataset.out, [99, 0]),
    }));
    const past = ([step, time]) => scene > step || (scene === step && seconds() >= time);
    const CALL = Number(windows.dataset.call); // the step that asks; before it the phone rings, after it the plan is approved
    const SAID = [CALL, Number(windows.dataset.said)];
    const [all, ...counting] = counter.dataset.count.split(' ').map(Number); // number, step, from, to
    let answer = ''; // what the visitor pressed
    let since; // when the call was answered

    // "135 .63 .48 141 .65 .47": in picture 135 the thing is at 63% of the width and 48% of the height
    const list = (text, size) => {
      const numbers = text.split(' ').map(Number);
      return Array.from({ length: numbers.length / size }, (_, i) => numbers.slice(i * size, (i + 1) * size));
    };
    const lamp = list(windows.dataset.lamp, 3);
    const server = list(windows.dataset.server, 3);
    const cut = list(windows.dataset.cut, 2); // phones: where the cut begins
    const WIDTH = 0.64; // phones: how much of the width it shows
    const between = (rows, n) => {
      const i = Math.max(1, rows.findIndex(([at]) => at >= n));
      if (n >= rows[rows.length - 1][0]) return rows[rows.length - 1].slice(1);
      const [a, b] = [rows[i - 1], rows[i]];
      const k = clamp((n - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
    };
    const shown = () => {
      if (on >= 0) return rests[on] * 30;
      return (run && !run.still ? video.currentTime : rests[scene]) * 30;
    };
    const find = (rows) => {
      const n = shown();
      let [x, y] = between(rows, n);
      if (small) x = (x - between(cut, n)[0]) / WIDTH;
      const ratio = small ? 0.8 : 1.25;
      const wide = Math.max(picture.clientWidth, picture.clientHeight * ratio);
      return [
        picture.offsetLeft + picture.clientWidth / 2 + (x - 0.5) * wide,
        picture.offsetTop + picture.clientHeight / 2 + (y - 0.5) * (wide / ratio),
      ];
    };
    // A line to the window that is speaking: from the machine to the terminal, from the marked server to the phone
    const connect = () => {
      const calling = phone.classList.contains('is-in');
      const [x, y] = find(calling ? server : lamp);
      const { offsetLeft: left, offsetTop: top, offsetWidth: wide, offsetHeight: high } = calling ? phone : terminal;
      const edge = calling && picture.offsetLeft > 0 ? top - high / 2 : top; // beside the text the phone is centred with a transform
      const at = Math.max(left + 24, Math.min(left + wide - 24, x));
      const turn = at === x ? '' : `H${at}`;
      let path = '';
      if (calling && x > left + wide + 8) {
        const level = Math.max(edge + 50, Math.min(edge + high - 50, y));
        path = `M${x} ${y}${level === y ? '' : `V${level}`}H${left + wide}`;
      } else if (y > edge + high + 8) path = `M${x} ${y}${turn}V${edge + high}`;
      else if (y < edge - 8) path = `M${x} ${y}${turn}V${edge}`;
      link.style.visibility = path ? '' : 'hidden';
      if (!path) return;
      link.firstElementChild.setAttribute('d', path);
      link.lastElementChild.setAttribute('cx', x);
      link.lastElementChild.setAttribute('cy', y);
    };
    window.setInterval(() => {
      if (since === undefined) return;
      const s = Math.floor((performance.now() - since) / 1000);
      clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }, 250);

    const show = () => {
      if (scene !== CALL) answer = '';
      timed.forEach(({ el, from, to }) => el.classList.toggle('is-in', past(from) && !past(to)));
      let screen = 'ring';
      if (scene > CALL) screen = 'yes';
      else if (scene === CALL) screen = answer || 'ask';
      if (phone.dataset.screen !== screen) phone.dataset.screen = screen;
      if (screen !== 'ask' || scene !== CALL) since = undefined;
      else if (since === undefined) {
        since = performance.now();
        clock.textContent = '0:00';
      }
      slides.forEach(({ slide, from, to, tell }) => slide.classList.toggle('is-told', scene > to || past([from, tell])));
      phone.classList.toggle('is-said', past(SAID));
      const [step, a, b] = counting;
      let done = all;
      if (scene < step) done = 0;
      else if (scene === step) done = Math.round(all * clamp((seconds() - a) / (b - a)));
      if (counter.textContent !== String(done)) counter.textContent = done;
      if (link.classList.contains('is-in')) connect();
      const put = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
      if (pulse.classList.contains('is-in')) put(pulse, ...find(server));
      if (tag.classList.contains('is-in')) {
        const [x, y] = find(server);
        put(tag, Math.min(x, windows.clientWidth - tag.offsetLeft - tag.offsetWidth - 12), y); // it stays on the screen
      }
    };
    const texts = () => {
      slides.forEach(({ slide, from, to }) => {
        slide.classList.toggle('is-now', scene >= from && scene <= to);
        slide.classList.toggle('is-past', scene > to);
      });
      const beat = captions[scene - (STEPS - captions.length)] ?? -1;
      beats.forEach((el, i) => {
        el.classList.toggle('is-now', i === beat);
        el.classList.toggle('is-done', i < beat);
      });
      story.classList.toggle('is-open', scene > 0); // on wide screens the picture opens up towards the text
    };

    /* ---------- playing ---------- */
    let last = 0;
    let awake = false;
    const length = rests.map((_, i) => {
      const script = timed.flatMap(({ from, to }) => [from, to]).filter(([step]) => step === i).map(([, time]) => time);
      const told = slides.filter(({ from }) => from === i).map(({ tell }) => tell);
      return {
        film: Math.max(i ? (rests[i] - rests[i - 1]) / (rates[i] || 1) : 0, ...script, ...told) + 0.05,
        still: Math.max(0.7, ...script) + 0.05, // nothing to wait for
      };
    });
    const tick = (time) => {
      const dt = last ? Math.max(0, Math.min(0.1, (time - last) / 1000)) : 0.016;
      last = time;
      if (run) {
        if (!run.still && !run.done) {
          const at = video.currentTime;
          if (run.behind && at >= run.from) {
            run.behind = false;
            video.playbackRate = rates[scene] || 1;
          }
          if (at >= run.to - 0.02 || video.ended) {
            video.pause();
            run.done = true;
          } else if (at !== run.at && !video.seeking) {
            run.at = at;
            run.wait = 0;
            if (on >= 0 && at > run.from) still(-1);
          } else {
            // The line is slow or the phone holds the video back: after a moment go on with the still of this step
            run.wait += dt;
            if (run.wait > 0.9) useStill();
          }
        }
        // The windows wait for the picture
        if (run.still || run.done || run.wait < 0.12) run.time = run.behind ? Math.min(0.3, run.time + dt) : run.time + dt;
        if (run.time >= (run.still ? length[scene].still : length[scene].film) && (run.still || run.done)) run = undefined;
      }
      show();
      if (run) window.requestAnimationFrame(tick);
      else awake = false;
    };
    const wake = () => {
      if (awake) return;
      awake = true;
      last = 0;
      window.requestAnimationFrame(tick);
    };
    function useStill() {
      if (!run || run.still) return;
      run.still = true;
      video.pause();
      still(scene);
    }
    // Stand still at a step
    const rest = () => {
      run = undefined;
      video.pause();
      still(scene);
      if (!broken && video.readyState) {
        const mine = scene;
        const ready = () => { if (!run && scene === mine && scene > 0 && video.readyState >= 2) still(-1); };
        if (Math.abs(video.currentTime - rests[scene]) < 0.05) ready();
        else {
          video.addEventListener('seeked', () => window.setTimeout(ready, 450), { once: true });
          video.currentTime = rests[scene];
        }
      }
      texts();
      wake();
    };
    // Run to the step from the one before it
    const play = () => {
      const from = rests[scene - 1];
      const off = broken || !video.src; // no video, or not here yet
      // The piece before this one still plays: the film does not jump, it runs quickly to its end and goes on
      const behind = Boolean(!off && run && !run.still && on < 0 && video.currentTime < from && video.currentTime >= (rests[scene - 2] || 0));
      run = { from, to: rests[scene], time: 0, wait: 0, still: off, behind };
      if (off) still(scene);
      else {
        if (!behind && Math.abs(video.currentTime - from) > 0.12) {
          still(scene - 1);
          video.currentTime = from;
        }
        video.playbackRate = behind ? 3 : rates[scene] || 1;
        const mine = run;
        // Two frames after the page moved: in Safari's engine a video that starts together with the jump counts as off the screen and is held back
        const begin = () => {
          if (run !== mine || mine.still) return;
          const promise = video.play();
          if (promise) promise.catch(() => { if (run === mine && !mine.done) useStill(); });
        };
        window.requestAnimationFrame(() => window.requestAnimationFrame(begin));
      }
      texts();
      wake();
    };

    /* ---------- moving the page ---------- */
    let gliding = 0;
    let own = 0; // when this script last moved the page itself
    const put = (y) => {
      own = performance.now();
      window.scrollTo({ top: y, behavior: 'instant' });
    };
    const glide = (y, ms = 850, then = undefined) => {
      const from = window.scrollY;
      gliding += 1;
      const mine = gliding;
      let began = 0;
      const move = (time) => {
        if (mine !== gliding) return;
        began = began || time;
        const k = clamp((time - began) / ms);
        put(from + (y - from) * (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2));
        if (k < 1) window.requestAnimationFrame(move);
        else {
          gliding = 0;
          if (then) then();
        }
      };
      window.requestAnimationFrame(move);
    };
    let began = 0; // when the step began
    const go = (to, { film = true } = {}) => {
      if (to < 0 || to > LAST() || to === now) return;
      const from = now;
      now = to;
      began = performance.now();
      if (to < STEPS) {
        scene = to;
        if (from >= STEPS) { // from below: the stage comes back with the film at its place
          rest();
          glide(places[STEPS - 1], 850, () => put(places[to]));
          return;
        }
        put(places[to]);
        if (film && to > from) play();
        else rest();
        return;
      }
      if (from < STEPS - 1) put(places[STEPS - 1]); // what is on the stage stays there while the page moves on
      if (from < STEPS && run) { run = undefined; video.pause(); }
      glide(places[to]);
    };
    const step = (way) => {
      const busy = performance.now() - began;
      if (gliding) return;
      if (busy < (way > 0 && !answer ? 800 : 350)) return; // the same scroll, or the next one in a hurry
      go(now + way);
    };

    /* ---------- one gesture, one step ---------- */
    const inside = (el, way) => { // something under the finger that can scroll by itself
      for (let e = el; e && e !== document.body && e.nodeType === 1; e = e.parentElement) {
        if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(window.getComputedStyle(e).overflowY)) {
          if (way > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 2 : e.scrollTop > 2) return true;
        }
      }
      return false;
    };
    // Below the last step the page scrolls as usual
    const free = (way) => now === LAST() && !gliding && (way > 0 || window.scrollY > places[now] + 4);
    let turned = 0;
    let strength = 0;
    let way = 0;
    let armed = false;
    let sum = 0;
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || !e.deltaY) return;
      const size = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? height : 1);
      const to = Math.sign(size);
      const abs = Math.abs(size);
      // A touchpad goes on for a second after the fingers have left; that is not a new gesture
      const fresh = e.timeStamp - turned > 170 || to !== way || (abs > strength * 1.6 + 6 && abs > 24);
      turned = e.timeStamp;
      strength = abs;
      way = to;
      if (fresh) { armed = true; sum = 0; }
      if (free(to) || inside(e.target, to)) { armed = false; return; }
      e.preventDefault();
      sum += abs;
      if (!armed || sum < 8) return;
      armed = false;
      step(to);
    }, { passive: false });

    let finger;
    window.addEventListener('touchstart', (e) => {
      finger = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : undefined;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!finger || e.touches.length > 1 || finger.free) return;
      const dy = finger.y - e.touches[0].clientY;
      const dx = finger.x - e.touches[0].clientX;
      if (!finger.held) {
        if (!dy && !dx) return;
        const to = Math.sign(dy);
        // Sideways, on an own scroller, below the steps, or pulling the page down to load it again
        if (Math.abs(dx) > Math.abs(dy) * 1.2 || free(to) || inside(e.target, to) || (to < 0 && now === 0)) {
          finger.free = true;
          return;
        }
        finger.held = true;
      }
      if (e.cancelable) e.preventDefault();
      if (finger.used || Math.abs(dy) < 16) return;
      finger.used = true;
      step(Math.sign(dy));
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
      if (typing || (e.key === ' ' && e.target.closest('button, a, summary'))) return;
      let to = 0;
      if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey)) to = 1;
      if (['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey)) to = -1;
      if (!to || free(to) || inside(e.target, to)) return;
      e.preventDefault();
      if (!e.repeat) step(to);
    });

    // The scroll bar, a search on the page or a screen reader can move the page too: go to the step that is nearest
    let settle = 0;
    window.addEventListener('scroll', () => {
      if (gliding || performance.now() - own < 120) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        if (gliding) return;
        const y = window.scrollY;
        if (y >= places[LAST()] - 2) { now = LAST(); return; }
        if (Math.abs(y - places[now]) < 3) return;
        let near = 0;
        places.forEach((at, i) => { if (Math.abs(at - y) < Math.abs(places[near] - y)) near = i; });
        now = near;
        if (near < STEPS) {
          scene = near;
          rest();
          if (y <= places[STEPS - 1]) { put(places[near]); return; }
        }
        glide(places[near], 420);
      }, 150);
    }, { passive: true });

    const place = (id) => {
      if (id in firsts) return firsts[id];
      const el = more.find((one) => one.id === id);
      return el ? places.indexOf(Number(el.dataset.place)) : -1;
    };
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const to = place(a.hash.slice(1));
      if (to < 0) return;
      e.preventDefault();
      window.history.pushState(null, '', a.hash);
      go(to);
    });
    // The keyboard reaches a link or a button on another step: show that step
    front.addEventListener('focusin', (e) => {
      const at = slides.find(({ slide }) => slide.contains(e.target));
      if (at && (now < at.from || now > at.to)) go(at.from, { film: false });
    });

    windows.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if ('go' in button.dataset) { // the call is answered sooner
        go(CALL);
        return;
      }
      if (!button.dataset.answer) return;
      answer = button.dataset.answer;
      if (answer === 'yes') {
        go(CALL + 1);
      } else wake();
      // The pressed button is gone, so the keyboard continues from the captions
      const head = front.querySelector('.slide-fixed h2');
      head.tabIndex = -1;
      head.focus({ preventScroll: true });
    });

    // With low power mode an iPhone plays a video only after a touch: use the first one
    let unlocked = false;
    const unlock = () => {
      if (unlocked) return;
      if (broken || (run && !run.still) || !video.paused || !video.readyState) return;
      const promise = video.play();
      if (promise) promise.then(() => { unlocked = true; if (!run || run.still) video.pause(); }).catch(() => {});
    };
    ['touchend', 'click'].forEach((name) => window.addEventListener(name, unlock, { passive: true }));

    /* ---------- begin ---------- */
    measure();
    const hash = window.location.hash.slice(1);
    const begin = () => {
      const to = hash ? place(hash) : -1;
      let near = 0;
      places.forEach((at, i) => { if (Math.abs(at - window.scrollY) < Math.abs(places[near] - window.scrollY)) near = i; });
      now = to >= 0 ? to : near;
      if (to >= 0 || window.scrollY < places[LAST()]) put(places[now]);
      scene = Math.min(now, STEPS - 1);
      rest();
    };
    begin();
    if (first) go(first);
    let width = window.innerWidth;
    const again = () => {
      measure();
      if (window.scrollY < places[LAST()]) put(places[now]);
      wake();
    };
    window.addEventListener('resize', () => {
      // Phones change the height as the address bar moves; only a real change counts
      if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120) return;
      width = window.innerWidth;
      again();
    });
    if (document.fonts) document.fonts.ready.then(again);
    window.addEventListener('load', again, { once: true });
  }
})();

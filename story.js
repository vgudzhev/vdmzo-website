// Security page: one camera shot through a server room that follows the scroll.
// The frames are our own 3D renders. Without this file, with reduced motion or with
// data saving on, the page stays an ordinary page with still pictures. The visitor can
// still ask for the moving version there, with a button.
(() => {
  const story = document.querySelector('.story');
  if (!story) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saving = navigator.connection && navigator.connection.saveData;
  const flat = window.matchMedia('(max-height: 520px) and (orientation: landscape)'); // a phone on its side

  if (calm || saving) {
    if (!story.dataset.play) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-primary story-play';
    button.textContent = story.dataset.play;
    button.addEventListener('click', () => {
      button.remove();
      document.documentElement.classList.add('is-moving');
      start();
      // The first screen looks the same in both versions, so go on to where the picture moves
      const next = story.querySelectorAll(':scope > section')[1];
      window.scrollTo({ top: next.getBoundingClientRect().top + window.scrollY + window.innerHeight * 0.4, behavior: 'smooth' });
    });
    story.querySelector('.hero-text').append(button);
  } else if (flat.matches) {
    // Too low for the picture and the text: start when the phone is turned upright
    flat.addEventListener('change', start, { once: true });
  } else start();

  function start() {
    const EASE_MS = 110; // how softly the picture follows the scroll
    const AHEAD = 10; // how many frames before and after the current one are kept ready to draw
    // Phones get frames cut to this part of the picture's width; what stands on the picture needs it to find its place
    const CUT = { from: 0.2402, width: 0.6396 };
    const clamp = (x) => Math.max(0, Math.min(1, x));

    // "0 about/1-24 25-84" is frame 0, then 24 frames from the folder about, then 25 to 84
    const files = (story.dataset.shots || '0-116').split(' ').flatMap((part) => {
      const [, folder = '', from, to = from] = part.match(/^(?:(\w+)\/)?(\d+)(?:-(\d+))?$/);
      return Array.from({ length: to - from + 1 }, (_, n) => [folder && `${folder}/`, String(Number(from) + n).padStart(3, '0')]);
    });
    const LAST = files.length - 1;
    const chapters = [...story.querySelectorAll(':scope > section')].map((el) => ({
      el,
      box: el.querySelector(':scope > .container'),
      stops: el.dataset.frames.split(' ').map((stop) => stop.split('@').map(Number)), // frame, or frame@place
    }));
    const poster = story.querySelector('.scene img'); // frame 0 in high resolution
    const beats = [...story.querySelectorAll('.beats li, .steps-line .step')];
    const ending = chapters[chapters.length - 1];

    const stage = document.createElement('div');
    stage.className = 'story-stage';
    stage.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    const caption = document.createElement('span');
    caption.textContent = story.querySelector('figcaption').textContent;
    stage.append(canvas, caption);
    const track = document.createElement('div');
    track.className = 'story-track';
    track.append(stage);
    story.prepend(track);
    const hint = document.createElement('span');
    hint.className = 'story-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = story.dataset.hint;
    chapters[0].el.append(hint);
    story.classList.add('is-live');
    const pen = canvas.getContext('2d');

    let current = 0; // the frame on the screen
    let height;
    let points;
    const scrolled = () => -story.getBoundingClientRect().top;

    // Phones get a narrower crop and every second frame
    let small;
    let step;
    let blobs; // the files, once they are here
    let ready; // decoded pictures around the current frame
    const chooseSet = () => {
      const now = canvas.clientWidth / canvas.clientHeight < 0.8;
      if (now === small) return;
      small = now;
      step = small ? 2 : 1;
      if (ready) ready.forEach((picture) => picture.close && picture.close());
      blobs = new Map();
      ready = new Map();
      load();
    };
    const name = (n) => `${story.dataset.path}${files[n][0]}${small ? 's' : 'l'}/${files[n][1]}.webp`;

    // Load rough first, then fill in: the scroll works after the first few frames
    function load() {
      const mine = blobs;
      const order = [];
      for (const gap of [16, 8, 4, 2, 1]) {
        for (let n = 0; n <= LAST; n += gap) {
          const at = Math.min(LAST, n - (n % step));
          if (!order.includes(at)) order.push(at);
        }
        if (!order.includes(LAST)) order.push(LAST);
      }
      const next = async () => {
        const n = order.shift();
        if (n === undefined || mine !== blobs) return;
        try {
          const answer = await fetch(name(n));
          if (answer.ok) mine.set(n, await answer.blob());
        } catch { /* without this frame the one next to it is shown */ }
        if (mine === blobs && Math.abs(n - current) < 16) wake();
        next();
      };
      for (let i = 0; i < 6; i += 1) next();
    }
    // Only decoded pictures are drawn. Until the right one is ready the last one stays, so the picture never goes dark
    const nearest = (from, n) => {
      let best;
      from.forEach((_, k) => {
        if (best === undefined || Math.abs(k - n) < Math.abs(best - n)) best = k;
      });
      return best;
    };
    const open = async (blob) => {
      if (window.createImageBitmap) return createImageBitmap(blob);
      const img = new Image(); // Safari before version 15
      img.src = URL.createObjectURL(blob);
      await img.decode();
      URL.revokeObjectURL(img.src);
      return img;
    };
    const prepare = () => {
      const mine = ready;
      const reach = AHEAD * step;
      mine.forEach((picture, n) => {
        if (Math.abs(n - current) <= reach + 4 * step) return;
        if (picture.close) picture.close();
        mine.delete(n);
      });
      const decode = async (n) => {
        if (n === undefined || mine.has(n)) return;
        mine.set(n, {}); // on its way
        try {
          const picture = await open(blobs.get(n));
          if (mine === ready && mine.has(n)) mine.set(n, picture);
          else if (picture.close) picture.close();
          if (Math.abs(n - current) <= 2 * step) wake();
        } catch { mine.delete(n); }
      };
      const at = Math.round(current / step) * step;
      decode(nearest(blobs, at));
      for (let d = 0; d <= reach; d += step) {
        if (blobs.has(at + d)) decode(at + d);
        if (blobs.has(at - d)) decode(at - d);
      }
    };

    const paint = (img, alpha) => {
      const w = canvas.width;
      const h = canvas.height;
      const wide = img.naturalWidth || img.width;
      const high = img.naturalHeight || img.height;
      const scale = Math.max(w / wide, h / high);
      // The poster is the full picture; the small frames are cropped around 48% of it
      const centre = img === poster && small ? 0.48 : 0.5;
      pen.globalAlpha = alpha;
      pen.drawImage(img, w / 2 - centre * wide * scale, (h - high * scale) / 2, wide * scale, high * scale);
    };
    const picture = (n) => {
      if (n === 0 && poster && poster.complete && poster.naturalWidth) return poster;
      const img = ready.get(n);
      return img && img.width ? img : undefined;
    };
    let drawn = false;
    let shown; // the frame that was painted last
    const draw = () => {
      const low = Math.min(LAST, Math.floor(current / step) * step);
      const high = Math.min(LAST, low + step);
      const a = picture(low);
      const b = picture(high);
      if (a && (b || current === low)) {
        paint(a, 1);
        if (b && high > low && current > low) paint(b, (current - low) / (high - low));
        shown = current;
      } else {
        let n;
        ready.forEach((img, k) => {
          if (img.width && (n === undefined || Math.abs(k - current) < Math.abs(n - current))) n = k;
        });
        if (n === undefined && !drawn && picture(0)) n = 0;
        if (n === undefined || (drawn && Math.abs(shown - current) <= Math.abs(n - current))) return;
        paint(picture(n) || ready.get(n), 1);
        shown = n;
      }
      // On wide screens the picture opens up towards the text once the hero is gone
      canvas.style.setProperty('--fade', `${58 - 16 * Math.min(1, current / 30)}%`);
      if (!drawn) {
        drawn = true;
        story.classList.add('is-drawn');
      }
    };

    // Which frame belongs to which scroll position
    const measure = () => {
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * ratio);
      const h = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { // changing the size empties the canvas
        canvas.width = w;
        canvas.height = h;
        shown = Infinity;
      }
      chooseSet();
      points = [];
      chapters.forEach((c, i) => {
        // Text taller than the screen stops with its end in view, not its start
        c.box.style.top = i ? `${Math.min(0, height - c.box.offsetHeight)}px` : '';
        c.start = c.el.offsetTop; // from the top of the story, so that changes above it do not matter
        c.end = c.start + c.el.offsetHeight - height;
        const from = i && c !== ending ? c.start - height * 0.45 : c.start;
        c.stops.forEach(([frame, place], n) => points.push([from + (c.end - from) * (place ?? n / Math.max(1, c.stops.length - 1)), frame]));
      });
    };
    const frameAt = (y) => {
      const i = points.findIndex(([at]) => at >= y);
      if (i === 0) return points[0][1];
      if (i < 0) return points[points.length - 1][1];
      const [y0, f0] = points[i - 1];
      const [y1, f1] = points[i];
      return f0 + ((f1 - f0) * (y - y0)) / (y1 - y0);
    };

    // Where the last part stands, from 0 to 1. It follows the scroll; the film below may keep it back
    let head = 0;
    const partAt = (y) => (y - ending.start) / (ending.end - ending.start);
    const film = story.querySelector('.film') && windows(story.querySelector('.film'));

    const texts = (y) => {
      chapters.forEach((c, i) => {
        const enter = i ? clamp((y - c.start + height * 0.55) / (height * 0.4)) : 1;
        const leave = i < chapters.length - 1 ? 1 - clamp((y - c.end - height * 0.08) / (height * 0.42)) : 1;
        c.box.style.opacity = Math.min(enter, leave).toFixed(3);
      });
      hint.style.opacity = 1 - clamp(y / (height * 0.2));
      const now = beats.reduce((last, el, i) => (clamp(head) >= Number(el.dataset.from || i / beats.length) ? i : last), 0);
      beats.forEach((el, i) => {
        el.classList.toggle('is-now', i === now);
        el.classList.toggle('is-done', i < now);
      });
      if (film) film.show();
    };

    // The windows over the last part of the shot: a terminal, a call and the question for approval.
    // Everything in them is in the HTML and invented. Nothing is run or sent
    function windows(box) {
      const over = track.cloneNode();
      const layer = stage.cloneNode();
      layer.removeAttribute('aria-hidden');
      over.classList.add('is-over');
      layer.append(box);
      over.append(layer);
      story.append(over);
      box.hidden = false;

      const phone = box.querySelector('.film-phone');
      const terminal = box.querySelector('.film-term');
      const tag = box.querySelector('.film-tag');
      const link = box.querySelector('.film-link');
      const pulse = box.querySelector('.film-pulse');
      const count = box.querySelector('[data-count]');
      const [all, from, to] = count.dataset.count.split(' ').map(Number);
      const timed = [...box.querySelectorAll('[data-in], [data-out]')].map((el) => [el, Number(el.dataset.in || -1), Number(el.dataset.out || 9)]);
      const RING = 0.3125; // the phone rings
      const ASK = 0.425; // the call is answered
      const HOLD = 0.6; // the film waits here for the visitor
      const YES = 0.625; // the fix is approved
      const REST_MS = 1200; // a scroll that began before the wait was this old does not end it
      let answer = ''; // what the visitor pressed
      let picked; // the visitor has answered the call

      // A quick swipe must not jump over the call, so the film never runs faster than this (parts per second)
      const pace = () => {
        if (head < RING) return 0.4;
        if (head < ASK) return picked ? 0.2 : 0.07;
        if (head < HOLD) return 0.055;
        return head < 0.66 ? 0.05 : 0.075;
      };
      // Each new touch, key or turn of the wheel; what a swipe still rolls afterwards is not a new one
      let seen = 0; // where the scroll was in the last frame
      let push = { at: 0, part: 0 };
      let wheel = 0;
      const pushed = (e) => {
        if (e.type === 'wheel') {
          const pause = e.timeStamp - wheel;
          wheel = e.timeStamp;
          if (pause < 220) return;
        }
        push = { at: performance.now(), part: seen }; // the wheel has already moved the page by now
      };
      ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((kind) => window.addEventListener(kind, pushed, { passive: true }));
      let waiting = 0; // since when
      let free; // the visitor has decided, or scrolled on
      const follow = (part, dt) => {
        if (part <= head || part > 1.02 || (head <= 0 && part > 0.9)) head = part; // back, or past it all
        else head = Math.min(head <= HOLD && !free ? Math.min(part, HOLD) : part, Math.max(head, 0) + (pace() * dt) / 1000);
        if (head < ASK) {
          free = false;
          if (head < RING) picked = false;
        }
        if (head !== HOLD || free) waiting = 0;
        else if (!waiting) waiting = performance.now();
        else {
          const now = performance.now();
          const again = push.at > waiting + REST_MS && part > push.part + 0.004;
          free = part > HOLD && (again || now > waiting + 6000);
        }
        seen = part;
        return waiting && !free ? false : head !== part; // is there more to play without a scroll
      };

      // "1 .635 .485 6 .71 .479": in frame 1 of this shot the thing is at 63.5% of the width and 48.5% of the height
      const places = (text) => (text.match(/\S+ \S+ \S+/g) || []).map((one) => one.split(' ').map(Number));
      const lamp = places(box.dataset.lamp);
      const server = places(box.dataset.server);
      const find = (list) => {
        const n = Math.max(list[0][0], Math.min(list[list.length - 1][0], current - box.dataset.first));
        const i = Math.max(1, list.findIndex(([at]) => at >= n));
        const [a, b] = [list[i - 1], list[i]];
        const k = clamp((n - a[0]) / (b[0] - a[0]));
        const x = a[1] + (b[1] - a[1]) * k;
        const y = a[2] + (b[2] - a[2]) * k;
        // The same sums as in paint, with the frames 5 to 4
        const wide = Math.max(canvas.clientWidth, (canvas.clientHeight * 5 * (small ? CUT.width : 1)) / 4);
        const high = (wide / (small ? CUT.width : 1)) * 0.8;
        return [
          canvas.offsetLeft + canvas.clientWidth / 2 + ((small ? (x - CUT.from) / CUT.width : x) - 0.5) * wide,
          canvas.offsetTop + canvas.clientHeight / 2 + (y - 0.5) * high,
        ];
      };
      // A line to the window that is speaking: from the machine to the terminal, from the marked server to the phone
      const connect = () => {
        const calling = phone.classList.contains('is-in');
        const [x, y] = find(calling ? server : lamp);
        const to = calling ? phone : terminal;
        const { offsetLeft: left, offsetTop: top, offsetWidth: wide, offsetHeight: high } = to;
        const edge = calling && canvas.offsetLeft > 0 ? top - high / 2 : top; // beside the text the phone is centred with a transform
        let path = '';
        const at = Math.max(left + 24, Math.min(left + wide - 24, x));
        const turn = at === x ? '' : `H${at}`;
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

      // The page moves on by itself, for example after Approve, until the visitor touches it
      let moving = 0;
      const stop = () => { moving += 1; };
      ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((kind) => window.addEventListener(kind, stop, { passive: true }));
      const play = (part, ms) => {
        moving += 1;
        const mine = moving;
        const start = window.scrollY;
        const end = start + ending.start + part * (ending.end - ending.start) - scrolled();
        let began = 0;
        const move = (time) => {
          if (mine !== moving) return;
          began = began || time;
          const k = clamp((time - began) / ms);
          window.scrollTo({ top: start + (end - start) * k * (1 + (1 - k) * 0.4), behavior: 'instant' });
          if (k < 1) window.requestAnimationFrame(move);
        };
        window.requestAnimationFrame(move);
      };
      box.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;
        if ('go' in button.dataset) {
          picked = true;
          if (partAt(scrolled()) < HOLD) play(HOLD + 0.001, 6000);
          wake();
        }
        if (!button.dataset.answer) return;
        answer = button.dataset.answer;
        if (answer === 'yes') {
          free = true;
          waiting = 0;
          if (partAt(scrolled()) < 0.965) play(0.965, 11000);
        }
        wake();
        // The pressed button is gone, so the keyboard continues from the captions
        const head = ending.el.querySelector('h2');
        head.tabIndex = -1;
        head.focus({ preventScroll: true });
      });

      // How long the call has lasted
      const clock = box.querySelector('.film-time');
      let since;
      window.setInterval(() => {
        if (since === undefined) return;
        const seconds = Math.floor((performance.now() - since) / 1000);
        clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      }, 250);

      const show = () => {
        const part = head;
        if (part < ASK || part >= YES) answer = '';
        timed.forEach(([el, start, end]) => el.classList.toggle('is-in', (part >= start || (answer === 'yes' && 'yes' in el.dataset)) && part < end));
        let screen = 'ring';
        if (part >= ASK) screen = answer || (part < YES ? 'ask' : 'yes');
        if (phone.dataset.screen !== screen) phone.dataset.screen = screen;
        const talking = screen === 'ask' && phone.classList.contains('is-in');
        if (!talking) since = undefined;
        else if (since === undefined) {
          since = performance.now();
          clock.textContent = '0:00';
        }
        phone.classList.toggle('is-said', part >= 0.538); // the engineer has finished and waits
        phone.classList.toggle('is-pressed', part > YES - 0.012);
        const done = String(Math.round(all * clamp((part - from) / (to - from))));
        if (count.textContent !== done) count.textContent = done;
        if (link.classList.contains('is-in')) connect();
        if (pulse.classList.contains('is-in')) {
          const [x, y] = find(server);
          pulse.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        }
        if (tag.classList.contains('is-in')) {
          const [x, y] = find(server);
          const room = box.clientWidth - tag.offsetLeft - tag.offsetWidth - 12; // it stays on the screen
          tag.style.transform = `translate(${Math.min(x, room).toFixed(1)}px, ${y.toFixed(1)}px)`;
        }
      };
      return { follow, show };
    }

    let last = 0;
    let running = false;
    const tick = (time) => {
      const y = scrolled();
      // The time of a frame can be older than the scroll that asked for it: never step backwards
      const gone = last ? Math.max(0, time - last) : 16;
      const dt = Math.min(60, gone);
      last = time;
      const part = partAt(y);
      let more = false;
      if (film) more = film.follow(part, Math.min(250, gone));
      else head = part;
      // Rest on whole frames: they are sharp, a mix of two is not
      const place = head !== part && part >= 0 ? ending.start + head * (ending.end - ending.start) : y;
      const target = Math.min(LAST, Math.round(frameAt(place) / step) * step);
      current += (target - current) * (1 - Math.exp(-dt / EASE_MS));
      if (Math.abs(target - current) < 0.02) current = target;
      prepare();
      draw();
      texts(y);
      if (current === target && !more) running = false;
      else window.requestAnimationFrame(tick);
    };
    function wake() {
      if (running) return;
      running = true;
      last = 0;
      window.requestAnimationFrame(tick);
    }

    measure();
    head = partAt(scrolled());
    current = Math.min(LAST, Math.round(frameAt(scrolled()) / step) * step);
    wake();
    if (poster && !poster.complete) poster.addEventListener('load', wake);
    window.addEventListener('scroll', wake, { passive: true });
    let width = window.innerWidth;
    window.addEventListener('resize', () => {
      // Phones change the height all the time as the address bar moves; only a real change counts
      if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120) return;
      width = window.innerWidth;
      measure();
      wake();
    });
    if (document.fonts) document.fonts.ready.then(() => { measure(); wake(); });

    // The page has just become longer: go back to the place in the address
    const target = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
  }
})();

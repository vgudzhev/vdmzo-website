// Bulgarian security page: one camera shot through a server room that follows the scroll.
// The frames are our own 3D renders. Without this file, with reduced motion or with
// data saving on, the page stays an ordinary page with still pictures.
(() => {
  const story = document.querySelector('.story');
  if (!story) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saving = navigator.connection && navigator.connection.saveData;
  const flat = window.matchMedia('(max-height: 520px) and (orientation: landscape)'); // a phone on its side

  if (calm || saving) return;
  if (flat.matches) {
    // Too low for the picture and the text: start when the phone is turned upright
    flat.addEventListener('change', start, { once: true });
  } else start();

  function start() {
    const EASE_MS = 110; // how softly the picture follows the scroll
    const AHEAD = 10; // how many frames before and after the current one are kept ready to draw
    const clamp = (x) => Math.max(0, Math.min(1, x));

    const LAST = 116;
    const chapters = [...story.querySelectorAll(':scope > section')].map((el) => ({
      el,
      box: el.querySelector(':scope > .container'),
      stops: el.dataset.frames.split(' ').map(Number),
    }));
    const poster = story.querySelector('.scene img'); // frame 0 in high resolution
    const beats = [...story.querySelectorAll('.steps-line .step')];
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
    const name = (n) => `${story.dataset.path}${small ? 's' : 'l'}/${String(n).padStart(3, '0')}.webp`;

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
        c.stops.forEach((frame, n) => points.push([from + ((c.end - from) * n) / Math.max(1, c.stops.length - 1), frame]));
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


    const texts = (y) => {
      chapters.forEach((c, i) => {
        const enter = i ? clamp((y - c.start + height * 0.55) / (height * 0.4)) : 1;
        const leave = i < chapters.length - 1 ? 1 - clamp((y - c.end - height * 0.08) / (height * 0.42)) : 1;
        c.box.style.opacity = Math.min(enter, leave).toFixed(3);
      });
      hint.style.opacity = 1 - clamp(y / (height * 0.2));
      const part = clamp((y - ending.start) / (ending.end - ending.start));
      const now = Math.min(beats.length - 1, Math.floor(part * beats.length));
      beats.forEach((el, i) => {
        el.classList.toggle('is-now', i === now);
        el.classList.toggle('is-done', i < now);
      });
    };

    let last = 0;
    let running = false;
    const tick = (time) => {
      const y = scrolled();
      // The time of a frame can be older than the scroll that asked for it: never step backwards
      const dt = last ? Math.max(0, Math.min(60, time - last)) : 16;
      last = time;
      // Rest on whole frames: they are sharp, a mix of two is not
      const target = Math.min(LAST, Math.round(frameAt(y) / step) * step);
      current += (target - current) * (1 - Math.exp(-dt / EASE_MS));
      if (Math.abs(target - current) < 0.02) current = target;
      prepare();
      draw();
      texts(y);
      if (current === target) running = false;
      else window.requestAnimationFrame(tick);
    };
    function wake() {
      if (running) return;
      running = true;
      last = 0;
      window.requestAnimationFrame(tick);
    }

    measure();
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

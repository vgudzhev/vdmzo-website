// Security page: camera shots through a server room that follow the scroll.
// The frames are our own 3D renders. Without this file, with reduced motion or with
// data saving on, the page stays an ordinary page with still pictures.
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || window.matchMedia('(max-height: 520px)').matches
    || (navigator.connection && navigator.connection.saveData);
  if (still) return;

  const EASE_MS = 110; // how softly the picture follows the scroll
  // Phones get frames cut to this part of the picture's width; the labels need it to find their place
  const CUT = { from: 0.2402, width: 0.6396 };

  const tell = (story) => {
    // "0 about/1-24 1-116" is frame 0, then 24 frames from the folder about, then the rest
    const files = (story.dataset.shots || '0-116').split(' ').flatMap((part) => {
      const [, folder = '', from, to = from] = part.match(/^(?:(\w+)\/)?(\d+)(?:-(\d+))?$/);
      return Array.from({ length: to - from + 1 }, (_, n) => [folder && `${folder}/`, String(Number(from) + n).padStart(3, '0')]);
    });
    const LAST = files.length - 1;
    const chapters = [...story.querySelectorAll(':scope > section')].map((el) => ({
      el,
      box: el.querySelector(':scope > .container'),
      stops: el.dataset.frames.split(' ').map(Number),
      late: [...el.querySelectorAll('[data-at]')],
    }));
    const hero = chapters[0].el.classList.contains('hero');
    const poster = story.querySelector('.scene img'); // frame 0 of the first story, in high resolution
    const beats = [...story.querySelectorAll('.beats li, .steps-line .step')];
    const ending = chapters[chapters.length - 1];

    const stage = document.createElement('div');
    stage.className = 'story-stage';
    stage.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    const caption = document.createElement('span');
    caption.textContent = story.querySelector('figcaption').textContent;
    // Labels that stand on the picture itself
    const marks = [...story.querySelectorAll('.story-mark')].map((mark) => {
      const copy = mark.cloneNode(true);
      copy.hidden = false;
      return copy;
    });
    stage.append(canvas, caption);
    const track = document.createElement('div');
    track.className = 'story-track';
    track.append(stage);
    story.prepend(track);
    if (marks.length) {
      // On phones the texts darken the lower part of the picture, so the labels go above them
      const over = track.cloneNode();
      const layer = stage.cloneNode();
      over.classList.add('is-over');
      layer.append(...marks);
      over.append(layer);
      story.append(over);
    }
    const hint = document.createElement('span');
    if (hero) {
      hint.className = 'story-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = story.dataset.hint;
      chapters[0].el.append(hint);
    }
    story.classList.add('is-live');
    const pen = canvas.getContext('2d');

    // Phones get a narrower crop and every second frame
    let small;
    let step;
    let frames;
    let height;
    let points;
    let near = hero; // a later story loads its frames when the visitor comes close
    const chooseSet = () => {
      const now = canvas.clientWidth / canvas.clientHeight < 0.8;
      if (now === small) return;
      small = now;
      step = small ? 2 : 1;
      frames = new Map();
      if (near) load();
    };
    const name = (n) => `${story.dataset.path}${files[n][0]}${small ? 's' : 'l'}/${files[n][1]}.webp`;

    // Load rough first, then fill in: the scroll works after the first few frames
    function load() {
      const mine = frames;
      const order = [];
      for (const gap of [16, 8, 4, 2, 1]) {
        for (let n = 0; n <= LAST; n += gap) {
          const at = Math.min(LAST, n - (n % step));
          if (!order.includes(at)) order.push(at);
        }
        if (!order.includes(LAST)) order.push(LAST);
      }
      const next = () => {
        const n = order.shift();
        if (n === undefined || mine !== frames) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (mine !== frames) return;
          mine.set(n, img);
          if (Math.abs(n - current) < 16) wake();
          next();
        };
        img.onerror = next;
        img.src = name(n);
      };
      for (let i = 0; i < 6; i += 1) next();
    }
    const nearest = (n) => {
      let best;
      frames.forEach((img, k) => {
        if (best === undefined || Math.abs(k - n) < Math.abs(best - n)) best = k;
      });
      return best;
    };

    const paint = (img, alpha) => {
      const w = canvas.width;
      const h = canvas.height;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      // The poster is the full picture; the small frames are cropped around 48% of it
      const centre = img === poster && small ? 0.48 : 0.5;
      pen.globalAlpha = alpha;
      pen.drawImage(img, w / 2 - centre * img.naturalWidth * scale, (h - img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
    };
    const picture = (n) => (n === 0 && poster && poster.complete && poster.naturalWidth ? poster : frames.get(n));
    let drawn = false;
    const draw = () => {
      const low = Math.min(LAST, Math.floor(current / step) * step);
      const high = Math.min(LAST, low + step);
      const a = picture(low);
      const b = picture(high);
      if (a && (b || current === low)) {
        paint(a, 1);
        if (b && high > low && current > low) paint(b, (current - low) / (high - low));
      } else {
        const n = nearest(current);
        const img = n === undefined ? picture(0) : frames.get(n);
        if (!img) return;
        paint(img, 1);
      }
      // On wide screens the picture opens up towards the text once the hero is gone
      canvas.style.setProperty('--fade', `${hero ? 58 - 16 * Math.min(1, current / 30) : 42}%`);
      marks.forEach((mark) => mark.classList.toggle('is-in', current >= Number(mark.dataset.from)));
      if (!drawn) {
        drawn = true;
        story.classList.add('is-drawn');
      }
    };

    // Which frame belongs to which scroll position
    const measure = () => {
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      chooseSet();
      // The labels follow the picture: the same sums as in paint, with the frames 5 to 4
      const wide = Math.max(canvas.clientWidth, (canvas.clientHeight * 5 * (small ? CUT.width : 1)) / 4);
      const high = (wide / (small ? CUT.width : 1)) * 0.8;
      marks.forEach((mark) => {
        const x = small ? (mark.dataset.x - CUT.from) / CUT.width : Number(mark.dataset.x);
        mark.style.left = `${canvas.offsetLeft + canvas.clientWidth / 2 + (x - 0.5) * wide}px`;
        mark.style.top = `${canvas.offsetTop + canvas.clientHeight / 2 + (mark.dataset.y - 0.5) * high}px`;
      });
      points = [];
      chapters.forEach((c, i) => {
        // Text taller than the screen stops with its end in view, not its start
        c.box.style.top = i || !hero ? `${Math.min(0, height - c.box.offsetHeight)}px` : '';
        c.start = c.el.offsetTop; // from the top of the story, so that changes above it do not matter
        c.end = c.start + c.el.offsetHeight - height;
        const from = !hero || (i && c !== ending) ? c.start - height * 0.45 : c.start;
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

    const clamp = (x) => Math.max(0, Math.min(1, x));
    const texts = (y) => {
      chapters.forEach((c, i) => {
        const enter = i || !hero ? clamp((y - c.start + height * 0.55) / (height * 0.4)) : 1;
        const leave = i < chapters.length - 1 ? 1 - clamp((y - c.end - height * 0.08) / (height * 0.42)) : 1;
        c.box.style.opacity = Math.min(enter, leave).toFixed(3);
        c.late.forEach((el) => el.classList.toggle('is-in', (y - c.start) / (c.end - c.start) >= Number(el.dataset.at)));
      });
      if (!beats.length) return;
      hint.style.opacity = 1 - clamp(y / (height * 0.2));
      const part = clamp((y - ending.start) / (ending.end - ending.start));
      const now = Math.min(beats.length - 1, Math.floor(part * beats.length));
      beats.forEach((el, i) => {
        el.classList.toggle('is-now', i === now);
        el.classList.toggle('is-done', i < now);
      });
    };

    let current = 0;
    let last = 0;
    let running = false;
    const scrolled = () => -story.getBoundingClientRect().top;
    const tick = (time) => {
      const y = scrolled();
      // Rest on whole frames: they are sharp, a mix of two is not
      const goal = Math.round(frameAt(y) / step) * step;
      const target = Math.min(LAST, goal);
      const dt = Math.min(60, time - last);
      last = time;
      current += (target - current) * (1 - Math.exp(-dt / EASE_MS));
      if (Math.abs(target - current) < 0.02) current = target;
      texts(y);
      draw();
      if (current === target) running = false;
      else window.requestAnimationFrame(tick);
    };
    function wake() {
      if (running) return;
      running = true;
      last = performance.now();
      window.requestAnimationFrame(tick);
    }

    measure();
    current = Math.min(LAST, Math.round(frameAt(scrolled()) / step) * step);
    wake();
    if (poster && !poster.complete) poster.addEventListener('load', wake);
    if (!near) {
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        near = true;
        watch.disconnect();
        load();
      }, { rootMargin: '250% 0px' });
      watch.observe(story);
    }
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
  };
  document.querySelectorAll('.story').forEach(tell);

  // The page has just become longer: go back to the place in the address
  const target = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
  if (target) target.scrollIntoView({ behavior: 'instant' });
})();

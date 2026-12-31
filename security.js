// Security page: the nine stages, the architecture, the investigation simulation and the workspace.
// All texts are in the HTML. Nothing here runs a command, calls a server or stores anything.
(() => {
  const MESSAGES = {
    en: {
      run: 'Run demonstration',
      pause: 'Pause',
      resume: 'Continue',
      next: 'Next step',
      again: 'Replay',
      intro: 'Ten steps, under a minute. Let it run, or go step by step.',
      step: (n, all) => `Step ${n} of ${all}`,
      approved: 'approved by you, for this plan only',
      rejected: 'rejected by you, nothing was changed',
      stopped: 'You said no, so the engineer changed nothing. The finding stays open and your decision is on record. Replay to see what happens when you approve.',
    },
    bg: {
      run: 'Пусни демонстрацията',
      pause: 'Пауза',
      resume: 'Продължи',
      next: 'Следваща стъпка',
      again: 'Отначало',
      intro: 'Десет стъпки, под минута. Пусни ги или мини през тях една по една.',
      step: (n, all) => `Стъпка ${n} от ${all}`,
      approved: 'одобрено от теб, само за този план',
      rejected: 'отхвърлено от теб, нищо не е променено',
      stopped: 'Ти отказа и инженерът не промени нищо. Находката остава отворена, а решението ти е записано. Пусни отначало, за да видиш какво става, когато одобриш.',
    },
  };
  const t = MESSAGES[document.documentElement.lang] || MESSAGES.en;
  const wide = window.matchMedia('(min-width: 901px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // A list where one part is open at a time. On narrow screens the open part can be closed too
  const openOne = (list, first) => {
    if (!list) return;
    const items = [...list.children];
    const buttons = items.map((item) => item.querySelector('button'));
    const panels = buttons.map((button) => document.getElementById(button.getAttribute('aria-controls')));
    const show = (at) => items.forEach((item, i) => {
      buttons[i].setAttribute('aria-expanded', String(i === at));
      panels[i].hidden = i !== at;
      item.classList.toggle('is-open', i === at);
      item.classList.toggle('is-past', i < at);
    });
    const go = (at) => {
      show(at);
      // Closing the part above moves the page, so keep the pressed button in view
      if (!wide.matches) buttons[at].scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-expanded') === 'true' && !wide.matches) show(-1);
        else go(i);
      });
      button.addEventListener('keydown', (e) => {
        const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
        if (to === undefined || !buttons[to]) return;
        e.preventDefault();
        buttons[to].focus();
        if (wide.matches) show(to);
      });
      const next = panels[i].querySelector('.pipe-next');
      if (!next) return;
      next.hidden = false;
      next.addEventListener('click', () => {
        go(i + 1);
        buttons[i + 1].focus({ preventScroll: wide.matches });
      });
    });
    // A closed list on a narrow screen would leave the wide layout empty
    wide.addEventListener('change', () => {
      if (wide.matches && !items.some((item) => item.classList.contains('is-open'))) show(0);
    });
    list.classList.add('is-ready');
    show(first);
  };
  openOne(document.getElementById('pipe'), 0);
  openOne(document.getElementById('desk'), 0);

  // The architecture: the diagram is built up part by part as the text beside it goes by
  const build = document.getElementById('build');
  if (build) {
    const parts = [...build.querySelectorAll('.map-text > .layer')];
    const bays = [...document.getElementById('bays').children];
    const names = build.querySelectorAll('[data-model]');
    const use = (bay) => {
      if (bay.getAttribute('aria-pressed') === 'true') return;
      bays.forEach((other) => other.setAttribute('aria-pressed', String(other === bay)));
      names.forEach((name) => { name.textContent = bay.dataset.name; });
      build.classList.remove('is-swapped');
      void build.offsetWidth; // start the short pulse again
      build.classList.add('is-swapped');
    };
    bays.forEach((bay) => bay.addEventListener('click', () => use(bay)));
    document.getElementById('bays-hint').hidden = false;

    // Beside each other only where both fit; otherwise the parts stand one under another
    const pinned = window.matchMedia('(min-width: 1025px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
    let waiting = false;
    const place = () => {
      waiting = false;
      const { innerHeight } = window;
      // 0 when the text enters from below, 1 when it stands in the middle
      parts.forEach((part, i) => {
        const { top, height } = part.getBoundingClientRect();
        const middle = top + height / 2;
        const come = Math.max(0, Math.min(1, (innerHeight * 1.15 - middle) / (innerHeight * 0.6)));
        build.style.setProperty(`--part-${i + 1}`, come.toFixed(3));
        part.classList.toggle('is-here', Math.abs(middle - innerHeight / 2) < height / 2 + 40);
      });
    };
    const ask = () => {
      if (!pinned.matches || waiting) return;
      waiting = true;
      window.requestAnimationFrame(place);
    };
    const start = () => {
      build.classList.toggle('is-live', pinned.matches);
      ask();
    };
    pinned.addEventListener('change', start);
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    start();
  }

  // The simulation
  const term = document.getElementById('term');
  if (!term) return;
  const log = term.querySelector('.term-log');
  const steps = [...log.children];
  const ask = term.querySelector('.term-ask');
  const ASK = steps.indexOf(ask.closest('li'));
  const LAST = steps.length - 1;
  const say = term.querySelector('.term-say');
  const key = (name) => term.querySelector(`[data-key="${name}"]`);
  const run = key('run');
  const next = key('next');
  const again = key('again');
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

  // A plain list of the steps beside the terminal; the text below it says the same to screen readers
  const side = document.createElement('ol');
  side.className = 'term-steps';
  side.setAttribute('aria-hidden', 'true');
  steps.forEach((step) => {
    const item = document.createElement('li');
    item.textContent = step.querySelector('h3').textContent;
    side.append(item);
  });
  log.before(side);

  let at; // last step on the screen, -1 before the start
  let auto; // running by itself
  let turn = 0; // raised to stop whatever is being shown
  let decided;

  const setSay = (title, text) => {
    const strong = document.createElement('b');
    strong.textContent = title;
    say.replaceChildren(...(title ? [strong, ' '] : []), text);
  };
  const setKeys = (mode) => {
    const before = document.activeElement;
    run.textContent = { idle: t.run, run: t.pause, pause: t.resume }[mode] || t.run;
    run.hidden = mode === 'ask' || mode === 'end';
    next.hidden = run.hidden;
    again.hidden = mode === 'idle';
    again.classList.toggle('btn-primary', mode === 'end');
    again.classList.toggle('btn-ghost', mode !== 'end');
    ask.hidden = mode !== 'ask';
    // The pressed button may have gone: hand the focus to what comes next
    if (!before || !term.contains(before) || before.offsetParent) return;
    const to = { ask: ask.querySelector('button'), end: again }[mode] || (run.hidden ? again : next);
    to.focus({ preventScroll: true });
  };
  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  const addLine = (kind, text) => {
    const line = document.createElement('span');
    line.className = `${kind} is-added`;
    line.textContent = text;
    steps[ASK].querySelector('.lines').append(line);
    toEnd();
  };

  const show = async (i) => {
    turn += 1;
    const mine = turn;
    // Anything still being written is finished at once
    if (at >= 0) finish(steps[at]);
    // The one rule of this demonstration: nothing after the approval without an answer
    if (i > ASK && !decided) {
      settle();
      return false;
    }
    at = i;
    const step = steps[i];
    const lines = [...step.querySelectorAll('.lines > span')];
    step.classList.add('is-shown');
    [...side.children].forEach((item, n) => {
      item.classList.toggle('is-now', n === i);
      item.classList.toggle('is-past', n < i);
    });
    setSay(`${t.step(i + 1, steps.length)}.`, step.querySelector('.term-note').textContent);
    if (!still.matches) {
      lines.forEach((line) => line.classList.add('is-off'));
      for (const line of lines) {
        line.classList.remove('is-off');
        if (line.className === 'cmd') {
          const text = line.dataset.text || line.textContent;
          line.dataset.text = text;
          for (let n = 1; n <= text.length; n += 1) {
            line.textContent = text.slice(0, n);
            toEnd();
            await wait(18);
            if (mine !== turn) return false;
          }
        }
        toEnd();
        await wait(line.className === 'cmd' ? 260 : 190);
        if (mine !== turn) return false;
      }
    }
    toEnd();
    return true;
  };
  function finish(step) {
    step.querySelectorAll('.lines > span').forEach((line) => {
      line.classList.remove('is-off');
      if (line.dataset.text) line.textContent = line.dataset.text;
    });
  }
  // Where the demonstration stands once a step is on the screen
  const settle = () => {
    if (at === ASK && !decided) setKeys('ask');
    else if (at === LAST) setKeys('end');
    else return false;
    toEnd();
    return true;
  };
  const play = async () => {
    auto = true;
    setKeys('run');
    while (auto && at < LAST) {
      if (!await show(at + 1)) return;
      if (settle()) return;
      const mine = turn;
      const { length } = steps[at].querySelector('.term-note').textContent;
      await wait(Math.min(4200, Math.max(2000, length * 26)));
      if (mine !== turn) return;
    }
  };
  const reset = () => {
    turn += 1;
    if (at >= 0) finish(steps[at]);
    at = -1;
    auto = false;
    decided = false;
    steps.forEach((step) => step.classList.remove('is-shown'));
    [...side.children].forEach((item) => { item.className = ''; });
    log.querySelectorAll('.is-added').forEach((line) => line.remove());
    setSay('', t.intro);
    setKeys('idle');
  };

  // Ends the step that is being written. True if it is one that cannot be passed with a button:
  // the approval always waits for an answer, however fast the buttons are pressed
  const cutShort = () => {
    auto = false;
    turn += 1;
    if (at >= 0) finish(steps[at]);
    return at >= 0 && settle();
  };
  run.addEventListener('click', () => {
    if (!auto) play();
    else if (!cutShort()) setKeys('pause');
  });
  next.addEventListener('click', async () => {
    if (cutShort()) return;
    setKeys('pause');
    if (await show(at + 1)) settle();
  });
  again.addEventListener('click', () => {
    reset();
    play();
  });
  let ran = false; // was it running by itself when it stopped for the decision
  ask.addEventListener('click', (e) => {
    const { answer } = e.target.dataset;
    if (!answer) return;
    ran = auto;
    if (answer === 'yes') {
      decided = true;
      addLine('ok', t.approved);
      if (ran) play();
      else setKeys('pause');
    } else {
      auto = false;
      addLine('warn', t.rejected);
      setSay('', t.stopped);
      setKeys('end');
    }
  });

  next.textContent = t.next;
  again.textContent = t.again;
  term.classList.add('is-ready');
  term.querySelector('.term-foot').hidden = false;
  at = -1;
  reset();
})();

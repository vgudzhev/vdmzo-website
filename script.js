(() => {
  const MESSAGES = {
    en: {
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      name: 'Enter your name.',
      email: 'Enter a valid email, such as name@example.com.',
      company: 'Enter the name of your company.',
      process: 'Describe the process in a sentence or two.',
      use: 'Tell us in a sentence what you will use it for.',
      needs: 'Tell us in a sentence or two what you need help with.',
      tooLong: (max, now) => `Shorten this to ${max} characters. It has ${now} now.`,
      invalid: 'Please check the marked fields. Your answers are still here.',
      tooFast: 'That was very quick. Please check your answers and press the button again.',
      sending: 'Sending…',
      sent: 'Thank you! We have received your inquiry.',
      failed: (email) => `Your inquiry was not sent. Try again or write to ${email}. Your answers are still here.`,
      opening: (email) => `Your message is not sent yet. Your email app should open with it: press Send there. If it does not open or the text is cut, copy the message and send it to ${email}.`,
      copied: (email) => `Copied. Paste the message into an email to ${email}.`,
      copyFailed: (email) => `The browser did not allow copying. Please write to ${email}.`,
      dotsStart: '23 findings. Which ones matter?',
      dotsConnect: 'Connect the dots',
      dotsPath: 'Three of them form a path from the internet: remote access box, office computer, file server. Where would you cut it?',
      dotsPending: 'Nothing has changed yet. Approve this fix, or compare the others.',
      dotsApprove: 'Approve this fix',
      dotsDone: (result) => `Checked again. ${result} The path is broken.`,
      dotsAgain: 'Start again',
      subject: (name) => `[vdmzo] Inquiry from ${name}`,
      subjectRent: (name) => `[vdmzo] DGX request from ${name}`,
      subjectSecurity: (name) => `[vdmzo] AI Security Engineer inquiry from ${name}`,
    },
    bg: {
      openMenu: 'Отвори менюто',
      closeMenu: 'Затвори менюто',
      name: 'Напиши името си.',
      email: 'Напиши валиден имейл, например name@example.com.',
      company: 'Напиши името на фирмата.',
      process: 'Опиши процеса с едно-две изречения.',
      use: 'Кажи с едно изречение за какво ще я използваш.',
      needs: 'Кажи с едно-две изречения за какво ти трябва помощ.',
      tooLong: (max, now) => `Съкрати текста до ${max} знака. Сега са ${now}.`,
      invalid: 'Моля, провери отбелязаните полета. Отговорите ти са запазени.',
      tooFast: 'Това стана много бързо. Провери отговорите си и натисни бутона отново.',
      sending: 'Изпращаме…',
      sent: 'Благодарим! Получихме запитването ти.',
      failed: (email) => `Запитването не е изпратено. Опитай пак или пиши на ${email}. Отговорите ти са запазени.`,
      opening: (email) => `Съобщението още не е изпратено. Програмата ти за имейл трябва да се отвори с него: натисни „Изпрати“ там. Ако не се отвори или текстът е отрязан, копирай съобщението и го изпрати на ${email}.`,
      copied: (email) => `Копирано. Постави съобщението в имейл до ${email}.`,
      copyFailed: (email) => `Браузърът не позволи копиране. Моля, пиши на ${email}.`,
      dotsStart: '23 находки. Кои са важни?',
      dotsConnect: 'Свържи точките',
      dotsPath: 'Три от тях образуват път от интернет: устройство за отдалечен достъп, служебен компютър, файлов сървър. Къде да го прекъснем?',
      dotsPending: 'Още нищо не е променено. Одобри решението или сравни с другите.',
      dotsApprove: 'Одобри решението',
      dotsDone: (result) => `Проверено отново. ${result} Пътят е прекъснат.`,
      dotsAgain: 'Започни отначало',
      subject: (name) => `[vdmzo] Запитване от ${name}`,
      subjectRent: (name) => `[vdmzo] Заявка за DGX от ${name}`,
      subjectSecurity: (name) => `[vdmzo] Запитване за AI инженер по сигурността от ${name}`,
    },
  };
  const t = MESSAGES[document.documentElement.lang] || MESSAGES.en;

  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');

  // Header background once the page is scrolled
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  const isOpen = () => menu.classList.contains('open');
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? t.closeMenu : t.openMenu);
  };
  toggle.addEventListener('click', () => setMenu(!isOpen()));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen()) return;
    setMenu(false);
    toggle.focus();
  });

  // Reveal on scroll
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('visible'));
  }

  document.getElementById('year').textContent = new Date().getFullYear();

  // Security page: scattered findings become one path, and the visitor approves where to cut it
  const dots = document.getElementById('dots');
  if (dots) {
    const map = dots.querySelector('.dots-map');
    const svg = map.querySelector('svg');
    const lines = [...svg.children];
    const nodes = [...map.querySelectorAll('.node-dot')];
    const say = dots.querySelector('.dots-say');
    const next = dots.querySelector('.dots-next');
    const cuts = dots.querySelector('.cuts');
    const options = [...cuts.children];
    // Positions in percent of the map
    const WIDE = [[11, 30], [37, 62], [63, 28], [88, 60]];
    const NARROW = [[28, 9], [68, 33], [30, 58], [68, 82]];
    // The other 20 findings; none of them touches the path in either layout
    [[7, 12], [14, 48], [20, 63], [24, 88], [28, 40], [33, 24], [41, 10], [46, 45], [48, 74], [50, 93],
      [52, 18], [57, 56], [58, 84], [74, 13], [75, 47], [78, 74], [84, 91], [87, 30], [94, 14], [95, 76]].forEach(([x, y]) => {
      const dot = document.createElement('i');
      dot.className = 'dot';
      dot.style.left = `${x}%`;
      dot.style.top = `${y}%`;
      svg.after(dot);
    });
    const place = () => {
      const at = window.matchMedia('(max-width: 760px)').matches ? NARROW : WIDE;
      nodes.forEach((node, i) => {
        node.style.left = `${at[i][0]}%`;
        node.style.top = `${at[i][1]}%`;
      });
      lines.forEach((line, i) => {
        [['x1', i, 0], ['y1', i, 1], ['x2', i + 1, 0], ['y2', i + 1, 1]].forEach(([name, n, axis]) => {
          line.setAttribute(name, at[n][axis] * (axis ? map.clientHeight : map.clientWidth) / 100);
        });
      });
    };
    let step;
    let chosen;
    const start = () => {
      step = 'start';
      chosen = -1;
      map.classList.remove('is-linked', 'is-fixed');
      lines.forEach((line) => line.setAttribute('class', ''));
      nodes.forEach((node) => node.classList.remove('is-safe'));
      options.forEach((option) => {
        option.hidden = false;
        option.disabled = false;
        option.setAttribute('aria-pressed', 'false');
      });
      cuts.hidden = true;
      say.textContent = t.dotsStart;
      next.textContent = t.dotsConnect;
    };
    options.forEach((option, i) => option.addEventListener('click', () => {
      chosen = i;
      lines.forEach((line, n) => line.setAttribute('class', n === i ? 'is-cut' : ''));
      options.forEach((o, n) => o.setAttribute('aria-pressed', String(n === i)));
      say.textContent = t.dotsPending;
      next.textContent = t.dotsApprove;
      next.hidden = false;
    }));
    next.addEventListener('click', () => {
      if (step === 'start') {
        step = 'choose';
        map.classList.add('is-linked');
        say.textContent = t.dotsPath;
        cuts.hidden = false;
        options[0].focus({ preventScroll: true }); // the button that had the focus goes away
        next.hidden = true;
      } else if (step === 'choose' && chosen >= 0) {
        step = 'done';
        map.classList.add('is-fixed');
        lines.forEach((line, n) => line.setAttribute('class', n === chosen ? 'is-gone' : n > chosen ? 'is-idle' : ''));
        nodes.forEach((node, n) => node.classList.toggle('is-safe', n > chosen));
        options.forEach((option, n) => {
          option.hidden = n !== chosen;
          option.disabled = true;
        });
        say.textContent = t.dotsDone(options[chosen].dataset.done);
        next.textContent = t.dotsAgain;
      } else {
        start();
      }
    });
    dots.hidden = false;
    start();
    place();
    window.addEventListener('resize', place);
  }

  // Contact form: validates, then opens the visitor's email client.
  // To collect submissions server-side instead, set FORM_ENDPOINT (e.g. a Formspree URL)
  // and update "The form" in privacy.html and bg/privacy.html, which describe the email version.
  const FORM_ENDPOINT = '';
  const CONTACT_EMAIL = 'hello@vdmzo.com';
  const MIN_SECONDS = 3; // faster than a person can fill in the form
  const PAUSE_MS = 3000; // ignore repeated clicks while the email app opens
  const TIMEOUT_MS = 15000;
  const MAX_LENGTH = { name: 100, email: 254, company: 200, business: 500, process: 5000, use: 5000, needs: 5000, start: 200, details: 5000 };
  const form = document.getElementById('contact-form');
  if (!form) return;

  const note = form.querySelector('.form-note');
  const button = form.querySelector('[type="submit"]');
  const copyButton = form.querySelector('.form-copy');
  const trap = form.elements.reference;
  const checked = [...form.elements].filter((f) => f !== trap && (f.required || MAX_LENGTH[f.name]));
  const openedAt = performance.now();
  let busy = false;
  let message = '';
  form.noValidate = true; // our own messages replace the browser's

  const setNote = (text, isError = false) => {
    note.textContent = text;
    note.classList.toggle('is-error', isError);
  };
  const setBusy = (on) => {
    busy = on;
    // aria-disabled keeps keyboard focus on the button, unlike disabled
    button.setAttribute('aria-disabled', String(on));
  };

  // The rules come from the HTML (required, type="email", pattern) plus a length limit
  const problem = (field) => {
    const max = MAX_LENGTH[field.name];
    const { length } = field.value;
    if (!field.validity.valid || (field.required && !field.value.trim())) return t[field.name];
    return max && length > max ? t.tooLong(max, length) : '';
  };
  const mark = (field) => {
    const text = problem(field);
    field.classList.toggle('invalid', Boolean(text));
    field.setAttribute('aria-invalid', String(Boolean(text)));
    document.getElementById(`${field.id}-error`).textContent = text;
  };

  // Once a field is marked, clear the mark as soon as it is fixed
  checked.forEach((field) => field.addEventListener('input', () => {
    if (!field.classList.contains('invalid') || problem(field)) return;
    mark(field);
    if (!form.querySelector('.invalid')) setNote('');
  }));

  const send = async (data) => {
    setBusy(true);
    setNote(t.sending);
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        signal: abort.signal,
      });
      if (!res.ok) throw new Error(res.statusText);
      form.reset();
      setNote(t.sent);
    } catch {
      setNote(t.failed(CONTACT_EMAIL), true);
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  };

  const openEmail = (data) => {
    // Every answered field goes into the email under its visible label
    message = [...new Set(data.keys())].map((name) => {
      const field = form.querySelector(`[name="${name}"]`);
      const group = field.type === 'checkbox' ? field.closest('fieldset').querySelector('legend') : field.labels[0];
      const label = group.textContent.trim();
      const value = data.getAll(name).join(', ').trim().replace(/\r?\n/g, '\r\n');
      const gap = field.tagName === 'TEXTAREA' ? '\r\n' : ' ';
      return value && `${label}${label.endsWith('?') ? '' : ':'}${gap}${value}`;
    }).filter(Boolean).join('\r\n\r\n');
    const subject = ({ rent: t.subjectRent, security: t.subjectSecurity }[form.dataset.kind] || t.subject)(data.get('name').trim());
    setBusy(true);
    setTimeout(() => setBusy(false), PAUSE_MS);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    setNote(t.opening(CONTACT_EMAIL));
    copyButton.hidden = false;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    copyButton.hidden = true;

    checked.forEach(mark);
    const firstInvalid = form.querySelector('.invalid');
    if (firstInvalid) {
      setNote(t.invalid, true);
      const folded = firstInvalid.closest('details');
      if (folded) folded.open = true;
      firstInvalid.focus();
      return;
    }

    // Basic spam checks. They stop simple bots only.
    if (trap.value) {
      setNote(t.failed(CONTACT_EMAIL), true);
      return;
    }
    if (performance.now() - openedAt < MIN_SECONDS * 1000) {
      setNote(t.tooFast, true);
      return;
    }

    const data = new FormData(form);
    data.delete(trap.name);
    if (FORM_ENDPOINT) send(data);
    else openEmail(data);
  });

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message);
      setNote(t.copied(CONTACT_EMAIL));
    } catch {
      setNote(t.copyFailed(CONTACT_EMAIL), true);
    }
  });
})();

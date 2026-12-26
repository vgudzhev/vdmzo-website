(() => {
  const MESSAGES = {
    en: {
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      name: 'Enter your name.',
      email: 'Enter a valid email, such as name@example.com.',
      task: 'Choose a type of task.',
      description: 'Describe the task in a sentence or two.',
      invalid: 'Please check the marked fields.',
      sending: 'Sending…',
      sent: 'Thank you! We have received your task.',
      failed: (email) => `Something went wrong. Please email us at ${email}.`,
      opening: (email) => `Opening your email app. If nothing happens, write to ${email}.`,
      subject: (name) => `[vdmzo] Task from ${name}`,
    },
    bg: {
      openMenu: 'Отвори менюто',
      closeMenu: 'Затвори менюто',
      name: 'Напиши името си.',
      email: 'Напиши валиден имейл, например name@example.com.',
      task: 'Избери вид задача.',
      description: 'Опиши задачата с едно-две изречения.',
      invalid: 'Моля, провери отбелязаните полета.',
      sending: 'Изпращаме…',
      sent: 'Благодарим! Получихме задачата ти.',
      failed: (email) => `Нещо се обърка. Моля, пиши ни на ${email}.`,
      opening: (email) => `Отваряме програмата ти за имейл. Ако нищо не се случи, пиши на ${email}.`,
      subject: (name) => `[vdmzo] Задача от ${name}`,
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

  // Cursor-following glow on cards
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Contact form: validates, then opens the visitor's email client.
  // To collect submissions server-side instead, set FORM_ENDPOINT (e.g. a Formspree URL)
  // and update "The form" in privacy.html and bg/privacy.html, which describe the email version.
  const FORM_ENDPOINT = '';
  const CONTACT_EMAIL = 'hello@vdmzo.com';
  const form = document.getElementById('contact-form');
  if (!form) return;

  const note = form.querySelector('.form-note');
  const required = [...form.querySelectorAll('[required]')];
  form.noValidate = true; // our own messages replace the browser's

  const setNote = (text, isError = false) => {
    note.textContent = text;
    note.classList.toggle('is-error', isError);
  };
  const isValid = (field) => (field.type === 'email'
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())
    : field.value.trim() !== '');
  const mark = (field, ok) => {
    field.classList.toggle('invalid', !ok);
    field.setAttribute('aria-invalid', String(!ok));
    document.getElementById(`${field.id}-error`).textContent = ok ? '' : t[field.name];
  };

  // Once a field is marked, clear the mark as soon as it is fixed
  required.forEach((field) => field.addEventListener('input', () => {
    if (field.classList.contains('invalid') && isValid(field)) {
      mark(field, true);
      if (!form.querySelector('.invalid')) setNote('');
    }
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    required.forEach((field) => mark(field, isValid(field)));
    const firstInvalid = form.querySelector('.invalid');
    if (firstInvalid) {
      setNote(t.invalid, true);
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);

    if (FORM_ENDPOINT) {
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      setNote(t.sending);
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: data,
        });
        if (!res.ok) throw new Error(res.statusText);
        form.reset();
        setNote(t.sent);
      } catch {
        setNote(t.failed(CONTACT_EMAIL), true);
      } finally {
        button.disabled = false;
      }
      return;
    }

    // Every field goes into the email under its visible label
    const body = [...data].map(([name, value]) => {
      const label = form.elements[name].labels[0].textContent.trim();
      return `${label}${/[?!]$/.test(label) ? '' : ':'} ${value.trim().replace(/\r?\n/g, '\r\n')}`;
    }).join('\r\n\r\n');
    const subject = t.subject(data.get('name').trim());
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setNote(t.opening(CONTACT_EMAIL));
  });
})();

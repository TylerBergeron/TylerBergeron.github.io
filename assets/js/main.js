/* Tyler Bergeron — page behaviour.
   No dependencies, no build step. The page reads fine without this file:
   every section, role and link is already in the HTML. */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  /* 1. Theme: saved choice first, then the system preference. */
  var themeBtn = document.querySelector('[data-theme-toggle]');
  var STORE = 'tb-theme';

  function applyTheme(name, save) {
    root.setAttribute('data-theme', name);
    var dark = name === 'dark';
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      themeBtn.setAttribute('title', dark ? 'Light theme' : 'Dark theme');
    }
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#0a0f14' : '#f7f9fa');
    if (save) {
      try { localStorage.setItem(STORE, name); } catch (e) { /* private mode */ }
    }
  }

  var stored = null;
  try { stored = localStorage.getItem(STORE); } catch (e) { stored = null; }
  if (stored === 'light' || stored === 'dark') {
    applyTheme(stored, false);
  } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    applyTheme('light', false);
  } else {
    applyTheme('dark', false);
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* 2. Reading progress bar. */
  var progress = document.querySelector('[data-scroll-progress]');

  if (progress) {
    var raf = 0;
    var syncProgress = function () {
      raf = 0;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
      progress.style.width = pct.toFixed(2) + '%';
    };
    window.addEventListener('scroll', function () {
      if (!raf) raf = window.requestAnimationFrame(syncProgress);
    }, { passive: true });
    window.addEventListener('resize', syncProgress);
    syncProgress();
  }

  /* 3. Highlight the current section in the header. */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var sections = navLinks.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  }).filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (section) { navObserver.observe(section); });
  }

  /* 4. Reveal blocks as they scroll in. */
  var revealTargets = document.querySelectorAll(
    '.section-head, .job, .skill-card, .cred, .edu, .terminal, .contact-card, .stats'
  );

  if (revealTargets.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });

    revealTargets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 60 + 'ms';
      revealObserver.observe(el);
    });
  }

  /* 5. Count the headline numbers up once. */
  var counters = document.querySelectorAll('[data-count]');

  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduceMotion.matches || target < 2) { el.textContent = String(target); return; }
    var start = null;
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / 900);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }

  if (counters.length && 'IntersectionObserver' in window) {
    var statObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        counters.forEach(countUp);
        observer.disconnect();
      });
    }, { threshold: .4 });
    statObserver.observe(counters[0].closest('.stats') || counters[0]);
  }

  /* 6. Experience filters. */
  var filterBar = document.querySelector('[data-filter="all"]');
  var jobs = Array.prototype.slice.call(document.querySelectorAll('[data-timeline] .job'));
  var jobCount = document.querySelector('[data-timeline-count]');

  if (filterBar && jobs.length) {
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));

    var applyFilter = function (tag) {
      var shown = 0;
      jobs.forEach(function (job) {
        var tags = (job.getAttribute('data-tags') || '').split(/\s+/);
        var match = tag === 'all' || tags.indexOf(tag) > -1;
        job.hidden = !match;
        if (match) shown += 1;
      });
      filterButtons.forEach(function (btn) {
        var on = btn.getAttribute('data-filter') === tag;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (jobCount) {
        jobCount.textContent = shown + (shown === 1 ? ' role shown' : ' roles shown');
      }
    };

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-filter'));
      });
    });
  }

  /* 7. Skills search and area filter. */
  var skillSearch = document.querySelector('[data-skill-search]');
  var skillCards = Array.prototype.slice.call(document.querySelectorAll('[data-area]'));
  var skillChips = Array.prototype.slice.call(document.querySelectorAll('[data-skill-filter]'));
  var skillEmpty = document.querySelector('[data-skills-empty]');
  var activeArea = 'all';

  var applySkills = function () {
    var term = skillSearch ? skillSearch.value.trim().toLowerCase() : '';
    var hits = 0;

    skillCards.forEach(function (card) {
      var areaMatch = activeArea === 'all' || card.getAttribute('data-area') === activeArea;
      var cardHits = 0;
      var items = card.querySelectorAll('.chips li');

      Array.prototype.forEach.call(items, function (item) {
        var text = item.textContent.toLowerCase();
        var itemHit = term.length > 0 && text.indexOf(term) > -1;
        item.classList.toggle('is-hit', itemHit);
        if (itemHit || term.length === 0) cardHits += 1;
      });

      var visible = areaMatch && (term.length === 0 || cardHits > 0);
      card.classList.toggle('is-dim', !visible);
      if (visible && cardHits > 0) hits += 1;
    });

    if (skillEmpty) skillEmpty.hidden = hits > 0;
  };

  if (skillSearch) {
    skillSearch.addEventListener('input', applySkills);
  }
  skillChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      activeArea = chip.getAttribute('data-skill-filter');
      skillChips.forEach(function (other) {
        var on = other === chip;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applySkills();
    });
  });

  /* 8. Terminal. */
  var terminal = document.querySelector('[data-terminal]');

  if (terminal) {
    var log = terminal.querySelector('[data-terminal-log]');
    var form = terminal.querySelector('[data-terminal-form]');
    var input = terminal.querySelector('[data-terminal-input]');
    var history = [];
    var cursor = -1;

    var print = function (text, cls) {
      var line = document.createElement('div');
      if (cls) line.className = cls;
      line.textContent = text;
      log.appendChild(line);
      log.scrollTop = log.scrollHeight;
    };

    var commands = {
      help: function () {
        print('help       list these commands');
        print('whoami     who this page belongs to');
        print('stack      the tools in daily use');
        print('certs      certifications and study in progress');
        print('experience roles, newest first');
        print('contact    how to reach Tyler');
        print('theme      switch light / dark');
        print('clear      empty this window');
      },
      whoami: function () {
        print('Tyler Bergeron');
        print('Lead Infrastructure Engineer · Black Line IT · Joliet, IL', 't-dim');
        print('9+ years · Microsoft 365 · Azure · Windows Server · networking', 't-dim');
        print('Open to fully remote infrastructure roles.', 't-key');
      },
      stack: function () {
        print('Microsoft 365, Exchange Online, SharePoint, Teams', 't-dim');
        print('Entra ID, Azure, Azure Virtual Desktop', 't-dim');
        print('Windows Server, Active Directory, Group Policy, Hyper-V, VMware', 't-dim');
        print('Fortinet, Meraki, Palo Alto, SonicWall, switching, VoIP/QoS', 't-dim');
        print('PowerShell, N-able, ConnectWise, Kaseya, SolarWinds RMM, Datto', 't-dim');
      },
      certs: function () {
        print('CompTIA A+ · Network+ · Security+', 't-key');
        print('AZ-104 Azure Administrator', 't-key');
        print('Certified ScrumMaster (CSM)', 't-key');
        print('SC-300 Identity and Access Administrator — in progress', 't-dim');
      },
      experience: function () {
        print('2024–now   Lead Infrastructure Engineer, Black Line IT');
        print('2023–2024  IT Consultant III, Concentric Integration', 't-dim');
        print('2021–2023  Field Network Engineer, Impact Networking', 't-dim');
        print('2020–2021  Infrastructure Design Architect, NTT DATA', 't-dim');
        print('2020       Technical Support Specialist, Diesel Laptops', 't-dim');
        print('2020       VoIP Technical Support Specialist, Seibels', 't-dim');
        print('2018–2020  IT Specialist, Reliable Technology Solutions', 't-dim');
        print('2015–2018  IT Technician, Ultimate CNG', 't-dim');
      },
      contact: function () {
        print('email     tylerbergeronit@outlook.com', 't-link');
        print('linkedin  linkedin.com/in/tylerbergeronit', 't-link');
        print('A phone number is available on request by email.', 't-dim');
      },
      theme: function () {
        applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
        print('theme → ' + root.getAttribute('data-theme'), 't-dim');
      },
      clear: function () { log.textContent = ''; },
      ls: function () { commands.help(); },
      sudo: function () { print('Nice try. Permissions denied.', 't-key'); }
    };

    print('Tyler Bergeron — infrastructure portfolio', 't-key');
    print('Type "help" for commands, or use the buttons below.', 't-dim');

    var run = function (raw) {
      var cmd = raw.trim().toLowerCase();
      if (!cmd) return;
      print('$ ' + raw.trim(), 't-cmd');
      history.push(cmd);
      cursor = history.length;
      if (Object.prototype.hasOwnProperty.call(commands, cmd)) {
        commands[cmd]();
      } else {
        print('command not found: ' + cmd + ' — try "help"', 't-dim');
      }
    };

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        run(input.value);
        input.value = '';
      });
    }

    if (input) {
      input.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowUp' && history.length) {
          event.preventDefault();
          cursor = Math.max(0, cursor - 1);
          input.value = history[cursor];
        } else if (event.key === 'ArrowDown' && history.length) {
          event.preventDefault();
          cursor = Math.min(history.length, cursor + 1);
          input.value = history[cursor] || '';
        }
      });
    }

    Array.prototype.forEach.call(terminal.querySelectorAll('[data-terminal-hint]'), function (btn) {
      btn.addEventListener('click', function () {
        run(btn.getAttribute('data-terminal-hint'));
        if (input) input.focus();
      });
    });
  }

  /* 9. Quick jump palette. */
  var palette = document.querySelector('[data-palette]');
  var paletteInput = document.querySelector('[data-palette-input]');
  var paletteItems = Array.prototype.slice.call(document.querySelectorAll('[data-jump]'));

  var openPalette = function () {
    if (!palette || typeof palette.showModal !== 'function') return;
    palette.showModal();
    if (paletteInput) {
      paletteInput.value = '';
      paletteInput.focus();
    }
  };

  var paletteButtons = Array.prototype.slice.call(document.querySelectorAll('[data-palette-open]'));
  paletteButtons.forEach(function (btn) { btn.addEventListener('click', openPalette); });

  document.addEventListener('keydown', function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openPalette();
    }
  });

  if (paletteInput) {
    paletteInput.addEventListener('input', function () {
      var term = paletteInput.value.trim().toLowerCase();
      paletteItems.forEach(function (item) {
        var match = item.textContent.toLowerCase().indexOf(term) > -1;
        item.parentElement.hidden = !match;
      });
    });
  }

  paletteItems.forEach(function (item) {
    item.addEventListener('click', function () {
      var target = document.querySelector(item.getAttribute('data-jump'));
      if (palette) palette.close();
      if (target) target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* 10. Print view for the résumé. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-print]'), function (btn) {
    btn.addEventListener('click', function () { window.print(); });
  });

  /* 11. Copy the email address. */
  var copyBtn = document.querySelector('[data-copy-email]');
  var emailLink = document.querySelector('.contact-email a');

  if (copyBtn && emailLink && navigator.clipboard && window.isSecureContext) {
    var email = emailLink.textContent.trim();
    var label = copyBtn.textContent.trim();
    var timer = 0;

    copyBtn.hidden = false;
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(email).then(function () {
        copyBtn.textContent = 'Copied';
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { copyBtn.textContent = label; }, 2200);
      }).catch(function () { /* the mailto link still works */ });
    });
  }

  /* 12. Service worker: offline convenience only. */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* optional */ });
    });
  }
})();

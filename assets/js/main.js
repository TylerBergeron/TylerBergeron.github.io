/* Tyler Bergeron — small progressive enhancements.
   Nothing on the page depends on this file: with JavaScript off, the page
   still reads and works completely. */

(function () {
  'use strict';

  /* 1. "Copy email address" button — only revealed if the Clipboard API exists. */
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
        timer = window.setTimeout(function () {
          copyBtn.textContent = label;
        }, 2200);
      }).catch(function () {
        /* Clipboard blocked: the mailto link above still works. */
      });
    });
  }

  /* 2. Service worker, so the page keeps working if the connection drops.
     Skipped on file:// (a plain double-click open) because browsers only
     allow service workers over https or localhost. */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {
        /* Offline caching is a bonus, never a requirement. */
      });
    });
  }
})();

(() => {
  'use strict';

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#mainNav') || document.querySelector('.topbar nav') || document.querySelector('.site-header nav');

  function setMenu(open) {
    if (!menuButton || !nav) return;
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('nav-open', open);
    document.body.classList.toggle('mtani-menu-open', open);
  }

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', event => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        setMenu(false);
        menuButton.focus();
      }
    });

    document.addEventListener('click', event => {
      if (!event.target.closest('.topbar, .site-header')) setMenu(false);
    });

    window.matchMedia('(min-width: 901px)').addEventListener('change', event => {
      if (event.matches) setMenu(false);
    });
  }

  // Consent-free interaction metadata is kept to the minimum for a logged-in user.
  // Page views and feature actions can be logged to Supabase after interaction-log.sql
  // is applied. No password, form text, address, payment data or device fingerprint is recorded.
  function getSessionId() {
    const key = 'mtani-session-id';
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(key, id);
    }
    return id;
  }

  async function logInteraction(action, details = {}) {
    const client = window.supabaseClient;
    if (!client) return;
    const allowed = new Set(['page_view','search','save_favorite','add_cart','remove_cart','whatsapp_enquiry','download_view','login_success','logout']);
    if (!allowed.has(action)) return;

    const { data: { user } } = await client.auth.getUser();
    await client.from('interaction_log').insert({
      action,
      path: location.pathname,
      session_id: getSessionId(),
      actor_id: user?.id || null,
      details
    }).catch?.(() => {});
  }

  window.MTANI_LOG_INTERACTION = logInteraction;

  document.addEventListener('DOMContentLoaded', () => {
    logInteraction('page_view').catch?.(() => {});
  });
})();

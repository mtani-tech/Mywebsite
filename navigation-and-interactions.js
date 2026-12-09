(() => {
  'use strict';
  const menuButton=document.querySelector('.menu-toggle');
  const nav=document.querySelector('#mainNav')||document.querySelector('.topbar nav')||document.querySelector('.site-header nav');

  // site.js already owns the menu button toggle. Do not register a second toggle
  // listener here: two toggles on one click would immediately open and close it.
  function closeMenu(){
    if(!menuButton||!nav)return;
    menuButton.setAttribute('aria-expanded','false');
    nav.classList.remove('nav-open');
    document.body.classList.remove('mtani-menu-open');
  }
  if(menuButton&&nav){
    nav.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&menuButton.getAttribute('aria-expanded')==='true'){
        closeMenu();
        menuButton.focus();
      }
    });
    document.addEventListener('click',event=>{
      if(!event.target.closest('.topbar,.site-header'))closeMenu();
    });
    const desktop=window.matchMedia('(min-width: 901px)');
    desktop.addEventListener?.('change',event=>{if(event.matches)closeMenu();});
  }

  function getSessionId(){
    const key='mtani-session-id';
    let id=sessionStorage.getItem(key);
    if(!id){
      id=globalThis.crypto?.randomUUID?globalThis.crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(key,id);
    }
    return id;
  }
  async function logInteraction(action,details={}){
    const client=window.supabaseClient;
    if(!client)return;
    const allowed=new Set(['page_view','search','save_favorite','add_cart','remove_cart','whatsapp_enquiry','download_view','login_success','logout']);
    if(!allowed.has(action))return;
    const {data:{user}}=await client.auth.getUser();
    await client.from('interaction_log').insert({action,path:location.pathname,session_id:getSessionId(),actor_id:user?.id||null,details}).catch(()=>{});
  }
  window.MTANI_LOG_INTERACTION=logInteraction;
  document.addEventListener('DOMContentLoaded',()=>{logInteraction('page_view').catch(()=>{});});
})();

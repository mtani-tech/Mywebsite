(() => {
  'use strict';
  const client = window.supabaseClient;
  const form = document.getElementById('authForm');
  const message = document.getElementById('authMessage');
  const resetButton = document.getElementById('resetPasswordButton');
  let mode = 'login';

  function showMessage(text, error=false) { message.textContent=text; message.classList.toggle('error', error); }
  function setMode(next) {
    mode=next;
    const signup=mode==='signup';
    document.getElementById('nameLabel').hidden=!signup;
    document.getElementById('fullName').hidden=!signup;
    document.getElementById('fullName').required=signup;
    document.getElementById('password').autocomplete=signup?'new-password':'current-password';
    document.getElementById('submitButton').textContent=signup?'Create account':'Log in';
    document.getElementById('loginTab').classList.toggle('button-muted',signup);
    document.getElementById('signupTab').classList.toggle('button-muted',!signup);
    showMessage('');
  }

  document.getElementById('loginTab').addEventListener('click',()=>setMode('login'));
  document.getElementById('signupTab').addEventListener('click',()=>setMode('signup'));

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!client){showMessage('Authentication is not configured yet. Configure Supabase first.',true);return;}
    const email=document.getElementById('email').value.trim();
    const password=document.getElementById('password').value;
    const button=document.getElementById('submitButton');
    button.disabled=true;
    try {
      if(mode==='signup'){
        const fullName=document.getElementById('fullName').value.trim();
        const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:fullName}}});
        if(error)throw error;
        if(!data.session) showMessage('Account created. Check your email to confirm it, then log in.');
        else location.href='index.html';
      }else{
        const {error}=await client.auth.signInWithPassword({email,password});
        if(error)throw error;
        if(window.MTANI_LOG_INTERACTION) await window.MTANI_LOG_INTERACTION('login_success');
        location.href='index.html';
      }
    }catch(error){showMessage(error.message||'Authentication failed.',true);}finally{button.disabled=false;}
  });

  resetButton.addEventListener('click',async()=>{
    if(!client){showMessage('Authentication is not configured yet.',true);return;}
    const email=document.getElementById('email').value.trim();
    if(!email){showMessage('Enter your email address first.',true);return;}
    resetButton.disabled=true;
    try{
      const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:`${location.origin}${location.pathname.replace(/auth\.html$/, 'auth.html')}`});
      if(error)throw error;
      showMessage('If this email is registered, a password-reset link has been sent.');
    }catch(error){showMessage(error.message||'Could not send the reset email.',true);}finally{resetButton.disabled=false;}
  });

  setMode('login');
  if(!client) showMessage('Authentication is not configured yet. Configure Supabase first.',true);
})();

(() => {
  const client = window.supabaseClient;
  const status = document.getElementById('status');
  const dashboard = document.getElementById('dashboard');
  const jobForm = document.getElementById('jobForm');
  const jobsEl = document.getElementById('jobs');
  const inventoryEl = document.getElementById('inventory');
  const activityEl = document.getElementById('activity');
  const statuses = { received: 'Received', in_progress: 'In progress', waiting_parts: 'Waiting for parts', ready: 'Ready for collection', completed: 'Completed', cancelled: 'Cancelled' };
  const money = value => new Intl.NumberFormat('en-TZ', { style: 'currency', currency: 'TZS', maximumFractionDigits: 0 }).format(Number(value) || 0);
  const addText = (parent, tag, text, className = '') => {
    const node = document.createElement(tag);
    node.textContent = text == null ? '' : String(text);
    if (className) node.className = className;
    parent.append(node);
    return node;
  };
  function message(text, isError = false) {
    status.textContent = text;
    status.classList.toggle('error', isError);
  }
  function card(parent, heading, detail) {
    const node = document.createElement('article');
    node.className = 'admin-list-item';
    addText(node, 'h3', heading);
    if (detail) addText(node, 'p', detail);
    parent.append(node);
    return node;
  }
  async function requireAdmin() {
    if (!client) throw new Error('Database is not configured. Follow OPERATIONS_SETUP.md to connect Supabase.');
    const { data: { user }, error } = await client.auth.getUser();
    if (error) throw error;
    if (!user) {
      location.href = `auth.html?next=operations`;
      return false;
    }
    if (user.app_metadata?.role !== 'admin') throw new Error('Admin access is required. Ask the site owner to assign the admin role in Supabase.');
    dashboard.hidden = false;
    return true;
  }
  async function loadInventory() {
    const { data, error } = await client.from('products').select('id,name,category,stock_quantity,active').order('name');
    if (error) throw error;
    inventoryEl.replaceChildren();
    const products = (data || []).filter(product => /accessor/i.test(product.category || ''));
    if (!products.length) {
      addText(inventoryEl, 'p', 'No accessory listings found yet. Add one using Manage listings.');
      return;
    }
    products.forEach(product => {
      const row = card(inventoryEl, product.name, `${product.category} · ${product.active ? 'Visible' : 'Hidden'}`);
      addText(row, 'p', `Current stock: ${product.stock_quantity ?? 0}`, 'small-note');
      const form = document.createElement('form');
      form.className = 'form-actions';
      const input = document.createElement('input');
      input.type = 'number'; input.min = '0'; input.step = '1'; input.value = String(product.stock_quantity ?? 0);
      input.setAttribute('aria-label', `New stock quantity for ${product.name}`);
      const save = document.createElement('button');
      save.type = 'submit'; save.className = 'button button-small'; save.textContent = 'Update stock';
      form.append(input, save);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        save.disabled = true;
        try {
          const { error: updateError } = await client.from('products').update({ stock_quantity: Number(input.value) }).eq('id', product.id);
          if (updateError) throw updateError;
          message(`Stock updated for ${product.name}.`);
          await Promise.all([loadInventory(), loadActivity()]);
        } catch (error) { message(`Could not update stock: ${error.message}`, true); }
        finally { save.disabled = false; }
      });
      row.append(form);
    });
  }
  function clearJobForm() {
    jobForm.reset();
    document.getElementById('jobId').value = '';
    document.getElementById('quotedPrice').value = '0';
    document.getElementById('jobStatus').value = 'received';
    document.getElementById('jobFormTitle').textContent = 'Record service work';
    document.getElementById('saveJob').textContent = 'Save service job';
    document.getElementById('cancelEdit').hidden = true;
  }
  function editJob(job) {
    document.getElementById('jobId').value = job.id;
    document.getElementById('customerName').value = job.customer_name;
    document.getElementById('customerPhone').value = job.customer_phone || '';
    document.getElementById('device').value = job.device;
    document.getElementById('issue').value = job.issue;
    document.getElementById('jobDetails').value = job.details || '';
    document.getElementById('jobStatus').value = job.status;
    document.getElementById('assignedTo').value = job.assigned_to || '';
    document.getElementById('quotedPrice').value = String(job.quoted_price || 0);
    document.getElementById('jobFormTitle').textContent = 'Update service job';
    document.getElementById('saveJob').textContent = 'Save changes';
    document.getElementById('cancelEdit').hidden = false;
    jobForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function loadJobs() {
    const { data, error } = await client.from('service_jobs').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    jobsEl.replaceChildren();
    if (!data?.length) { addText(jobsEl, 'p', 'No service jobs recorded yet.'); return; }
    data.forEach(job => {
      const row = card(jobsEl, `${job.device} — ${job.issue}`, `${job.customer_name}${job.customer_phone ? ` · ${job.customer_phone}` : ''}`);
      addText(row, 'p', `${statuses[job.status] || job.status} · ${money(job.quoted_price)}${job.assigned_to ? ` · Assigned: ${job.assigned_to}` : ''}`);
      if (job.details) addText(row, 'p', job.details);
      addText(row, 'p', `Created ${new Date(job.created_at).toLocaleString()}`, 'small-note');
      const edit = addText(row, 'button', 'Edit job', 'button button-small button-muted');
      edit.type = 'button'; edit.addEventListener('click', () => editJob(job));
    });
  }
  async function loadActivity() {
    const { data, error } = await client.from('activity_log').select('id,table_name,action,record_id,actor_id,occurred_at').order('occurred_at', { ascending: false }).limit(50);
    if (error) throw error;
    activityEl.replaceChildren();
    if (!data?.length) { addText(activityEl, 'p', 'No system activity recorded yet.'); return; }
    data.forEach(event => {
      const label = event.table_name.replaceAll('_', ' ');
      const row = card(activityEl, `${event.action} · ${label}`, `Record: ${event.record_id}`);
      addText(row, 'p', `${new Date(event.occurred_at).toLocaleString()} · ${event.actor_id ? `User ${event.actor_id}` : 'System/anonymous action'}`, 'small-note');
    });
  }
  jobForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = document.getElementById('saveJob');
    button.disabled = true;
    const id = document.getElementById('jobId').value;
    const values = {
      customer_name: document.getElementById('customerName').value.trim(),
      customer_phone: document.getElementById('customerPhone').value.trim() || null,
      device: document.getElementById('device').value.trim(),
      issue: document.getElementById('issue').value.trim(),
      details: document.getElementById('jobDetails').value.trim() || null,
      status: document.getElementById('jobStatus').value,
      assigned_to: document.getElementById('assignedTo').value.trim() || null,
      quoted_price: Number(document.getElementById('quotedPrice').value)
    };
    try {
      const result = id
        ? await client.from('service_jobs').update(values).eq('id', id)
        : await client.from('service_jobs').insert(values);
      if (result.error) throw result.error;
      clearJobForm();
      message(id ? 'Service job updated.' : 'Service job recorded.');
      await Promise.all([loadJobs(), loadActivity()]);
    } catch (error) { message(`Could not save service job: ${error.message}`, true); }
    finally { button.disabled = false; }
  });
  document.getElementById('cancelEdit').addEventListener('click', clearJobForm);
  document.getElementById('refresh').addEventListener('click', async () => {
    try { await refreshAll(); message('Dashboard refreshed.'); }
    catch (error) { message(`Could not refresh dashboard: ${error.message}`, true); }
  });
  document.getElementById('signOut').addEventListener('click', async () => {
    if (client) await client.auth.signOut();
    location.href = 'index.html';
  });
  async function refreshAll() { await Promise.all([loadInventory(), loadJobs(), loadActivity()]); }
  (async () => {
    try { if (await requireAdmin()) await refreshAll(); }
    catch (error) { message(error.message || 'Unable to load operations dashboard.', true); }
  })();
})();

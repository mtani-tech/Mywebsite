(() => {
  const client = window.supabaseClient;
  const status = document.getElementById('goodsStatus');
  const catalog = document.getElementById('goodsCatalog');
  const list = document.getElementById('goodsList');
  const search = document.getElementById('goodsSearch');
  const category = document.getElementById('goodsCategory');
  const count = document.getElementById('goodsCount');
  let goods = [];
  const money = value => new Intl.NumberFormat('en-TZ', { style: 'currency', currency: 'TZS', maximumFractionDigits: 0 }).format(Number(value) || 0);
  function text(tag, value, className = '') {
    const node = document.createElement(tag);
    node.textContent = value == null ? '' : String(value);
    if (className) node.className = className;
    return node;
  }
  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const selectedCategory = category.value;
    const visible = goods.filter(item => {
      const matchesCategory = !selectedCategory || item.category === selectedCategory;
      const searchable = `${item.name} ${item.category} ${item.description || ''} ${item.vendor_name || ''}`.toLocaleLowerCase();
      return matchesCategory && (!query || searchable.includes(query));
    });
    list.replaceChildren();
    count.textContent = `${visible.length} ${visible.length === 1 ? 'good' : 'goods'} shown`;
    if (!visible.length) {
      list.append(text('p', 'No goods match your search. Try another category or search term.'));
      return;
    }
    visible.forEach(item => {
      const card = document.createElement('article');
      card.className = 'product-card';
      if (item.image_url) {
        const image = document.createElement('img');
        image.className = 'product-image';
        image.src = item.image_url;
        image.alt = item.name;
        image.loading = 'lazy';
        image.referrerPolicy = 'no-referrer';
        image.onerror = () => image.remove();
        card.append(image);
      }
      const body = document.createElement('div');
      body.className = 'product-card-body';
      body.append(text('p', item.category, 'eyebrow'));
      body.append(text('h2', item.name));
      if (item.description) body.append(text('p', item.description));
      body.append(text('p', item.price > 0 ? money(item.price) : 'Ask seller for current price', 'product-price'));
      if (item.vendor_name) body.append(text('p', `Seller: ${item.vendor_name}`, 'small-note'));
      body.append(text('p', Number(item.stock_quantity) > 0 ? `In stock: ${item.stock_quantity}` : 'Check availability with seller', 'small-note'));
      const contact = document.createElement('a');
      contact.className = 'button button-small';
      contact.href = `https://wa.me/255639784923?text=${encodeURIComponent(`Hello, I am interested in ${item.name}. Is it available?`)}`;
      contact.target = '_blank';
      contact.rel = 'noopener noreferrer';
      contact.textContent = 'Ask on WhatsApp';
      body.append(contact);
      card.append(body);
      list.append(card);
    });
  }
  async function init() {
    if (!client) {
      status.textContent = 'Goods database is not connected yet. Follow GOODS_SETUP.md to configure Supabase.';
      status.classList.add('error');
      return;
    }
    const { data, error } = await client.from('products')
      .select('id,name,category,description,price,image_url,vendor_name,stock_quantity,created_at')
      .eq('active', true)
      .order('created_at', { ascending: false });
    if (error) {
      status.textContent = `Unable to load goods: ${error.message}`;
      status.classList.add('error');
      return;
    }
    goods = data || [];
    [...new Set(goods.map(item => item.category).filter(Boolean))].sort().forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      category.append(option);
    });
    status.hidden = true;
    catalog.hidden = false;
    render();
  }
  search.addEventListener('input', render);
  category.addEventListener('change', render);
  init().catch(error => {
    status.textContent = `Unable to load goods: ${error.message || 'Please try again.'}`;
    status.classList.add('error');
  });
})();

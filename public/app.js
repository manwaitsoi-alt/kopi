const $ = (id) => document.getElementById(id);
const storageKey = 'kopi-corner-demo-v1';
const money = new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD' });
const date = new Intl.DateTimeFormat('en-SG', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Singapore',
});
const dateKey = new Intl.DateTimeFormat('en-SG', { timeZone: 'Asia/Singapore' });
const format = (cents) => money.format(cents / 100);
const cents = (amount) => Math.round(amount * 100);
const cart = new Map();
let menu = [];
let category = 'All items';
let selectedReceipt;
let state;

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function button(label, action, className) {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function load() {
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) : {
    members: [{ code: 'DEMO01', name: 'Jamie Tan (demo)', points: 12 }],
    receipts: [],
  };
}

function update(change) {
  const save = () => {
    const next = load();
    const result = change(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    return result;
  };
  return navigator.locks ? navigator.locks.request(storageKey, save) : Promise.resolve().then(save);
}

function announce(message) {
  $('status').textContent = message;
}

function switchView(view) {
  for (const tab of document.querySelectorAll('[data-view]')) {
    const active = tab.dataset.view === view;
    tab.setAttribute('aria-pressed', active);
    $(tab.dataset.view).hidden = !active;
  }
  if (view === 'receipts') renderReceipts();
}

function adjust(name, delta, fromCart = false) {
  const qty = (cart.get(name) || 0) + delta;
  if (!menu.some((item) => item.name === name) || !Number.isInteger(qty) || qty < 0 || qty > 99) {
    announce('Each menu item can have up to 99 units.');
    return;
  }
  if (qty) cart.set(name, qty);
  else cart.delete(name);
  renderOrder();
  if (!fromCart) return;
  const control = [...$('cart').querySelectorAll('button')].find((node) =>
    node.dataset.item === name && node.dataset.delta === String(delta) && !node.disabled);
  (control || $('cart').querySelector('button') || $('menu').querySelector('button'))?.focus();
}

function renderMenu() {
  const filters = ['All items', ...new Set(menu.map((item) => item.category))];
  $('filters').replaceChildren(...filters.map((label) => {
    const filter = button(label, () => {
      category = label;
      renderMenu();
      $('filters').querySelector('[aria-pressed="true"]').focus();
    });
    filter.setAttribute('aria-pressed', label === category);
    return filter;
  }));
  const shown = menu.filter((item) => category === 'All items' || item.category === category);
  $('menu').replaceChildren(...shown.map((item) => {
    const card = button('', () => adjust(item.name, 1), 'menu-card');
    card.append(element('span', item.category, 'eyebrow'), element('strong', item.name),
      element('span', format(cents(item.price)), 'price'), element('span', '+', 'add'));
    card.querySelector('.add').setAttribute('aria-hidden', 'true');
    card.setAttribute('aria-label', 'Add ' + item.name + ', ' + format(cents(item.price)));
    return card;
  }));
}

function quote(member, wantsReward, orderType, payment) {
  const items = [...cart].map(([name, qty]) => {
    const item = menu.find((entry) => entry.name === name);
    if (!item || !Number.isInteger(qty) || qty < 1 || qty > 99) throw Error('Check the order quantities.');
    return { name, qty, price: item.price };
  });
  const options = { member: Boolean(member), serviceCharge: orderType === 'dine-in' };
  const base = billTotal(items, { ...options, cashRounding: false });
  const eligible = Boolean(member && member.points >= 10 && cents(base.subtotal - base.discount) >= 100);
  const reward = wantsReward && eligible ? 100 : 0;
  const exact = billTotal(items, { ...options, cashRounding: false, rewardCents: reward });
  const bill = payment === 'cash' ? billTotal(items, { ...options, rewardCents: reward }) : exact;
  return {
    items, bill, eligible, reward, rounding: cents(bill.total) - cents(exact.total), orderType, payment,
    earned: member ? Math.floor((cents(bill.subtotal - bill.discount) - reward) / 100) : 0,
  };
}

function billLines(order) {
  const { bill, reward, rounding } = order;
  const lines = [
    ['Subtotal', cents(bill.subtotal)], ['Member discount', -cents(bill.discount)],
    ['Points reward', -reward], ['Service charge', cents(bill.serviceCharge)], ['GST', cents(bill.gst)],
    ['Cash rounding', rounding], ['Total', cents(bill.total)],
  ];
  return lines.filter(([label, amount]) => amount || ['Subtotal', 'GST', 'Total'].includes(label))
    .map(([label, amount]) => line(label, (amount < 0 ? '−' : '') + format(Math.abs(amount)), label === 'Total' ? 'grand' : ''));
}

function line(label, value, className = '') {
  const row = element('div', undefined, 'line ' + className);
  row.append(element('span', label), element('strong', value));
  return row;
}

function currentQuote() {
  return quote(state.members.find((member) => member.code === $('member').value),
    $('redeem')?.checked, $('order-type').value, $('payment').value);
}

function renderOrder() {
  const order = currentQuote();
  $('cart').replaceChildren(...order.items.map((item) => {
    const row = element('div', undefined, 'cart-row');
    const qty = element('div', undefined, 'quantity');
    for (const delta of [-1, 1]) {
      if (delta === 1) qty.append(element('span', item.qty));
      const control = button(delta === -1 ? '−' : '+', () => adjust(item.name, delta, true));
      control.dataset.item = item.name;
      control.dataset.delta = delta;
      control.setAttribute('aria-label', (delta === -1 ? 'Remove one ' : 'Add one ') + item.name);
      control.disabled = delta === 1 && item.qty === 99;
      qty.append(control);
    }
    row.append(element('strong', item.name), qty, element('span', format(cents(item.price) * item.qty)));
    return row;
  }));
  if (!order.items.length) $('cart').append(element('p', 'Add an item from the menu to start.', 'muted'));
  const member = state.members.find((entry) => entry.code === $('member').value);
  let redeem = $('redeem');
  if (!member) {
    $('rewards').replaceChildren();
  } else {
    if (!redeem) {
      const label = element('label', undefined, 'redeem');
      redeem = element('input');
      redeem.type = 'checkbox';
      redeem.id = 'redeem';
      redeem.addEventListener('change', renderOrder);
      label.append(redeem, element('span', 'Use 10 points for $1 off'));
      $('rewards').append(label, element('p', undefined, 'muted'));
    }
    redeem.disabled = !order.eligible;
    if (!order.eligible) redeem.checked = false;
    $('rewards').querySelector('p').textContent = member.points + ' points available · Earn ' + order.earned + ' on this order';
  }
  $('totals').replaceChildren(...billLines(order));
  $('save-order').disabled = !order.items.length;
}

function renderMembers() {
  const code = $('member').value;
  $('member').replaceChildren(new Option('Guest', ''), ...state.members.map((member) =>
    new Option(member.name + ' · ' + member.code, member.code)));
  $('member').value = state.members.some((member) => member.code === code) ? code : '';
  $('member-list').replaceChildren(...state.members.map((member) =>
    line(member.name + ' · ' + member.code, member.points + ' points')));
}

function renderReceipts() {
  const receipts = state.receipts;
  const today = receipts.filter((order) => dateKey.format(new Date(order.created)) === dateKey.format(new Date()));
  $('daily').textContent = 'Today · ' + today.length + ' orders · ' + format(today.reduce((sum, order) => sum + cents(order.bill.total), 0));
  $('history').replaceChildren(...receipts.map((order) => {
    const control = button('', () => {
      selectedReceipt = order.id;
      renderReceipts();
      $('history').querySelector('[aria-pressed="true"]').focus();
    }, 'receipt-list-row');
    control.append(element('strong', order.id + ' · ' + (order.member || 'Guest')), element('span', format(cents(order.bill.total))));
    control.setAttribute('aria-pressed', order.id === selectedReceipt);
    return control;
  }));
  if (!receipts.length) $('history').append(element('p', 'Saved orders will appear here.', 'muted'));
  const order = receipts.find((entry) => entry.id === selectedReceipt);
  $('print').hidden = !order;
  $('receipt').replaceChildren();
  if (!order) {
    $('receipt').append(element('p', 'Select an order to view its receipt.', 'muted'));
    return;
  }
  $('receipt').append(element('h3', 'Kopi Corner · ' + order.id),
    element('p', date.format(new Date(order.created)) + ' · ' + (order.orderType === 'dine-in' ? 'Dine in' : 'Takeaway')
      + ' · ' + (order.payment === 'cash' ? 'Cash' : 'Card / PayNow')),
    element('p', order.member || 'Guest'),
    ...order.items.map((item) => line(item.qty + ' × ' + item.name, format(cents(item.price) * item.qty))),
    ...billLines(order));
  if (order.member) $('receipt').append(element('p', 'Points earned: ' + order.earned + ' · Points used: ' + (order.reward ? 10 : 0)));
}

async function start() {
  state = load();
  const embeddedMenu = $('embedded-menu');
  let catalog;
  if (embeddedMenu) {
    catalog = JSON.parse(embeddedMenu.textContent);
  } else {
    const response = await fetch('/menu.json');
    if (!response.ok) throw Error('Could not load the menu. Refresh to try again.');
    catalog = await response.json();
  }
  menu = catalog.items.map((item, index) => ({
    ...item, category: index < 4 ? 'Drinks' : index === 4 || index === 6 ? 'Meals' : 'Snacks',
  }));
  document.querySelectorAll('[data-view]').forEach((tab) => tab.addEventListener('click', () => switchView(tab.dataset.view)));
  for (const id of ['member', 'order-type', 'payment']) $(id).addEventListener('change', () => {
    if (id === 'member') $('rewards').replaceChildren();
    renderOrder();
  });
  $('member-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const name = data.get('name').trim();
    const code = data.get('code').trim().toUpperCase();
    if (!name || !/^[A-Z0-9-]{1,20}$/.test(code)) return announce('Enter a name and a valid member ID.');
    try {
      await update((next) => {
        if (next.members.some((member) => member.code === code)) throw Error('That member ID already exists.');
        next.members.push({ name, code, points: 0 });
      });
      event.target.reset();
      renderMembers();
      announce(name + ' added.');
    } catch (error) {
      announce('Member could not be saved. ' + error.message);
    }
  });
  $('save-order').addEventListener('click', async () => {
    if ($('save-order').disabled) return;
    $('save-order').disabled = true;
    $('checkout').inert = true;
    const code = $('member').value;
    const type = $('order-type').value;
    const payment = $('payment').value;
    const wantsReward = $('redeem')?.checked;
    try {
      selectedReceipt = await update((next) => {
        const member = next.members.find((entry) => entry.code === code);
        if (code && !member) throw Error('Select a valid member.');
        const order = quote(member, wantsReward, type, payment);
        if (!order.items.length) throw Error('Add at least one item.');
        if (wantsReward && !order.eligible) throw Error('That reward is no longer available.');
        const id = 'KC-' + String(next.receipts.length + 1).padStart(4, '0');
        if (member) member.points += order.earned - (order.reward ? 10 : 0);
        next.receipts.unshift({ ...order, id, member: member?.name, created: new Date().toISOString() });
        return id;
      });
      cart.clear();
      $('member').value = '';
      $('order-type').value = 'takeaway';
      $('payment').value = 'digital';
      $('rewards').replaceChildren();
      renderMembers();
      switchView('receipts');
      document.querySelector('[data-view="receipts"]').focus();
      announce('Order ' + selectedReceipt + ' saved.');
    } catch (error) {
      announce('Order could not be saved. ' + error.message);
    } finally {
      $('checkout').inert = false;
      renderOrder();
    }
  });
  $('print').addEventListener('click', () => window.print());
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey) return;
    state = load();
    renderMembers();
    renderOrder();
    renderReceipts();
  });
  renderMenu();
  renderMembers();
  renderOrder();
  renderReceipts();
}

start().catch((error) => announce('Could not start the demo. ' + error.message));

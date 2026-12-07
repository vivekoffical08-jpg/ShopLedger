'use strict';
const el = id => document.getElementById(id);
const format = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', minimumFractionDigits:0, maximumFractionDigits:2});
const money = paise => format.format(paise / 100);
const paise = input => Math.round(Number(el(input).value) * 100);
const key = name => name.trim().replace(/\s+/g, ' ').toLowerCase();
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const due = rows => sum(rows, 'bill') - sum(rows, 'paid');
const date = timestamp => new Date(timestamp).toLocaleDateString('en-IN');
let entries = [];
let db;
function notice(message) { el('notice').textContent = message; }
function preview() {
  el('previewBill').textContent = money(paise('bill'));
  el('previewPaid').textContent = money(paise('paid'));
  el('due').textContent = money(Math.max(0, paise('bill') - paise('paid')));
  el('paid').setCustomValidity(paise('paid') > paise('bill') ? 'Payment exceeds the bill.' : '');
}
function accountView() {
  const rows = entries.filter(row => row.account === el('account').value);
  const balance = due(rows);
  el('accountDetails').hidden = !rows.length;
  el('balance').textContent = money(balance);
  el('repay').hidden = balance <= 0;
  el('amount').max = balance / 100;
  el('history').replaceChildren(...rows.reverse().map(row => {
    const item = document.createElement('p');
    item.textContent = row.bill ? row.items : 'Repayment';
    const detail = document.createElement('small');
    detail.textContent = date(row.time) + ' · ' + (row.bill
      ? money(row.bill) + ' bill · ' + money(row.paid) + ' paid · ' + money(row.bill - row.paid) + ' due'
      : money(row.paid) + ' received');
    item.append(detail);
    return item;
  }));
}
function render() {
  const selected = el('account').value;
  const names = new Map(entries.map(row => [row.account, row.name]));
  const sorted = [...names].sort((a,b) => a[1].localeCompare(b[1]));
  el('names').replaceChildren(...sorted.map(([,name]) => new Option(name, name)));
  el('account').replaceChildren(...sorted.map(([id,name]) => new Option(name, id)));
  if (names.has(selected)) el('account').value = selected;
  if (!sorted.length) el('account').add(new Option('Save an order to open an account', ''));
  accountView();
  const today = entries.filter(row => date(row.time) === date(Date.now()));
  el('date').textContent = new Date().toLocaleDateString('en-IN', {dateStyle:'full'});
  el('sales').textContent = money(sum(today, 'bill'));
  el('received').textContent = money(sum(today, 'paid'));
  el('outstanding').textContent = money(due(entries));
}
function refresh() {
  if (!db) return;
  const request = db.transaction('entries').objectStore('entries').getAll();
  request.onsuccess = () => { entries = request.result; render(); };
}
function save(row, form) {
  if (!db) return notice('Device storage is unavailable. This entry could not be saved.');
  const button = form.querySelector('button');
  button.disabled = true;
  const tx = db.transaction('entries', 'readwrite');
  const ledger = tx.objectStore('entries');
  let message = 'Save failed. Please try again.';
  if (row.bill) ledger.add(row);
  else {
    const request = ledger.index('account').getAll(row.account);
    request.onsuccess = () => {
      if (row.paid > due(request.result)) {
        message = 'Payment exceeds the current balance.';
        tx.abort();
      } else ledger.add(row);
    };
  }
  tx.onabort = () => { button.disabled = false; notice(message); refresh(); };
  tx.oncomplete = () => {
    button.disabled = false;
    form.reset();
    preview();
    notice(row.bill ? 'Order saved for ' + row.name + ' · ' + money(row.bill - row.paid) + ' due on this order.' : 'Payment recorded for ' + row.name + '.');
    refresh();
  };
}
el('sale').oninput = preview;
el('sale').onsubmit = event => {
  event.preventDefault();
  const name = el('student').value.trim().replace(/\s+/g, ' ');
  const items = el('items').value.trim();
  if (!name || !items) return notice('Enter a student and order details.');
  save({name, account:key(name), items, time:Date.now(), bill:paise('bill'), paid:paise('paid')}, event.target);
};
el('repay').onsubmit = event => {
  event.preventDefault();
  const account = el('account').value;
  save({account, name:el('account').selectedOptions[0].text, time:Date.now(), bill:0, paid:paise('amount')}, event.target);
};
el('account').onchange = accountView;
function show(view) {
  document.querySelectorAll('[data-view]').forEach(button => {
    const active = button.dataset.view === view;
    el(button.dataset.view).hidden = !active;
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
  notice('');
  refresh();
}
document.querySelector('nav').onclick = event => {
  if (event.target.dataset.view) show(event.target.dataset.view);
};
show('counter');
preview();
render();
window.addEventListener('focus', refresh);
const open = indexedDB.open('shopledger-campus-canteen', 1);
open.onupgradeneeded = () => {
  const store = open.result.createObjectStore('entries', {keyPath:'id', autoIncrement:true});
  store.createIndex('account', 'account');
};
open.onsuccess = () => { db = open.result; refresh(); };
open.onerror = () => notice('Device storage is unavailable.');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
    .then(() => { el('offline').textContent = 'Ready for offline use.'; })
    .catch(() => { el('offline').textContent = 'Offline loading unavailable.'; });
}

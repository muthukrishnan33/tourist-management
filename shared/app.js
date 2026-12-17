const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
async function api(url, body) {
  const res = await fetch('/api' + url, body && { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && url !== '/auth/login') location.href = '../login/index.html';
    throw new Error(data.message);
  }
  return data;
}
const run = (fn) => fn().catch((e) => alert(e.message));
const form = $('.login-form');
if (form) form.addEventListener('submit', (e) => {
  e.preventDefault();
  run(async () => {
    const body = { email: form.querySelector('[type=email]').value, password: form.querySelector('[type=password]').value };
    if ($('#name')) {
      await api('/auth/signup', { ...body, name: $('#name').value });
      location.href = '../login/index.html';
    } else {
      const { role } = await api('/auth/login', body);
      location.href = role === 'admin' ? '../admin/admin.html' : '../home/home.html';
    }
  });
});
const list = $('.destination-container');
if (list) run(async () => {
  await api('/auth/me');
  const all = await api('/destinations');
  const show = (q = '') => {
    list.innerHTML = all.filter((d) => d.name.toLowerCase().includes(q.toLowerCase())).map((d) => `
      <div class="destination-card"><img src="${esc(d.image)}" alt="${esc(d.name)}">
      <h2>${esc(d.name.toUpperCase())}</h2><div class="package"><h4>${esc(d.duration)}</h4>
      <p>${esc(d.description)}</p><h5>${d.price}Rs <small>/Person</small></h5>
      <button data-id="${d._id}">BOOK NOW</button></div></div>`).join('') || '<p>No destinations found.</p>';
  };
  show();
  $('#searchInput').addEventListener('input', (e) => show(e.target.value));
  list.addEventListener('click', (e) => {
    if (e.target.dataset.id) location.href = `../Booking/booking.html?id=${e.target.dataset.id}`;
  });
});
if ($('#bookingForm')) run(async () => {
  await api('/auth/me');
  const id = new URLSearchParams(location.search).get('id');
  const d = (await api('/destinations')).find((x) => x._id === id);
  if (!d) return (location.href = '../home/home.html');
  const info = $('.destination-info');
  info.querySelector('img').src = d.image;
  info.querySelector('img').alt = d.name;
  info.querySelector('h1').textContent = d.name;
  info.querySelector('h3').textContent = d.duration;
  info.querySelector('p').textContent = d.description;
  const today = new Date().toISOString().slice(0, 10);
  $('#travelDate').innerHTML = d.availableDates.filter((x) => x > today).map((x) => `<option>${x}</option>`).join('');
  const count = $('#travellerCount');
  const persons = () => Math.min(500, Math.max(1, Math.floor(Number(count.value)) || 1));
  const update = () => ($('#totalPrice').textContent = '₹' + (persons() * d.price).toLocaleString('en-IN'));
  $('.price-box h1').innerHTML = `₹${d.price} <small>/ Person</small>`;
  update();
  count.oninput = update;
  count.onchange = () => { count.value = persons(); update(); };
  $('#increase').onclick = () => { count.value = Math.min(500, persons() + 1); update(); };
  $('#decrease').onclick = () => { count.value = Math.max(1, persons() - 1); update(); };
  $('#bookingForm').onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const b = await api('/bookings', { destinationId: id, travelDate: $('#travelDate').value, persons: persons() });
      location.href = `../payment/payment.html?booking=${b.bookingId}`;
    });
  };
});

// Service, Contact and About links, plus My Bookings
document.querySelectorAll('.nav-links a').forEach((a) => {
  const name = a.textContent.trim().toLowerCase();
  if (['service', 'contact', 'about'].includes(name)) a.href = `../home/info.html#${name}`;
  if (name === 'home') a.href = '../home/home.html';
});
if (list || $('#bookingForm')) {
  const mine = document.createElement('a');
  mine.href = '../home/my-bookings.html'; mine.textContent = 'My Bookings';
  $('.nav-links').append(mine);
}
if ($('#myBookings')) run(async () => {
  const rows = await api('/my/bookings');
  $('#myBookings').innerHTML = rows.map((b) => `
    <article style="background:#fff;color:#222;border-radius:14px;padding:18px;margin-bottom:14px">
    <h3>${esc(b.destinationName)}</h3><p>${esc(b.bookingId)} · ${esc(b.travelDate)} · ${b.persons} person(s) · ₹${b.totalAmount}</p>
    <p><b>Trip:</b> ${esc(b.bookingStatus)} · <b>Payment:</b> ${esc(b.paymentStatus)}</p>
    ${b.paymentStatus !== 'Unpaid' ? `<a href="../receipt/receipt.html?booking=${esc(b.bookingId)}">View receipt</a>`
      : b.bookingStatus === 'Pending' ? `<a href="../payment/payment.html?booking=${esc(b.bookingId)}">Pay now</a>` : ''}
    </article>`).join('') || '<p style="background:#fff;color:#222;padding:18px">No bookings yet.</p>';
});

// Profile circle: name, email and Log out
const profile = $('.profile');
if (profile && !form) {
  const panel = document.createElement('div');
  panel.hidden = true;
  panel.style.cssText = 'position:fixed;right:14px;top:85px;z-index:100;background:#fff;color:#222;padding:16px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);min-width:220px;max-width:calc(100vw - 28px);overflow-wrap:anywhere';
  document.body.append(panel);
  profile.style.cursor = 'pointer';
  profile.tabIndex = 0;
  profile.setAttribute('role', 'button');
  profile.setAttribute('aria-label', 'Account');
  const toggle = () => run(async () => {
    if (!panel.hidden) return (panel.hidden = true);
    const me = await api('/auth/me');
    panel.innerHTML = `<b>${esc(me.name)}</b><p style="margin:6px 0 12px">${esc(me.email)}</p><button style="padding:8px 16px;cursor:pointer">Log out</button>`;
    panel.querySelector('button').onclick = () => run(async () => {
      await api('/auth/logout', {});
      location.href = '../login/index.html';
    });
    panel.style.top = profile.getBoundingClientRect().bottom + 8 + 'px';
    panel.hidden = false;
  });
  profile.onclick = toggle;
  profile.onkeydown = (e) => { if (e.key === 'Enter') toggle(); };
  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && !profile.contains(e.target)) panel.hidden = true;
  });
}

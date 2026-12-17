let page = 1, user = '';
const filters = $('#filters');
const rupees = (n) => '₹' + n.toLocaleString('en-IN');
async function load() {
  const s = await api('/admin/stats');
  for (const k of ['total', 'booked', 'rejected', 'finished']) $('#' + k).textContent = s[k];
  $('#customerCount').textContent = s.customers;
  $('#revenue').textContent = rupees(s.revenue);
  const q = new URLSearchParams({ ...Object.fromEntries(new FormData(filters)), page, user });
  const r = await api('/admin/bookings?' + q);
  if (page > r.pages) { page = r.pages; return load(); }
  $('#bookingTable').innerHTML = r.rows.map((b) => `<tr>
    ${[b.bookingId, b.customerName, b.email, b.destinationName, b.travelDate, b.persons,
      rupees(b.totalAmount), b.paymentStatus, b.bookingStatus].map((v) => `<td>${esc(v)}</td>`).join('')}
    <td><select data-id="${esc(b.bookingId)}" aria-label="Change status"><option value="">Change…</option>
    <option>Booked</option><option>Rejected</option><option>Trip Finished</option></select></td></tr>`).join('')
    || '<tr><td colspan="10">No bookings found.</td></tr>';
  $('#pageInfo').textContent = `Page ${r.page} of ${r.pages}`;
  $('#prev').disabled = page <= 1;
  $('#next').disabled = page >= r.pages;
}
run(async () => {
  if ((await api('/auth/me')).role !== 'admin') return (location.href = '../login/index.html');
  await load();
  const people = await api('/admin/customers');
  $('#customerTable').innerHTML = people.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.email)}</td>
    <td>${new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
    <td><button data-user="${c._id}">View bookings</button></td></tr>`).join('');
});
filters.onsubmit = (e) => { e.preventDefault(); page = 1; run(load); };
filters.onreset = () => setTimeout(() => { page = 1; user = ''; run(load); });
$('#prev').onclick = () => { page--; run(load); };
$('#next').onclick = () => { page++; run(load); };
$('#customerTable').onclick = (e) => {
  if (!e.target.dataset.user) return;
  user = e.target.dataset.user; page = 1;
  run(load);
  location.hash = 'bookings';
};
$('#bookingTable').onchange = (e) => {
  const { id } = e.target.dataset, status = e.target.value;
  if (!status || (status === 'Rejected' && !confirm(`Reject booking ${id}?`))) return (e.target.value = '');
  run(async () => { try { await api(`/admin/bookings/${id}/status`, { status }); } finally { await load(); } });
};
$('#logout').onclick = (e) => {
  e.preventDefault();
  run(async () => { await api('/auth/logout', {}); location.href = '../login/index.html'; });
};

// Places: add and edit destination cards
const placeForm = $('#placeForm');
let places = [], editing = '', picture = '';
async function loadPlaces() {
  places = await api('/destinations');
  $('#placeTable').innerHTML = places.map((d) => `<tr>
    <td><img src="${esc(d.image)}" alt="" style="width:70px;height:50px;object-fit:cover"></td>
    <td>${esc(d.name)}</td><td>${rupees(d.price)}</td><td>${esc(d.duration)}</td>
    <td><button data-edit="${d._id}">Edit</button></td></tr>`).join('');
}
run(loadPlaces);
// Travel dates: picked from a calendar, shown as removable buttons
const datesField = placeForm.elements.dates;
datesField.hidden = true;
datesField.required = false;
const dateBox = document.createElement('div');
dateBox.innerHTML = '<label>Travel dates (pick one or more) <input type="date" id="pickDate"></label><div id="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"></div>';
datesField.before(dateBox);
$('#pickDate').min = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const chosen = () => datesField.value.split(/[\s,]+/).filter(Boolean);
function showDates(dates = chosen()) {
  datesField.value = [...new Set(dates)].sort().join(', ');
  $('#chips').innerHTML = chosen().map((d) =>
    `<button type="button" data-date="${esc(d)}" title="Remove">${esc(d)} ✕</button>`).join('') || 'No dates selected.';
}
$('#pickDate').onchange = (e) => {
  if (e.target.value && e.target.value >= e.target.min) showDates([...chosen(), e.target.value]);
  e.target.value = '';
};
$('#chips').onclick = (e) => {
  if (e.target.dataset.date) showDates(chosen().filter((d) => d !== e.target.dataset.date));
};
showDates();
placeForm.onreset = () => {
  editing = picture = '';
  $('#savePlace').textContent = 'Add place';
  setTimeout(() => showDates());
};
$('#imageFile').onchange = (e) => {
  const file = e.target.files[0];
  picture = '';
  if (!file) return;
  if (file.size > 1024 * 1024) { e.target.value = ''; return alert('Choose a picture under 1 MB.'); }
  const reader = new FileReader();
  reader.onload = () => (picture = reader.result);
  reader.readAsDataURL(file);
};
$('#placeTable').onclick = (e) => {
  const d = places.find((p) => p._id === e.target.dataset.edit);
  if (!d) return;
  placeForm.reset();
  editing = d._id;
  for (const k of ['name', 'description', 'duration', 'price']) placeForm.elements[k].value = d[k];
  // An uploaded picture is kept unless a new link or file is given
  if (d.image.startsWith('data:')) picture = d.image;
  else placeForm.elements.image.value = d.image;
  setTimeout(() => showDates(d.availableDates));
  $('#savePlace').textContent = 'Save changes';
  placeForm.scrollIntoView();
};
placeForm.onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const data = Object.fromEntries(new FormData(placeForm));
    data.image = picture || data.image;
    await api('/admin/destinations' + (editing ? '/' + editing : ''), data);
    placeForm.reset();
    await loadPlaces();
    alert('Place saved.');
  });
};

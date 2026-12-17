const bid = new URLSearchParams(location.search).get('booking');
const money = (n) => '₹' + n.toLocaleString('en-IN');
const people = (n) => `${n} ${n > 1 ? 'Persons' : 'Person'}`;
const day = (s) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const receiptUrl = `../receipt/receipt.html?booking=${encodeURIComponent(bid)}`;
function goHome() { location.href = '../home/home.html'; }
function downloadReceipt() { location.href = `/api/bookings/${encodeURIComponent(bid)}/receipt.pdf`; }
const fields = {
  UPI: '<input id="pd" placeholder="Test UPI ID, e.g. name@upi" pattern="[\\w.\\-]+@[A-Za-z]+" required>',
  Card: '<input id="pd" placeholder="Test card: 16 digits (never a real one)" pattern="\\d{16}" inputmode="numeric" required>',
  'Net Banking': '<select id="pd" required><option value="">Select bank</option><option>SBI</option><option>HDFC</option><option>ICICI</option></select>',
  Wallet: '<select id="pd" required><option value="">Select wallet</option><option>Paytm</option><option>Amazon Pay</option></select>'
};
run(async () => {
  if (!bid) return goHome();
  const { booking: b, payment: p } = await api(`/bookings/${encodeURIComponent(bid)}`);
  const d = b.destination;
  if ($('#payNow')) {
    if (p) return location.replace(receiptUrl);
    const box = $('.booking-summary');
    box.querySelector('img').src = d.image;
    box.querySelector('img').alt = b.destinationName;
    box.querySelector('h3').textContent = b.destinationName;
    box.querySelector('.trip-duration').textContent = d.duration;
    const rows = box.querySelectorAll('.summary-row span:last-child');
    [day(b.travelDate), people(b.persons), money(b.pricePerPerson)].forEach((v, i) => (rows[i].textContent = v));
    box.querySelector('.total-row span:last-child').textContent = money(b.totalAmount);
    $('#payNow').textContent = `Simulate Payment ${money(b.totalAmount)}`;
    const form = document.createElement('form');
    form.style.marginTop = '16px';
    $('.payment-methods').append(form);
    const method = () => $('[name=payment]:checked').value;
    const show = () => {
      form.innerHTML = '<p><b>Demo mode:</b> no money is taken. Do not enter real details.</p>' + fields[method()];
      $('#pd').style.cssText = 'width:100%;padding:12px;margin-top:8px;box-sizing:border-box';
    };
    show();
    document.querySelectorAll('[name=payment]').forEach((r) => (r.onchange = show));
    form.onsubmit = (e) => { e.preventDefault(); $('#payNow').click(); };
    $('#payNow').onclick = () => form.reportValidity() && run(async () => {
      $('#payNow').disabled = true;
      try { await api(`/bookings/${b.bookingId}/pay`, { method: method() }); location.replace(receiptUrl); }
      finally { $('#payNow').disabled = false; }
    });
  } else {
    if (!p) return location.replace(`../payment/payment.html?booking=${b.bookingId}`);
    $('.success-header h1').textContent = 'Demo Payment Successful';
    $('.success-header p').textContent = 'Simulated payment: no money was collected.';
    $('.status').textContent = `BOOKING ${b.bookingStatus.toUpperCase()}`;
    $('.booking-id h3').textContent = b.bookingId;
    const box = $('.destination');
    box.querySelector('img').src = d.image;
    box.querySelector('img').alt = b.destinationName;
    box.querySelector('h3').textContent = b.destinationName;
    const lines = box.querySelectorAll('p');
    lines[0].textContent = d.duration;
    lines[1].textContent = people(b.persons);
    const values = document.querySelectorAll('.detail-item strong');
    [b.destinationName, day(b.travelDate), people(b.persons), d.duration, p.paymentId, p.method, b.paymentStatus]
      .forEach((v, i) => (values[i].textContent = v));
    for (const [k, v] of [['Customer Name', b.customerName], ['Email', b.email]]) {
      const item = values[0].parentElement.cloneNode(true);
      item.querySelector('span').textContent = k;
      item.querySelector('strong').textContent = v;
      values[0].closest('.details').append(item);
    }
    $('.amount-section h2').textContent = money(b.totalAmount);
  }
});

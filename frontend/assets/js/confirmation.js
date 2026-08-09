async function loadConfirmation() {
  const ref = qs('ref');
  const root = document.getElementById('confirmation-root');
  if (!ref) { root.innerHTML = '<div class="empty-state">No booking reference provided.</div>'; return; }
  try {
    const b = await BookingsAPI.getByRef(ref);
    document.getElementById('conf-ref').textContent = b.booking_ref;
    document.getElementById('conf-hotel').textContent = `${b.hotel_name}, ${b.city}`;
    document.getElementById('conf-checkin').textContent = new Date(b.check_in).toLocaleDateString();
    document.getElementById('conf-checkout').textContent = new Date(b.check_out).toLocaleDateString();
    document.getElementById('conf-guests').textContent = b.guests;
    document.getElementById('conf-total').textContent = money(b.total_amount);
    const user = Auth.getUser();
    document.getElementById('conf-email').textContent = user ? user.email : 'your registered email';
  } catch (err) {
    root.innerHTML = `<div class="empty-state">Could not load booking. (${err.message})</div>`;
  }
}
document.addEventListener('DOMContentLoaded', loadConfirmation);

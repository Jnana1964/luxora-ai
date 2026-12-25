function showTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('signup-form').style.display = tab === 'signup' ? 'block' : 'none';
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('tab-login').addEventListener('click', () => showTab('login'));
  document.getElementById('tab-signup').addEventListener('click', () => showTab('signup'));

  if (Auth.nextPage().startsWith('booking.html')) {
    document.querySelector('.auth-card h3 + p').textContent = 'Log in or sign up to finish your booking. Your details are saved.';
  }

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';
    try {
      const { token, user } = await AuthAPI.login({ email, password });
      Auth.setSession(token, user);
      window.location.href = Auth.nextPage();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const full_name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const travel_style = document.getElementById('signup-style').value;
    const errEl = document.getElementById('signup-error');
    errEl.textContent = '';
    try {
      const { token, user } = await AuthAPI.register({ full_name, email, password, travel_style });
      Auth.setSession(token, user);
      window.location.href = Auth.nextPage();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
});
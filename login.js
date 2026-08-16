import { api } from '../api.js';
import { setCurrentUser } from '../state.js';
import { navigate } from '../router.js';

export function renderLogin() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="auth-page">
      <form class="auth-form" id="login-form" novalidate>
        <h1>Log in</h1>
        <label>
          Username or email
          <input type="text" name="identifier" autocomplete="username" required />
        </label>
        <label>
          Password
          <input type="password" name="password" autocomplete="current-password" required />
        </label>
        <p class="form-error" id="login-error" hidden></p>
        <button type="submit" class="btn btn-primary btn-block">Log in</button>
        <p class="auth-switch">No account yet? <a href="/signup" data-link>Sign up</a></p>
      </form>
    </div>
  `;

  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('login-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const identifier = form.identifier.value.trim();
    const password = form.password.value;
    if (!identifier || !password) {
      errorEl.textContent = 'Please fill in both fields.';
      errorEl.hidden = false;
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { user } = await api.post('/auth/login', { identifier, password });
      setCurrentUser(user);
      navigate('/');
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
      submitBtn.disabled = false;
    }
  });
}

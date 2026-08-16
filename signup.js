import { api } from '../api.js';
import { setCurrentUser } from '../state.js';
import { navigate } from '../router.js';

export function renderSignup() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="auth-page">
      <form class="auth-form" id="signup-form" novalidate>
        <h1>Create your account</h1>
        <label>
          Username
          <input type="text" name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[a-zA-Z0-9_]+" />
        </label>
        <p class="field-hint">3-20 characters: letters, numbers, underscores only.</p>
        <label>
          Email
          <input type="email" name="email" autocomplete="email" required />
        </label>
        <label>
          Password
          <input type="password" name="password" autocomplete="new-password" required minlength="6" />
        </label>
        <p class="field-hint">At least 6 characters.</p>
        <p class="form-error" id="signup-error" hidden></p>
        <button type="submit" class="btn btn-primary btn-block">Sign up</button>
        <p class="auth-switch">Already have an account? <a href="/login" data-link>Log in</a></p>
      </form>
    </div>
  `;

  const form = document.getElementById('signup-form');
  const errorEl = document.getElementById('signup-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const username = form.username.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;

    const clientError = validateSignup(username, email, password);
    if (clientError) {
      errorEl.textContent = clientError;
      errorEl.hidden = false;
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { user } = await api.post('/auth/signup', { username, email, password });
      setCurrentUser(user);
      navigate('/');
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
      submitBtn.disabled = false;
    }
  });
}

function validateSignup(username, email, password) {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return 'Username must be 3-20 characters: letters, numbers, underscores only.';
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return 'Please enter a valid email address.';
  }
  if (password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

import { state, setCurrentUser } from '../state.js';
import { api } from '../api.js';
import { navigate } from '../router.js';
import { escapeHTML } from '../utils.js';

export function renderNavbar() {
  const el = document.getElementById('navbar');
  const { currentUser } = state;

  el.innerHTML = `
    <nav class="navbar">
      <a href="/" data-link class="navbar-brand">Mini Social</a>
      <div class="navbar-links">
        ${
          currentUser
            ? `
              <a href="/" data-link>Feed</a>
              <a href="/profile/${encodeURIComponent(currentUser.username)}" data-link>${escapeHTML(currentUser.username)}</a>
              <button type="button" id="logout-btn" class="btn-link">Log out</button>
            `
            : `
              <a href="/login" data-link>Log in</a>
              <a href="/signup" data-link class="btn btn-primary btn-sm">Sign up</a>
            `
        }
      </div>
    </nav>
  `;

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      try {
        await api.post('/auth/logout');
      } catch {
        // even if the request fails, clear local state so the UI doesn't get stuck
      }
      setCurrentUser(null);
      navigate('/login');
    });
  }
}

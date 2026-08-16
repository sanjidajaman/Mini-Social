import { api } from './api.js';
import { state, setCurrentUser, subscribe } from './state.js';
import { registerRoute, handleRoute, navigate } from './router.js';
import { renderNavbar } from './components/navbar.js';
import { renderLogin } from './views/login.js';
import { renderSignup } from './views/signup.js';
import { renderFeed } from './views/feed.js';
import { renderProfile } from './views/profile.js';
import { renderPost } from './views/post.js';

// Wraps a view so it only renders for a logged-in user, otherwise bounces
// to /login. The real enforcement is server-side (401s) - this is just UX.
function requireAuth(render) {
  return (params) => {
    if (!state.currentUser) {
      navigate('/login', { replace: true });
      return;
    }
    render(params);
  };
}

// Wraps a view so an already-logged-in user skips past login/signup.
function requireGuest(render) {
  return (params) => {
    if (state.currentUser) {
      navigate('/', { replace: true });
      return;
    }
    render(params);
  };
}

registerRoute('/', requireAuth(renderFeed));
registerRoute('/feed', requireAuth(renderFeed));
registerRoute('/login', requireGuest(renderLogin));
registerRoute('/signup', requireGuest(renderSignup));
registerRoute('/profile/:username', renderProfile);
registerRoute('/post/:id', renderPost);

subscribe(() => renderNavbar());

async function init() {
  try {
    const { user } = await api.get('/auth/me');
    setCurrentUser(user);
  } catch {
    setCurrentUser(null);
  }
  renderNavbar();
  handleRoute();
}

init();

const routes = [];

// path like '/profile/:username' -> matches '/profile/alice' with params {username: 'alice'}
export function registerRoute(path, render) {
  const paramNames = [];
  const regexSource = path.replace(/:[a-zA-Z]+/g, (match) => {
    paramNames.push(match.slice(1));
    return '([^/]+)';
  });
  routes.push({ pattern: new RegExp(`^${regexSource}$`), paramNames, render });
}

export function navigate(path, { replace = false } = {}) {
  if (window.location.pathname === path && !replace) {
    // already there - just re-render (e.g. re-fetching a profile after an edit)
    handleRoute();
    return;
  }
  if (replace) {
    history.replaceState({}, '', path);
  } else {
    history.pushState({}, '', path);
  }
  handleRoute();
}

export function handleRoute() {
  const path = window.location.pathname;
  for (const route of routes) {
    const match = path.match(route.pattern);
    if (match) {
      const params = {};
      route.paramNames.forEach((name, i) => {
        params[name] = decodeURIComponent(match[i + 1]);
      });
      window.scrollTo(0, 0);
      route.render(params);
      return;
    }
  }
  renderNotFound();
}

function renderNotFound() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="empty-state">
      <h2>Page not found</h2>
      <p>That page doesn't exist.</p>
      <p><a href="/" data-link>Back to feed</a></p>
    </div>
  `;
}

// Intercepts clicks on any <a data-link href="..."> for SPA navigation
// instead of a full page reload.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-link]');
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let modified clicks open in new tab etc.
  e.preventDefault();
  navigate(link.getAttribute('href'));
});

window.addEventListener('popstate', handleRoute);

const listeners = new Set();

export const state = {
  currentUser: null, // { id, username, bio, avatarUrl, createdAt } once logged in
};

export function setCurrentUser(user) {
  state.currentUser = user || null;
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

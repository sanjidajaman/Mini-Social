import { api } from '../api.js';
import { state, setCurrentUser } from '../state.js';
import { navigate } from '../router.js';
import { renderPostCard } from '../components/postCard.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, defaultAvatar } from '../utils.js';

let profilePage = 1;

export async function renderProfile({ username }) {
  const app = document.getElementById('app');
  app.innerHTML = '<div class="profile-page"><p class="text-muted">Loading profile...</p></div>';

  let user;
  try {
    const res = await api.get(`/users/${encodeURIComponent(username)}`);
    user = res.user;
  } catch (err) {
    app.innerHTML = `
      <div class="empty-state">
        <h2>User not found</h2>
        <p>There's no profile at @${escapeHTML(username)}.</p>
        <p><a href="/" data-link>Back to feed</a></p>
      </div>
    `;
    return;
  }

  renderShell(user);
  profilePage = 1;
  loadProfilePosts(user.username, 1, true);
}

function renderShell(user) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="profile-page">
      <div class="profile-header">
        <img src="${escapeHTML(defaultAvatar(user.avatarUrl))}" alt="" class="avatar avatar-lg" />
        <div class="profile-info">
          <h1>${escapeHTML(user.username)}</h1>
          <p class="profile-bio">${user.bio ? escapeHTML(user.bio) : '<span class="text-muted">No bio yet.</span>'}</p>
          <div class="profile-stats">
            <span><strong>${user.postsCount}</strong> posts</span>
            <span><strong>${user.followersCount}</strong> followers</span>
            <span><strong>${user.followingCount}</strong> following</span>
          </div>
        </div>
        <div class="profile-actions" id="profile-actions"></div>
      </div>
      <div id="edit-profile-container"></div>
      <h2 class="section-title">Posts</h2>
      <div id="profile-post-list" class="post-list"></div>
      <p class="feed-loading" id="profile-loading" hidden>Loading...</p>
      <button type="button" id="profile-load-more" class="btn btn-secondary btn-block" hidden>Load more</button>
    </div>
  `;

  renderActions(user);
}

function renderActions(user) {
  const actionsEl = document.getElementById('profile-actions');

  if (user.isMe) {
    actionsEl.innerHTML = `<button type="button" id="edit-profile-btn" class="btn btn-secondary">Edit profile</button>`;
    document.getElementById('edit-profile-btn').addEventListener('click', () => toggleEditForm(user));
    return;
  }

  if (!state.currentUser) {
    actionsEl.innerHTML = '';
    return;
  }

  actionsEl.innerHTML = `
    <button type="button" id="follow-btn" class="btn ${user.isFollowedByMe ? 'btn-secondary' : 'btn-primary'}">
      ${user.isFollowedByMe ? 'Unfollow' : 'Follow'}
    </button>
  `;

  document.getElementById('follow-btn').addEventListener('click', async () => {
    const btn = document.getElementById('follow-btn');
    btn.disabled = true;
    try {
      const method = user.isFollowedByMe ? 'del' : 'post';
      await api[method](`/users/${encodeURIComponent(user.username)}/follow`);
      user.isFollowedByMe = !user.isFollowedByMe;
      user.followersCount += user.isFollowedByMe ? 1 : -1;

      btn.textContent = user.isFollowedByMe ? 'Unfollow' : 'Follow';
      btn.className = `btn ${user.isFollowedByMe ? 'btn-secondary' : 'btn-primary'}`;
      document.querySelector('.profile-stats').innerHTML = `
        <span><strong>${user.postsCount}</strong> posts</span>
        <span><strong>${user.followersCount}</strong> followers</span>
        <span><strong>${user.followingCount}</strong> following</span>
      `;
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

function toggleEditForm(user) {
  const container = document.getElementById('edit-profile-container');
  if (container.innerHTML.trim()) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <form id="edit-profile-form" class="edit-profile-form" novalidate>
      <label>
        Username
        <input type="text" name="username" value="${escapeHTML(user.username)}" minlength="3" maxlength="20" pattern="[a-zA-Z0-9_]+" required />
      </label>
      <label>
        Bio
        <textarea name="bio" maxlength="160" placeholder="Tell people a little about yourself">${escapeHTML(user.bio)}</textarea>
      </label>
      <label class="file-input-label">
        📷 Change avatar
        <input type="file" name="avatar" accept="image/*" />
      </label>
      <p class="form-error" id="edit-profile-error" hidden></p>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary btn-sm">Save changes</button>
        <button type="button" class="btn btn-secondary btn-sm" id="cancel-edit-profile">Cancel</button>
      </div>
    </form>
  `;

  document.getElementById('cancel-edit-profile').addEventListener('click', () => {
    container.innerHTML = '';
  });

  document.getElementById('edit-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const errorEl = document.getElementById('edit-profile-error');
    errorEl.hidden = true;

    const username = form.username.value.trim();
    const bio = form.bio.value.trim();
    const avatarFile = form.avatar.files[0];

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      errorEl.textContent = 'Username must be 3-20 characters: letters, numbers, underscores only.';
      errorEl.hidden = false;
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { user: updated } = await api.put('/users/me', { username, bio });
      let finalUser = updated;

      if (avatarFile) {
        const formData = new FormData();
        formData.append('avatar', avatarFile);
        const avatarRes = await api.post('/users/me/avatar', formData);
        finalUser = avatarRes.user;
      }

      if (state.currentUser && state.currentUser.id === finalUser.id) {
        setCurrentUser(finalUser);
      }

      showToast('Profile updated', 'success');
      // Re-render at the (possibly new) username - handles the case where
      // the username itself changed as part of this edit.
      navigate(`/profile/${encodeURIComponent(finalUser.username)}`, { replace: true });
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
      submitBtn.disabled = false;
    }
  });
}

async function loadProfilePosts(username, page, replace) {
  const list = document.getElementById('profile-post-list');
  const loadingEl = document.getElementById('profile-loading');
  const loadMoreBtn = document.getElementById('profile-load-more');
  if (!list) return;

  loadingEl.hidden = false;
  loadMoreBtn.hidden = true;

  try {
    const { posts } = await api.get(`/users/${encodeURIComponent(username)}/posts?page=${page}&limit=10`);
    profilePage = page;

    if (replace) list.innerHTML = '';

    if (posts.length === 0 && page === 1) {
      list.innerHTML = '<p class="empty-state">No posts yet.</p>';
    } else {
      posts.forEach((post) => list.appendChild(renderPostCard(post)));
    }

    loadMoreBtn.hidden = posts.length < 10;
    loadMoreBtn.onclick = () => loadProfilePosts(username, profilePage + 1, false);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loadingEl.hidden = true;
  }
}

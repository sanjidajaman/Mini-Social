import { api } from '../api.js';
import { state } from '../state.js';
import { renderPostCard } from '../components/postCard.js';
import { showToast } from '../components/toast.js';
import { escapeHTML } from '../utils.js';

let currentPage = 1;

export async function renderFeed() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="feed-page">
      <form id="composer-form" class="composer" novalidate>
        <textarea name="text" placeholder="What's on your mind, ${escapeHTML(state.currentUser.username)}?" maxlength="2000" required></textarea>
        <div class="composer-footer">
          <label class="file-input-label">
            📷 <input type="file" name="image" accept="image/*" />
          </label>
          <button type="submit" class="btn btn-primary">Post</button>
        </div>
        <p class="form-error" id="composer-error" hidden></p>
      </form>
      <p id="feed-banner" class="feed-banner" hidden></p>
      <div id="post-list" class="post-list"></div>
      <p class="feed-loading" id="feed-loading">Loading...</p>
      <button type="button" id="load-more-btn" class="btn btn-secondary btn-block" hidden>Load more</button>
    </div>
  `;

  setupComposer();
  currentPage = 1;
  await loadPosts(1, true);

  document.getElementById('load-more-btn').addEventListener('click', () => {
    loadPosts(currentPage + 1, false);
  });
}

function setupComposer() {
  const form = document.getElementById('composer-form');
  const errorEl = document.getElementById('composer-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const text = form.text.value.trim();
    if (!text) {
      errorEl.textContent = 'Write something before posting.';
      errorEl.hidden = false;
      return;
    }

    const formData = new FormData();
    formData.append('text', text);
    if (form.image.files[0]) formData.append('image', form.image.files[0]);

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { post } = await api.post('/posts', formData);
      const list = document.getElementById('post-list');
      const emptyMsg = list.querySelector('.empty-state');
      if (emptyMsg) emptyMsg.remove();
      list.prepend(renderPostCard(post));
      form.reset();
      showToast('Posted!', 'success');
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

async function loadPosts(page, replace) {
  const loadingEl = document.getElementById('feed-loading');
  const loadMoreBtn = document.getElementById('load-more-btn');
  loadingEl.hidden = false;
  loadMoreBtn.hidden = true;

  try {
    const { posts, isFollowingFeed } = await api.get(`/posts/feed?page=${page}&limit=10`);
    currentPage = page;

    const banner = document.getElementById('feed-banner');
    if (!isFollowingFeed) {
      banner.textContent = "You're not following anyone yet, so here's what everyone's posting. Follow people to make this feed yours.";
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }

    const list = document.getElementById('post-list');
    if (replace) list.innerHTML = '';

    if (posts.length === 0 && page === 1) {
      list.innerHTML = '<p class="empty-state">No posts yet. Be the first to share something!</p>';
    } else {
      posts.forEach((post) => list.appendChild(renderPostCard(post)));
    }

    loadMoreBtn.hidden = posts.length < 10;
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loadingEl.hidden = true;
  }
}

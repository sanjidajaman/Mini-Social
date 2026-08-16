import { state } from '../state.js';
import { api } from '../api.js';
import { navigate } from '../router.js';
import { escapeHTML, formatRelativeTime, defaultAvatar } from '../utils.js';
import { showToast } from './toast.js';

// options.onDelete(postId) is called after a successful delete, so the
// calling view can react (e.g. redirect away from a single-post page).
export function renderPostCard(post, options = {}) {
  const postId = post.id;
  const isOwner = !!(state.currentUser && post.author && state.currentUser.id === post.author.id);

  const card = document.createElement('article');
  card.className = 'post-card';
  card.dataset.postId = postId;

  const bodyHTML = renderBodyHTML(post);

  card.innerHTML = `
    <div class="post-header">
      <a href="/profile/${encodeURIComponent(post.author.username)}" data-link class="post-author">
        <img src="${escapeHTML(defaultAvatar(post.author.avatarUrl))}" alt="" class="avatar avatar-sm" />
        <span>${escapeHTML(post.author.username)}</span>
      </a>
      <span class="post-time">${formatRelativeTime(post.createdAt)}</span>
      ${
        isOwner
          ? `<div class="post-owner-actions">
              <button type="button" class="icon-btn edit-post-btn" title="Edit post" aria-label="Edit post">✏️</button>
              <button type="button" class="icon-btn delete-post-btn" title="Delete post" aria-label="Delete post">🗑️</button>
            </div>`
          : ''
      }
    </div>
    <div class="post-body">${bodyHTML}</div>
    <div class="post-footer">
      <button type="button" class="like-btn ${post.isLikedByMe ? 'liked' : ''}" aria-pressed="${!!post.isLikedByMe}">
        <span class="like-icon">${post.isLikedByMe ? '❤️' : '🤍'}</span>
        <span class="like-count">${post.likesCount}</span>
      </button>
      <a href="/post/${postId}" data-link class="comment-link">
        💬 <span class="comment-count">${post.commentsCount}</span>
      </a>
    </div>
  `;

  wireLikeButton(card, post);
  wireBodyNavigation(card, postId);
  if (isOwner) {
    wireEditButton(card, post);
    wireDeleteButton(card, post, options);
  }

  return card;
}

function renderBodyHTML(post) {
  return `
    <p class="post-text">${escapeHTML(post.text)}</p>
    ${post.imageUrl ? `<img src="${escapeHTML(post.imageUrl)}" alt="" class="post-image" />` : ''}
  `;
}

function wireBodyNavigation(card, postId) {
  card.querySelector('.post-body').addEventListener('click', (e) => {
    // don't hijack clicks on the edit form's own controls
    if (e.target.closest('form')) return;
    navigate(`/post/${postId}`);
  });
}

function wireLikeButton(card, post) {
  const likeBtn = card.querySelector('.like-btn');
  likeBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!state.currentUser) {
      navigate('/login');
      return;
    }
    likeBtn.disabled = true;
    try {
      const method = post.isLikedByMe ? 'del' : 'post';
      const result = await api[method](`/posts/${post.id}/like`);
      post.isLikedByMe = result.isLikedByMe;
      post.likesCount = result.likesCount;
      likeBtn.classList.toggle('liked', post.isLikedByMe);
      likeBtn.setAttribute('aria-pressed', String(post.isLikedByMe));
      likeBtn.querySelector('.like-icon').textContent = post.isLikedByMe ? '❤️' : '🤍';
      likeBtn.querySelector('.like-count').textContent = post.likesCount;
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      likeBtn.disabled = false;
    }
  });
}

function wireDeleteButton(card, post, options) {
  const deleteBtn = card.querySelector('.delete-post-btn');
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!confirm('Delete this post? This cannot be undone.')) return;
    deleteBtn.disabled = true;
    try {
      await api.del(`/posts/${post.id}`);
      card.remove();
      showToast('Post deleted', 'success');
      if (options.onDelete) options.onDelete(post.id);
    } catch (err) {
      showToast(err.message, 'error');
      deleteBtn.disabled = false;
    }
  });
}

function wireEditButton(card, post) {
  const editBtn = card.querySelector('.edit-post-btn');
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openEditForm(card, post);
  });
}

function openEditForm(card, post) {
  const bodyEl = card.querySelector('.post-body');
  const originalHTML = bodyEl.innerHTML;

  bodyEl.innerHTML = `
    <form class="edit-post-form">
      <textarea maxlength="2000" required>${escapeHTML(post.text)}</textarea>
      <label class="file-input-label">
        📷 Replace image (optional)
        <input type="file" accept="image/*" />
      </label>
      <p class="form-error edit-post-error" hidden></p>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary btn-sm">Save</button>
        <button type="button" class="btn btn-secondary btn-sm cancel-edit-btn">Cancel</button>
      </div>
    </form>
  `;

  const form = bodyEl.querySelector('.edit-post-form');
  const textarea = form.querySelector('textarea');
  const fileInput = form.querySelector('input[type="file"]');
  const errorEl = form.querySelector('.edit-post-error');

  form.querySelector('.cancel-edit-btn').addEventListener('click', () => {
    bodyEl.innerHTML = originalHTML;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newText = textarea.value.trim();
    if (!newText) return;

    const formData = new FormData();
    formData.append('text', newText);
    if (fileInput.files[0]) formData.append('image', fileInput.files[0]);

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { post: updated } = await api.put(`/posts/${post.id}`, formData);
      post.text = updated.text;
      post.imageUrl = updated.imageUrl;
      bodyEl.innerHTML = renderBodyHTML(post);
      // no need to re-wire navigation: the click listener lives on bodyEl
      // itself, which wasn't replaced, only its innerHTML was
      showToast('Post updated', 'success');
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
      submitBtn.disabled = false;
    }
  });
}

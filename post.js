import { api } from '../api.js';
import { state } from '../state.js';
import { renderPostCard } from '../components/postCard.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatRelativeTime, defaultAvatar } from '../utils.js';
import { navigate } from '../router.js';

export async function renderPost({ id }) {
  const app = document.getElementById('app');
  app.innerHTML = '<div class="post-page"><p class="text-muted">Loading post...</p></div>';

  let post;
  try {
    const res = await api.get(`/posts/${id}`);
    post = res.post;
  } catch (err) {
    app.innerHTML = `
      <div class="empty-state">
        <h2>Post not found</h2>
        <p>It may have been deleted.</p>
        <p><a href="/" data-link>Back to feed</a></p>
      </div>
    `;
    return;
  }

  app.innerHTML = `
    <div class="post-page">
      <a href="/" data-link class="back-link">&larr; Back to feed</a>
      <div id="single-post-container"></div>
      <h2 class="section-title">Comments</h2>
      ${
        state.currentUser
          ? `
            <form id="comment-form" class="comment-form" novalidate>
              <textarea name="text" placeholder="Add a comment..." maxlength="500" required></textarea>
              <button type="submit" class="btn btn-primary btn-sm">Comment</button>
            </form>
            <p class="form-error" id="comment-error" hidden></p>
          `
          : `<p class="text-muted"><a href="/login" data-link>Log in</a> to leave a comment.</p>`
      }
      <div id="comment-list" class="comment-list"><p class="text-muted">Loading comments...</p></div>
    </div>
  `;

  document.getElementById('single-post-container').appendChild(
    renderPostCard(post, { onDelete: () => navigate('/') })
  );

  if (state.currentUser) {
    setupCommentForm(id);
  }

  loadComments(id);
}

function setupCommentForm(postId) {
  const form = document.getElementById('comment-form');
  const errorEl = document.getElementById('comment-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const text = form.text.value.trim();
    if (!text) {
      errorEl.textContent = 'Comment cannot be empty.';
      errorEl.hidden = false;
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const { comment } = await api.post(`/posts/${postId}/comments`, { text });
      const list = document.getElementById('comment-list');
      const emptyMsg = list.querySelector('.empty-state, .text-muted');
      if (emptyMsg) emptyMsg.remove();
      list.appendChild(renderComment(comment));
      form.reset();
      bumpCommentCount(1);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

function bumpCommentCount(delta) {
  const countEl = document.querySelector('.comment-count');
  if (countEl) countEl.textContent = Math.max(0, parseInt(countEl.textContent, 10) + delta);
}

async function loadComments(postId) {
  const list = document.getElementById('comment-list');
  try {
    const { comments } = await api.get(`/posts/${postId}/comments?limit=50`);
    if (!list) return; // user may have navigated away while this was loading

    if (comments.length === 0) {
      list.innerHTML = '<p class="empty-state">No comments yet. Say something!</p>';
      return;
    }
    list.innerHTML = '';
    comments.forEach((comment) => list.appendChild(renderComment(comment)));
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderComment(comment) {
  const isOwner = !!(state.currentUser && state.currentUser.id === comment.author.id);
  const el = document.createElement('div');
  el.className = 'comment';

  el.innerHTML = `
    <img src="${escapeHTML(defaultAvatar(comment.author.avatarUrl))}" alt="" class="avatar avatar-xs" />
    <div class="comment-body">
      <a href="/profile/${encodeURIComponent(comment.author.username)}" data-link class="comment-author">${escapeHTML(comment.author.username)}</a>
      <span class="comment-time">${formatRelativeTime(comment.createdAt)}</span>
      <p class="comment-text">${escapeHTML(comment.text)}</p>
    </div>
    ${isOwner ? '<button type="button" class="icon-btn delete-comment-btn" title="Delete comment" aria-label="Delete comment">🗑️</button>' : ''}
  `;

  if (isOwner) {
    el.querySelector('.delete-comment-btn').addEventListener('click', async () => {
      if (!confirm('Delete this comment?')) return;
      try {
        await api.del(`/comments/${comment.id}`);
        el.remove();
        bumpCommentCount(-1);
        const list = document.getElementById('comment-list');
        if (list && !list.children.length) {
          list.innerHTML = '<p class="empty-state">No comments yet. Say something!</p>';
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  return el;
}

(function () {
  'use strict';

  var loginSection = document.getElementById('loginSection');
  var dashboardSection = document.getElementById('dashboardSection');
  var loginForm = document.getElementById('loginForm');
  var loginError = document.getElementById('loginError');
  var logoutBtn = document.getElementById('logoutBtn');
  var uploadForm = document.getElementById('uploadForm');
  var uploadError = document.getElementById('uploadError');
  var uploadSuccess = document.getElementById('uploadSuccess');
  var galleryGrid = document.getElementById('galleryGrid');
  var galleryStatus = document.getElementById('galleryStatus');
  var imageCount = document.getElementById('imageCount');

  function showError(el, message) {
    el.textContent = message;
    el.hidden = false;
  }

  function hideError(el) {
    el.hidden = true;
    el.textContent = '';
  }

  function showSuccess(el, message) {
    el.textContent = message;
    el.hidden = false;
  }

  function hideSuccess(el) {
    el.hidden = true;
    el.textContent = '';
  }

  function showDashboard(isAdmin) {
    loginSection.hidden = isAdmin;
    dashboardSection.hidden = !isAdmin;
    logoutBtn.hidden = !isAdmin;
    if (isAdmin) loadGallery();
  }

  async function api(url, options) {
    var res = await fetch(url, Object.assign({ credentials: 'same-origin' }, options || {}));
    var data = null;
    try { data = await res.json(); } catch (_e) { data = null; }
    if (!res.ok) {
      var msg = (data && data.error) ? data.error : 'Request failed';
      throw new Error(msg);
    }
    return data;
  }

  async function checkAuth() {
    try {
      var data = await api('/api/auth/me');
      showDashboard(data.authenticated);
    } catch (_e) {
      showDashboard(false);
    }
  }

  async function loadGallery() {
    galleryStatus.textContent = 'Loading gallery…';
    galleryGrid.innerHTML = '';

    try {
      var images = await api('/api/images');
      imageCount.textContent = images.length + (images.length === 1 ? ' photo' : ' photos');
      galleryStatus.hidden = images.length > 0;

      if (images.length === 0) {
        galleryStatus.textContent = 'No photos yet. Upload your first image above.';
        galleryStatus.hidden = false;
        return;
      }

      images.forEach(function (image) {
        galleryGrid.appendChild(buildGalleryCard(image));
      });
    } catch (err) {
      galleryStatus.textContent = 'Could not load gallery: ' + err.message;
      galleryStatus.hidden = false;
    }
  }

  function buildGalleryCard(image) {
    var card = document.createElement('article');
    card.className = 'admin-gallery-item';
    card.dataset.id = image.id;

    card.innerHTML =
      '<div class="admin-gallery-thumb">' +
        '<img src="' + escapeAttr(image.path) + '" alt="' + escapeAttr(image.alt || image.title || 'Gallery photo') + '">' +
        (image.protected ? '<span class="admin-badge">Protected</span>' : '') +
      '</div>' +
      '<div class="admin-gallery-meta">' +
        '<strong>' + escapeHtml(image.title || 'Untitled') + '</strong>' +
        '<span>' + escapeHtml(image.caption || '') + '</span>' +
      '</div>' +
      '<div class="admin-gallery-actions">' +
        (image.protected
          ? '<button type="button" class="btn-outline admin-btn-sm" disabled title="Default site photos cannot be deleted">Delete</button>'
          : '<button type="button" class="btn-outline admin-btn-sm admin-delete-btn"><i class="fas fa-trash"></i> Delete</button>') +
      '</div>';

    var deleteBtn = card.querySelector('.admin-delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', function () {
        deleteImage(image);
      });
    }

    return card;
  }

  async function deleteImage(image) {
    var label = image.title || 'this photo';
    if (!window.confirm('Delete "' + label + '" from the gallery? This cannot be undone.')) return;

    try {
      await api('/api/images/' + encodeURIComponent(image.id), { method: 'DELETE' });
      loadGallery();
    } catch (err) {
      alert(err.message);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(loginError);

    var username = document.getElementById('username').value.trim();
    var password = document.getElementById('password').value;

    try {
      await api('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, password: password })
      });
      loginForm.reset();
      showDashboard(true);
    } catch (err) {
      showError(loginError, err.message);
    }
  });

  logoutBtn.addEventListener('click', async function () {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_e) { /* ignore */ }
    showDashboard(false);
  });

  uploadForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError(uploadError);
    hideSuccess(uploadSuccess);

    var fileInput = document.getElementById('photos');
    if (!fileInput.files.length) {
      showError(uploadError, 'Please select at least one image.');
      return;
    }

    var formData = new FormData();
    Array.from(fileInput.files).forEach(function (file) {
      formData.append('photos', file);
    });
    formData.append('title', document.getElementById('uploadTitle').value.trim());
    formData.append('caption', document.getElementById('uploadCaption').value.trim());
    formData.append('alt', document.getElementById('uploadAlt').value.trim());

    var uploadBtn = document.getElementById('uploadBtn');
    uploadBtn.disabled = true;

    try {
      var created = await api('/api/images', { method: 'POST', body: formData });
      uploadForm.reset();
      showSuccess(uploadSuccess, created.length + (created.length === 1 ? ' photo uploaded successfully.' : ' photos uploaded successfully.'));
      loadGallery();
    } catch (err) {
      showError(uploadError, err.message);
    } finally {
      uploadBtn.disabled = false;
    }
  });

  checkAuth();
})();

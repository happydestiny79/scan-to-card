(() => {
  'use strict';

  const CATALOG = window.CATALOG || [];
  const STORAGE_KEY = 'scanToCard.shelf.v1';
  const PHOTO_DB = 'scanToCard.photos.v1';
  const PHOTO_STORE = 'photos';
  const $ = (sel, root = document) => root.querySelector(sel);

  const state = {
    selectedId: null,
    previewUrl: null,
    previewFile: null,
    photoUrls: {},
    shelf: loadShelf(),
    activeIndex: -1,
  };

  const els = {
    viewScan: $('#view-scan'),
    viewShelf: $('#view-shelf'),
    viewCatalog: $('#view-catalog'),
    tabs: Array.from(document.querySelectorAll('[data-view]')),
    dropzone: $('#dropzone'),
    photoInput: $('#photoInput'),
    preview: $('#preview'),
    dropzoneText: $('#dropzoneText'),
    identifyPanel: $('#identifyPanel'),
    gameSearch: $('#gameSearch'),
    searchResults: $('#searchResults'),
    searchEmpty: $('#searchEmpty'),
    browseCatalog: $('#browseCatalog'),
    browseAll: $('#browseAll'),
    catalogBack: $('#catalogBack'),
    catalogSearch: $('#catalogSearch'),
    catalogPlayers: $('#catalogPlayers'),
    catalogClear: $('#catalogClear'),
    catalogGrid: $('#catalogGrid'),
    catalogEmpty: $('#catalogEmpty'),
    catalogSummary: $('#catalogSummary'),
    clearPhoto: $('#clearPhoto'),
    addCard: $('#addCard'),
    shelfGrid: $('#shelfGrid'),
    shelfEmpty: $('#shelfEmpty'),
    shelfCount: $('#shelfCount'),
    catalogCount: $('#catalogCount'),
    exportBtn: $('#exportBtn'),
    importInput: $('#importInput'),
    clearAll: $('#clearAll'),
    status: $('#status'),
    dialog: $('#cardDialog'),
    dialogBody: $('#dialogBody'),
    dialogClose: $('#dialogClose'),
    dialogPhotoInput: $('#dialogPhotoInput'),
  };

  function loadShelf() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveShelf() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.shelf));
    } catch {
      setStatus('Could not save to this browser’s storage.');
    }
  }

  let photoDBPromise = null;

  function photoDB() {
    if (photoDBPromise) return photoDBPromise;
    photoDBPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window) || !window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const request = window.indexedDB.open(PHOTO_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
    return photoDBPromise;
  }

  function idbGet(id) {
    return photoDB().then((db) => new Promise((resolve, reject) => {
      const request = db.transaction(PHOTO_STORE, 'readonly').objectStore(PHOTO_STORE).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    }));
  }

  function idbPut(id, blob) {
    return photoDB().then((db) => new Promise((resolve, reject) => {
      const request = db.transaction(PHOTO_STORE, 'readwrite').objectStore(PHOTO_STORE).put(blob, id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    }));
  }

  function idbDelete(id) {
    return photoDB().then((db) => new Promise((resolve, reject) => {
      const request = db.transaction(PHOTO_STORE, 'readwrite').objectStore(PHOTO_STORE).delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    }));
  }

  function idbKeys() {
    return photoDB().then((db) => new Promise((resolve, reject) => {
      const request = db.transaction(PHOTO_STORE, 'readonly').objectStore(PHOTO_STORE).getAllKeys();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    }));
  }

  function clearPhotoUrls() {
    Object.values(state.photoUrls).forEach((url) => URL.revokeObjectURL(url));
    state.photoUrls = {};
  }

  async function loadPhotos() {
    clearPhotoUrls();
    if (!('indexedDB' in window) || !window.indexedDB) return;
    try {
      const shelfIds = new Set(state.shelf.map((entry) => entry.id));
      const keys = (await idbKeys()).filter((id) => shelfIds.has(id));
      await Promise.all(keys.map(async (id) => {
        const blob = await idbGet(id);
        if (blob) state.photoUrls[id] = URL.createObjectURL(blob);
      }));
    } catch {
      // Photos are optional; the shelf still works with catalog covers.
    }
  }

  async function savePhoto(id, blob) {
    const oldUrl = state.photoUrls[id];
    try {
      await idbPut(id, blob);
    } catch {
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      state.photoUrls[id] = URL.createObjectURL(blob);
      return;
    }
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    state.photoUrls[id] = URL.createObjectURL(blob);
  }

  async function deletePhoto(id) {
    try {
      await idbDelete(id);
    } catch {
      // Keep the in-memory state consistent even if IndexedDB is unavailable.
    }
    const url = state.photoUrls[id];
    if (url) URL.revokeObjectURL(url);
    delete state.photoUrls[id];
  }

  async function makeThumbnail(file) {
    const maxSide = 480;
    let source;
    let release = null;

    if ('createImageBitmap' in window) {
      try {
        source = await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch {
        source = await createImageBitmap(file);
      }
      release = () => source.close?.();
    } else {
      source = await new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Image failed'));
        };
        image.src = objectUrl;
      });
    }

    try {
      const naturalWidth = source.width || source.naturalWidth;
      const naturalHeight = source.height || source.naturalHeight;
      const scale = Math.min(1, maxSide / Math.max(naturalWidth, naturalHeight));
      const width = Math.max(1, Math.round(naturalWidth * scale));
      const height = Math.max(1, Math.round(naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(source, 0, 0, width, height);
      return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Thumbnail failed'));
        }, 'image/jpeg', 0.72);
      });
    } finally {
      if (release) release();
    }
  }

  let statusTimer;
  function setStatus(message) {
    els.status.textContent = message;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      els.status.textContent = '';
    }, 4500);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));
  }

  function gameById(id) {
    return CATALOG.find((game) => game.id === id);
  }

  function playerText(game) {
    let text;
    if (game.minPlayers === game.maxPlayers) {
      text = game.minPlayers === 1 ? '1 player' : `${game.minPlayers} players`;
    } else {
      text = `${game.minPlayers}–${game.maxPlayers} players`;
    }
    if (game.playersNote) text += ` (${game.playersNote})`;
    return text;
  }

  function timeText(game) {
    return game.playTimeMin === game.playTimeMax
      ? `${game.playTimeMin} min`
      : `${game.playTimeMin}–${game.playTimeMax} min`;
  }

  function palette(title) {
    const colors = [
      ['#f6f1e7', '#2f3a2f'],
      ['#f2e3d8', '#7a3e2e'],
      ['#d9e8e8', '#264653'],
      ['#e6e1f2', '#5b4b8a'],
      ['#f3e7d8', '#8a5a2b'],
      ['#dfeade', '#2b5d3b'],
    ];
    let hash = 0;
    for (let i = 0; i < title.length; i += 1) {
      hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
    }
    return colors[hash % colors.length];
  }

  function initials(title) {
    return title
      .replace(/^The /, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  }

  function cardMarkup(entry) {
    const game = gameById(entry.id);
    if (!game) {
      return `
        <article class="card card-missing" data-id="${escapeHtml(entry.id)}">
          <div class="card-initials" aria-hidden="true">?</div>
          <h3>Missing game</h3>
          <p>This game is no longer in the catalog.</p>
          <button class="btn btn-small btn-ghost" type="button" data-remove="${escapeHtml(entry.id)}">Remove</button>
        </article>`;
    }

    const [fg, bg] = palette(game.title);
    const photoUrl = state.photoUrls[game.id] || game.coverUrl || null;
    return `
      <article class="card${photoUrl ? ' has-photo' : ''}" data-id="${escapeHtml(game.id)}" style="--card-fg:${fg}; --card-bg:${bg}">
        <button class="card-hit" type="button" aria-label="Open ${escapeHtml(game.title)}">
          <div class="card-art">
            <span class="card-initials" aria-hidden="true">${escapeHtml(initials(game.title))}</span>
            ${photoUrl ? `<img class="card-photo" src="${escapeHtml(photoUrl)}" alt="" decoding="async">` : ''}
          </div>
          <div class="card-body">
            <h3>${escapeHtml(game.title)}</h3>
            <p class="card-meta">${escapeHtml(game.publisher)} · ${game.year}</p>
            <p class="card-meta">${escapeHtml(playerText(game))} · ${escapeHtml(timeText(game))}</p>
            <p class="card-cats">${game.categories.map((category) => `<span>${escapeHtml(category)}</span>`).join('')}</p>
          </div>
        </button>
      </article>`;
  }

  function renderShelf() {
    els.shelfGrid.innerHTML = state.shelf.map(cardMarkup).join('');
    els.shelfCount.textContent = String(state.shelf.length);
    if (els.catalogCount) els.catalogCount.textContent = String(CATALOG.length);
    els.shelfEmpty.hidden = state.shelf.length > 0;
  }

  function collapseResults() {
    state.activeIndex = -1;
    els.searchResults.innerHTML = '';
    els.searchEmpty.hidden = true;
    els.gameSearch.setAttribute('aria-expanded', 'false');
    els.gameSearch.removeAttribute('aria-activedescendant');
  }

  function setActiveResult(index) {
    const options = Array.from(els.searchResults.querySelectorAll('.result'));
    if (!options.length) return;
    const next = Math.max(0, Math.min(index, options.length - 1));
    state.activeIndex = next;
    options.forEach((option, optionIndex) => {
      const active = optionIndex === next;
      option.setAttribute('aria-selected', String(active));
      option.classList.toggle('is-active', active);
    });
    els.gameSearch.setAttribute('aria-expanded', 'true');
    els.gameSearch.setAttribute('aria-activedescendant', options[next].id);
    options[next].scrollIntoView({ block: 'nearest' });
  }

  function gameSearchText(game) {
    return [
      game.title,
      game.publisher,
      String(game.year),
      ...(game.categories || []),
      game.playersNote || '',
      playerText(game),
      timeText(game),
      `${game.minPlayers} player${game.minPlayers === 1 ? '' : 's'}`,
      `${game.maxPlayers} player${game.maxPlayers === 1 ? '' : 's'}`,
      `${game.playTimeMin} min`,
      `${game.playTimeMax} min`,
      `BGG ${game.bggId}`,
      String(game.bggId),
      game.bggMetadata?.title || '',
    ].join(' ').toLowerCase();
  }

  function renderResults(query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      collapseResults();
      return;
    }

    const matches = CATALOG.filter((game) => gameSearchText(game).includes(normalized)).slice(0, 8);

    if (matches.length === 0) {
      collapseResults();
      els.searchEmpty.hidden = false;
      return;
    }

    els.searchResults.innerHTML = matches.map((game, index) => `
      <li class="result" id="search-result-${index}" role="option" aria-selected="false" data-id="${escapeHtml(game.id)}">
        <span class="result-title">${escapeHtml(game.title)}</span>
        <span class="result-meta">${escapeHtml(game.publisher)} · ${game.year} · ${escapeHtml(playerText(game))}</span>
      </li>`).join('');
    state.activeIndex = -1;
    els.gameSearch.setAttribute('aria-expanded', 'true');
    els.gameSearch.removeAttribute('aria-activedescendant');
    els.searchEmpty.hidden = true;
  }

  function playerFilterMatches(game, value) {
    if (value === 'all') return true;
    if (value === '1') return game.minPlayers === 1;
    if (value === '2') return game.minPlayers <= 2 && game.maxPlayers >= 2;
    if (value === '3-4') return game.minPlayers <= 4 && game.maxPlayers >= 3;
    if (value === '5') return game.minPlayers >= 5;
    return true;
  }

  function renderCatalog() {
    const query = els.catalogSearch.value.trim().toLowerCase();
    const players = els.catalogPlayers.value;
    const matches = CATALOG.filter((game) => (
      (!query || gameSearchText(game).includes(query))
      && playerFilterMatches(game, players)
    ));

    els.catalogGrid.innerHTML = matches.map((game) => {
      const [fg, bg] = palette(game.title);
      const onShelf = state.shelf.some((entry) => entry.id === game.id);
      return `
        <button class="catalog-card${onShelf ? ' is-added' : ''}" type="button" data-add="${escapeHtml(game.id)}" style="--card-fg:${fg};--card-bg:${bg}">
          <span class="catalog-title">${escapeHtml(game.title)}</span>
          <span class="catalog-meta">${escapeHtml(game.publisher)} · ${game.year}</span>
          <span class="catalog-meta">${escapeHtml(playerText(game))} · ${escapeHtml(timeText(game))}</span>
          <span class="catalog-cats">${game.categories.map((category) => `<span>${escapeHtml(category)}</span>`).join('')}</span>
          ${onShelf ? '<span class="catalog-added">On shelf</span>' : ''}
        </button>`;
    }).join('');
    els.catalogEmpty.hidden = matches.length > 0;
    els.catalogSummary.textContent = `Showing ${matches.length} of ${CATALOG.length} games.`;
    els.catalogClear.hidden = !query && players === 'all';
  }

  function addFromCatalog(id) {
    const game = gameById(id);
    if (!game) return;
    if (state.shelf.some((entry) => entry.id === game.id)) {
      setStatus(`${game.title} is already on your shelf.`);
      renderCatalog();
      return;
    }
    state.shelf.unshift({ id: game.id, addedAt: new Date().toISOString(), note: '' });
    saveShelf();
    renderShelf();
    renderCatalog();
    setStatus(`Added ${game.title}. ${state.shelf.length} on your shelf.`);
  }

  function revokePreview() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
  }

  function resetSelection() {
    revokePreview();
    state.previewFile = null;
    state.selectedId = null;
    els.preview.hidden = true;
    els.preview.removeAttribute('src');
    els.preview.classList.remove('has-image');
    els.dropzone.classList.remove('has-image');
    els.dropzoneText.hidden = false;
    els.identifyPanel.hidden = true;
    els.gameSearch.value = '';
    collapseResults();
    els.clearPhoto.hidden = true;
    els.addCard.disabled = true;
  }

  function selectGame(id) {
    const game = gameById(id);
    if (!game) return;
    state.selectedId = id;
    els.gameSearch.value = game.title;
    els.addCard.disabled = false;
    collapseResults();
    setStatus(`Selected ${game.title}.`);
  }

  function showFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus('Choose an image file first.');
      return;
    }

    revokePreview();
    state.previewFile = file;
    state.previewUrl = URL.createObjectURL(file);
    state.selectedId = null;
    els.preview.src = state.previewUrl;
    els.preview.alt = 'Selected board game box';
    els.preview.hidden = false;
    els.preview.classList.add('has-image');
    els.dropzone.classList.add('has-image');
    els.dropzoneText.hidden = true;
    els.clearPhoto.hidden = false;
    els.identifyPanel.hidden = false;
    els.gameSearch.value = '';
    els.searchResults.innerHTML = '';
    els.searchEmpty.hidden = true;
    els.addCard.disabled = true;
    els.gameSearch.focus();
    setStatus('Photo attached. Now confirm the title.');
  }

  async function addCard() {
    if (!state.selectedId) return;
    const game = gameById(state.selectedId);
    if (!game) return;

    const existing = state.shelf.find((entry) => entry.id === game.id);
    if (existing) {
      setStatus(`${game.title} is already on your shelf.`);
      switchView('shelf');
      return;
    }

    const previewFile = state.previewFile;
    state.shelf.unshift({
      id: game.id,
      addedAt: new Date().toISOString(),
      note: '',
    });
    saveShelf();

    if (previewFile) {
      try {
        const blob = await makeThumbnail(previewFile);
        await savePhoto(game.id, blob);
      } catch {
        // The game is still added; it will use its catalog cover instead.
      }
    }

    renderShelf();
    setStatus(previewFile ? `Added ${game.title} with a photo.` : `Added ${game.title}.`);
    resetSelection();
    switchView('shelf');
  }

  async function removePhoto(id) {
    await deletePhoto(id);
    renderShelf();
    if (els.dialog.open) els.dialog.close();
    setStatus('Photo removed.');
  }

  async function removeEntry(id) {
    state.shelf = state.shelf.filter((entry) => entry.id !== id);
    saveShelf();
    await deletePhoto(id);
    renderShelf();
    if (els.dialog.open) els.dialog.close();
    setStatus('Removed from shelf.');
  }

  let dialogId = null;

  function openDialog(id) {
    const game = gameById(id);
    const entry = state.shelf.find((item) => item.id === id);
    if (!game) {
      dialogId = null;
      els.dialog.setAttribute('aria-labelledby', 'dialogTitle');
      els.dialogBody.innerHTML = `
        <div class="dialog-head">
          <div><h2 id="dialogTitle">Missing game</h2><p>This game is no longer in the catalog.</p></div>
        </div>
        <div class="dialog-body">
          <div class="dialog-actions">
            <button class="btn btn-primary" type="button" id="dialogDone">Close</button>
          </div>
        </div>`;
      els.dialog.showModal();
      $('#dialogDone', els.dialog).addEventListener('click', () => els.dialog.close());
      return;
    }

    const [fg, bg] = palette(game.title);
    const entryNote = entry ? entry.note || '' : '';
    const userPhotoUrl = state.photoUrls[game.id] || null;
    const dialogImage = userPhotoUrl || game.coverUrl || null;
    dialogId = id;
    els.dialogPhotoInput.value = '';
    els.dialogBody.innerHTML = `
      <div class="dialog-head" style="--card-fg:${fg}; --card-bg:${bg}">
        ${dialogImage ? `<img class="dialog-photo" src="${escapeHtml(dialogImage)}" alt="">` : `<div class="dialog-initials" aria-hidden="true">${escapeHtml(initials(game.title))}</div>`}
        <div>
          <h2 id="dialogTitle">${escapeHtml(game.title)}</h2>
          <p>${escapeHtml(game.publisher)} · ${game.year}</p>
        </div>
      </div>
      <div class="dialog-body">
        <dl class="facts">
          <div><dt>Players</dt><dd>${escapeHtml(playerText(game))}</dd></div>
          <div><dt>Time</dt><dd>${escapeHtml(timeText(game))}</dd></div>
          <div><dt>Publisher</dt><dd>${escapeHtml(game.publisher)}</dd></div>
          <div><dt>Year</dt><dd>${game.year}</dd></div>
        </dl>
        <ul class="cats">${game.categories.map((category) => `<li>${escapeHtml(category)}</li>`).join('')}</ul>
        ${game.editionNote ? `<p class="fineprint edition-note">${escapeHtml(game.editionNote)}</p>` : ''}
        <label for="dialogNote">Note</label>
        <textarea id="dialogNote" rows="3" placeholder="Where it sits, who likes it, next play…">${escapeHtml(entryNote)}</textarea>
        <p class="fineprint photo-note">Photo stays in this browser. Export/import includes game data, not photos.</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost btn-small" type="button" id="dialogPhoto">${userPhotoUrl ? 'Change photo' : 'Add photo'}</button>
          ${userPhotoUrl ? '<button class="btn btn-ghost btn-small" type="button" id="dialogRemovePhoto">Remove photo</button>' : ''}
          <button class="btn btn-ghost" type="button" data-remove="${escapeHtml(game.id)}">Remove from shelf</button>
          <button class="btn btn-primary" type="button" id="dialogDone">Done</button>
        </div>
      </div>`;

    els.dialog.setAttribute('aria-labelledby', 'dialogTitle');
    els.dialog.showModal();

    const note = $('#dialogNote', els.dialog);
    if (note && entry) {
      note.addEventListener('input', () => {
        entry.note = note.value;
        saveShelf();
      });
    }

    const remove = $('[data-remove]', els.dialog);
    if (remove) remove.addEventListener('click', () => {
      if (window.confirm(`Remove ${game.title} from your shelf? This also deletes its saved photo.`)) {
        removeEntry(game.id);
      }
    });
    const photoButton = $('#dialogPhoto', els.dialog);
    if (photoButton) photoButton.addEventListener('click', () => {
      els.dialogPhotoInput.value = '';
      els.dialogPhotoInput.click();
    });
    const removePhotoButton = $('#dialogRemovePhoto', els.dialog);
    if (removePhotoButton) removePhotoButton.addEventListener('click', () => removePhoto(game.id));
    $('#dialogDone', els.dialog).addEventListener('click', () => els.dialog.close());
  }

  function switchView(name) {
    const showScan = name === 'scan';
    const showShelf = name === 'shelf';
    const showCatalog = name === 'catalog';
    els.viewScan.hidden = !showScan;
    els.viewShelf.hidden = !showShelf;
    els.viewCatalog.hidden = !showCatalog;
    els.tabs.forEach((tab) => tab.classList.toggle('is-active', tab.dataset.view === name));
    if (showShelf) renderShelf();
    if (showCatalog) renderCatalog();
  }

  function exportShelf() {
    const payload = {
      app: 'scan-to-card',
      version: 1,
      exportedAt: new Date().toISOString(),
      games: state.shelf,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'scan-to-card-shelf.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Export downloaded.');
  }

  async function importShelf(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (data && !Array.isArray(data) && data.app && data.app !== 'scan-to-card') {
        throw new Error('Wrong app');
      }
      const incoming = Array.isArray(data) ? data : data.games;
      if (!Array.isArray(incoming)) throw new Error('Missing games array');

      let added = 0;
      let updated = 0;
      let skipped = 0;
      incoming.forEach((entry) => {
        if (!entry || typeof entry.id !== 'string' || !gameById(entry.id)) {
          skipped += 1;
          return;
        }
        const note = typeof entry.note === 'string' ? entry.note : '';
        const existing = state.shelf.find((item) => item.id === entry.id);
        if (existing) {
          if (note && existing.note !== note) {
            existing.note = note;
            updated += 1;
          }
          return;
        }
        state.shelf.push({
          id: entry.id,
          addedAt: entry.addedAt || new Date().toISOString(),
          note,
        });
        added += 1;
      });
      saveShelf();
      renderShelf();
      const changes = [];
      if (added) changes.push(`${added} new`);
      if (updated) changes.push(`${updated} note${updated === 1 ? '' : 's'} updated`);
      if (skipped) changes.push(`${skipped} skipped`);
      setStatus(changes.length ? `Imported. ${changes.join(', ')}.` : 'Already on shelf. No changes.');
    } catch {
      setStatus('That file isn’t a valid shelf export.');
    } finally {
      els.importInput.value = '';
    }
  }

  function bindEvents() {
    els.tabs.forEach((tab) => {
      tab.addEventListener('click', () => switchView(tab.dataset.view));
    });

    document.querySelectorAll('[data-goto]').forEach((button) => {
      button.addEventListener('click', () => switchView(button.dataset.goto));
    });

    els.dropzone.addEventListener('click', () => els.photoInput.click());
    els.dropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        els.photoInput.click();
      }
    });

    els.photoInput.addEventListener('change', () => {
      showFile(els.photoInput.files && els.photoInput.files[0]);
    });

    els.browseCatalog.addEventListener('click', () => {
      els.identifyPanel.hidden = false;
      if (els.gameSearch.value.trim()) renderResults(els.gameSearch.value);
      else collapseResults();
      els.gameSearch.focus();
      setStatus('Search the catalog, then confirm a title.');
    });

    els.browseAll.addEventListener('click', () => {
      switchView('catalog');
      els.catalogSearch.focus();
    });

    els.catalogBack.addEventListener('click', () => switchView('scan'));
    els.catalogSearch.addEventListener('input', renderCatalog);
    els.catalogPlayers.addEventListener('change', renderCatalog);
    els.catalogClear.addEventListener('click', () => {
      els.catalogSearch.value = '';
      els.catalogPlayers.value = 'all';
      renderCatalog();
      els.catalogSearch.focus();
    });
    els.catalogGrid.addEventListener('click', (event) => {
      const add = event.target.closest('[data-add]');
      if (add) addFromCatalog(add.dataset.add);
    });

    els.gameSearch.addEventListener('input', () => renderResults(els.gameSearch.value));
    els.gameSearch.addEventListener('keydown', (event) => {
      const options = Array.from(els.searchResults.querySelectorAll('.result'));
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!options.length) return;
        setActiveResult(state.activeIndex < 0 ? 0 : state.activeIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (!options.length) return;
        setActiveResult(state.activeIndex <= 0 ? 0 : state.activeIndex - 1);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (state.activeIndex >= 0 && options[state.activeIndex]) {
          selectGame(options[state.activeIndex].dataset.id);
        } else if (options.length === 1) {
          selectGame(options[0].dataset.id);
        } else if (options.length > 1) {
          setStatus('Use the arrow keys to choose a result.');
        }
      } else if (event.key === 'Escape') {
        event.preventDefault();
        collapseResults();
      }
    });

    els.searchResults.addEventListener('click', (event) => {
      const result = event.target.closest('.result');
      if (result) selectGame(result.dataset.id);
    });

    els.clearPhoto.addEventListener('click', () => {
      els.photoInput.value = '';
      resetSelection();
      setStatus('Cleared.');
    });

    els.addCard.addEventListener('click', addCard);
    els.exportBtn.addEventListener('click', exportShelf);
    els.importInput.addEventListener('change', () => importShelf(els.importInput.files && els.importInput.files[0]));
    els.clearAll.addEventListener('click', async () => {
      if (state.shelf.length === 0) return;
      if (window.confirm('Clear your whole shelf? This does not delete the catalog.')) {
        const ids = state.shelf.map((entry) => entry.id);
        state.shelf = [];
        saveShelf();
        await Promise.all(ids.map((id) => deletePhoto(id)));
        renderShelf();
        setStatus('Shelf cleared.');
      }
    });

    els.shelfGrid.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-remove]');
      if (remove) {
        removeEntry(remove.dataset.remove);
        return;
      }
      const card = event.target.closest('.card');
      if (card) openDialog(card.dataset.id);
    });

    els.dialogClose.addEventListener('click', () => els.dialog.close());
    els.dialog.addEventListener('close', () => { dialogId = null; });
    els.dialogPhotoInput.addEventListener('change', async () => {
      const file = els.dialogPhotoInput.files && els.dialogPhotoInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setStatus('Choose an image file first.');
        return;
      }
      try {
        if (!dialogId) throw new Error('No open game');
        const blob = await makeThumbnail(file);
        await savePhoto(dialogId, blob);
        renderShelf();
        els.dialog.close();
        setStatus('Photo added.');
      } catch {
        setStatus('Couldn’t read that image.');
      } finally {
        els.dialogPhotoInput.value = '';
      }
    });
    els.dialog.addEventListener('click', (event) => {
      if (event.target === els.dialog) els.dialog.close();
    });
  }

  bindEvents();
  loadPhotos().then(() => {
    renderShelf();
    switchView('scan');
  }).catch(() => {
    renderShelf();
    switchView('scan');
  });

  // PWA: install prompt, update banner, and offline indicator.
  const installBtn = $('#installBtn');
  const refreshBtn = $('#refreshBtn');
  const updateBanner = $('#updateBanner');
  const netStatus = $('#netStatus');
  let deferredPrompt = null;
  let swRegistration = null;
  let reloadForUpdate = false;

  function updateNetStatus() {
    if (netStatus) netStatus.hidden = navigator.onLine;
  }

  window.addEventListener('online', updateNetStatus);
  window.addEventListener('offline', updateNetStatus);
  updateNetStatus();

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (installBtn) installBtn.hidden = false;
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) {
        setStatus('Use your browser’s menu to install this app.');
        return;
      }
      try {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
      } catch {
        // Ignore a cancelled or dismissed prompt.
      }
      deferredPrompt = null;
      installBtn.hidden = true;
    });
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      if (installBtn) installBtn.hidden = true;
      setStatus('App installed.');
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        swRegistration = await navigator.serviceWorker.register('./sw.js');
      } catch {
        return;
      }

      swRegistration.addEventListener('updatefound', () => {
        const installing = swRegistration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller && updateBanner) {
            updateBanner.hidden = false;
          }
        });
      });

      const checkForUpdate = () => swRegistration?.update().catch(() => {});
      setInterval(checkForUpdate, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate();
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloadForUpdate) {
          reloadForUpdate = false;
          window.location.reload();
        }
      });
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      if (!swRegistration?.waiting) {
        window.location.reload();
        return;
      }
      reloadForUpdate = true;
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => {
        if (reloadForUpdate) window.location.reload();
      }, 1500);
    });
  }
})();
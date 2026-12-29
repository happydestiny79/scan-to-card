(() => {
  'use strict';

  const CATALOG = window.CATALOG || [];
  const STORAGE_KEY = 'scanToCard.shelf.v1';
  const $ = (sel, root = document) => root.querySelector(sel);

  const state = {
    selectedId: null,
    previewUrl: null,
    shelf: loadShelf(),
  };

  const els = {
    viewScan: $('#view-scan'),
    viewShelf: $('#view-shelf'),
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
    clearPhoto: $('#clearPhoto'),
    addCard: $('#addCard'),
    shelfGrid: $('#shelfGrid'),
    shelfEmpty: $('#shelfEmpty'),
    shelfCount: $('#shelfCount'),
    exportBtn: $('#exportBtn'),
    importInput: $('#importInput'),
    clearAll: $('#clearAll'),
    status: $('#status'),
    dialog: $('#cardDialog'),
    dialogBody: $('#dialogBody'),
    dialogClose: $('#dialogClose'),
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
    return `
      <article class="card" data-id="${escapeHtml(game.id)}" style="--card-fg:${fg}; --card-bg:${bg}">
        <button class="card-hit" type="button" aria-label="Open ${escapeHtml(game.title)}">
          <div class="card-art">
            <span class="card-initials" aria-hidden="true">${escapeHtml(initials(game.title))}</span>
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
    els.shelfEmpty.hidden = state.shelf.length > 0;
  }

  function renderResults(query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      els.searchResults.innerHTML = '';
      els.searchEmpty.hidden = true;
      return;
    }

    const matches = CATALOG.filter((game) => {
      const haystack = [
        game.title,
        game.publisher,
        String(game.year),
        ...(game.categories || []),
        game.playersNote || '',
      ].join(' ').toLowerCase();
      return haystack.includes(normalized);
    }).slice(0, 8);

    els.searchResults.innerHTML = matches.map((game) => `
      <li>
        <button class="result" type="button" data-id="${escapeHtml(game.id)}">
          <span class="result-title">${escapeHtml(game.title)}</span>
          <span class="result-meta">${escapeHtml(game.publisher)} · ${game.year} · ${escapeHtml(playerText(game))}</span>
        </button>
      </li>`).join('');
    els.searchEmpty.hidden = matches.length > 0;
  }

  function revokePreview() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
  }

  function resetSelection() {
    revokePreview();
    state.selectedId = null;
    els.preview.hidden = true;
    els.preview.removeAttribute('src');
    els.preview.classList.remove('has-image');
    els.dropzone.classList.remove('has-image');
    els.dropzoneText.hidden = false;
    els.identifyPanel.hidden = true;
    els.gameSearch.value = '';
    els.searchResults.innerHTML = '';
    els.searchEmpty.hidden = true;
    els.clearPhoto.hidden = true;
    els.addCard.disabled = true;
  }

  function selectGame(id) {
    const game = gameById(id);
    if (!game) return;
    state.selectedId = id;
    els.gameSearch.value = game.title;
    els.addCard.disabled = false;
    renderResults(game.title);
    setStatus(`Selected ${game.title}.`);
  }

  function showFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus('Choose an image file first.');
      return;
    }

    revokePreview();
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

  function addCard() {
    if (!state.selectedId) return;
    const game = gameById(state.selectedId);
    if (!game) return;

    const existing = state.shelf.find((entry) => entry.id === game.id);
    if (existing) {
      setStatus(`${game.title} is already on your shelf.`);
      switchView('shelf');
      return;
    }

    state.shelf.unshift({
      id: game.id,
      addedAt: new Date().toISOString(),
      note: '',
    });
    saveShelf();
    renderShelf();
    setStatus(`Added ${game.title}.`);
    resetSelection();
    switchView('shelf');
  }

  function removeEntry(id) {
    state.shelf = state.shelf.filter((entry) => entry.id !== id);
    saveShelf();
    renderShelf();
    if (els.dialog.open) els.dialog.close();
    setStatus('Removed from shelf.');
  }

  function openDialog(id) {
    const game = gameById(id);
    const entry = state.shelf.find((item) => item.id === id);
    if (!game) {
      els.dialogBody.innerHTML = `
        <div class="dialog-head">
          <div><h2>Missing game</h2><p>This game is no longer in the catalog.</p></div>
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
    els.dialogBody.innerHTML = `
      <div class="dialog-head" style="--card-fg:${fg}; --card-bg:${bg}">
        <div class="dialog-initials" aria-hidden="true">${escapeHtml(initials(game.title))}</div>
        <div>
          <h2>${escapeHtml(game.title)}</h2>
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
        <label for="dialogNote">Note</label>
        <textarea id="dialogNote" rows="3" placeholder="Where it sits, who likes it, next play…">${escapeHtml(entryNote)}</textarea>
        <div class="dialog-actions">
          <button class="btn btn-ghost" type="button" data-remove="${escapeHtml(game.id)}">Remove from shelf</button>
          <button class="btn btn-primary" type="button" id="dialogDone">Done</button>
        </div>
      </div>`;

    els.dialog.showModal();

    const note = $('#dialogNote', els.dialog);
    if (note && entry) {
      note.addEventListener('input', () => {
        entry.note = note.value;
        saveShelf();
      });
    }

    const remove = $('[data-remove]', els.dialog);
    if (remove) remove.addEventListener('click', () => removeEntry(game.id));
    $('#dialogDone', els.dialog).addEventListener('click', () => els.dialog.close());
  }

  function switchView(name) {
    const showScan = name === 'scan';
    els.viewScan.hidden = !showScan;
    els.viewShelf.hidden = showScan;
    els.tabs.forEach((tab) => tab.classList.toggle('is-active', tab.dataset.view === name));
    if (!showScan) renderShelf();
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
      const incoming = Array.isArray(data) ? data : data.games;
      if (!Array.isArray(incoming)) throw new Error('Missing games array');

      let added = 0;
      incoming.forEach((entry) => {
        if (!entry || !entry.id || !gameById(entry.id)) return;
        if (state.shelf.some((item) => item.id === entry.id)) return;
        state.shelf.push({
          id: entry.id,
          addedAt: entry.addedAt || new Date().toISOString(),
          note: entry.note || '',
        });
        added += 1;
      });
      saveShelf();
      renderShelf();
      setStatus(`Imported. ${added} new game${added === 1 ? '' : 's'}.`);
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
      els.gameSearch.focus();
      setStatus('Search the catalog, then confirm a title.');
    });

    els.gameSearch.addEventListener('input', () => renderResults(els.gameSearch.value));
    els.gameSearch.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        const first = els.searchResults.querySelector('.result');
        if (first) selectGame(first.dataset.id);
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
    els.clearAll.addEventListener('click', () => {
      if (state.shelf.length === 0) return;
      if (window.confirm('Clear your whole shelf? This does not delete the catalog.')) {
        state.shelf = [];
        saveShelf();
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
    els.dialog.addEventListener('click', (event) => {
      if (event.target === els.dialog) els.dialog.close();
    });
  }

  bindEvents();
  renderShelf();
  switchView('scan');
})();
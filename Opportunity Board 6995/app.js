// - We attach a single click listener to the parent container and handle card actions by checking event.target and data-action attributes. This keeps memory usage stable 
// because we avoid adding/removing per-card listeners when cards are created/removed.
// - We identify a card by walking up from event.target to the nearest element with [data-id] so the logic remains reliable even if the internal structure changes.

(function () {
  const STORAGE_KEY = 'opportunities_6995';
  const addBtn = document.getElementById('addBtn');
  const opTitle = document.getElementById('opTitle');
  const addMessage = document.getElementById('addMessage');
  const availableList = document.getElementById('availableList');
  const savedList = document.getElementById('savedList');
  const savedCountEl = document.getElementById('savedCount');
  const boards = document.getElementById('boards');
  const filterForm = document.getElementById('filterForm');

  //Inmemory model
  let items = [];

  //Utilities
  function genId() {
    return 'id-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 9000 + 1000);
  }

  function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function loadFromStorage() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    } catch (e) {
      console.warn('Could not parse storage', e);
    }
  }

  function updateSavedCount() {
    const count = items.filter(i => i.saved).length;
    savedCountEl.textContent = String(count);
  }

  function createCardElement(item) {
    const div = document.createElement('div');
    div.className = 'card' + (item.saved ? ' saved' : '');
    div.setAttribute('data-id', item.id);
    //Accessible role
    div.setAttribute('role', 'article');

    //Content
    div.innerHTML = `
      <div class="meta">
        <h3>${escapeHtml(item.title)}</h3>
        <div class="category">${escapeHtml(item.category)}</div>
      </div>
      <div class="actions">
        <button type="button" data-action="${item.saved ? 'remove' : 'save'}">
          ${item.saved ? 'Remove' : 'Save'}
        </button>
      </div>
    `;
    return div;
  }

  function renderAll() {
    //Clear lists
    availableList.innerHTML = '';
    savedList.innerHTML = '';

    //Read current filter
    const formData = new FormData(filterForm);
    const filter = formData.get('filter') || 'all';

    items.forEach(item => {
      //Filter check
      if (filter !== 'all' && item.category !== filter) return;

      const el = createCardElement(item);
      if (item.saved) savedList.appendChild(el);
      else availableList.appendChild(el);
    });

    updateSavedCount();
  }

  //Basic XSS avoid helper
  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }


  //Actions
  function addItem(title) {
    const trimmed = String(title || '').trim();
    if (!trimmed) {
      addMessage.hidden = false;
      addMessage.textContent = 'Please enter a non-empty title.';
      opTitle.focus();
      return;
    }
    addMessage.hidden = true;
    const item = {
      id: genId(),
      title: trimmed,
      category: 'Internship',
      saved: false
    };
    items.push(item);
    saveToStorage();
    renderAll();
    opTitle.value = '';
    opTitle.focus();
  }

  function toggleSaved(itemId) {
    const idx = items.findIndex(i => i.id === itemId);
    if (idx === -1) return;
    items[idx].saved = !items[idx].saved;
    saveToStorage();
    renderAll();
  }


  //Event wiring

  //Add button handler
  addBtn.addEventListener('click', function () {
    addItem(opTitle.value);
  });

  //Allow Enter key to submit from input
  opTitle.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      addItem(opTitle.value);
    }
  });

  //Delegated click listener for card actions
  boards.addEventListener('click', function (ev) {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) return;

    //Find the card element by walking up to element with data-id
    const card = btn.closest('[data-id]');
    if (!card) return;
    const id = card.getAttribute('data-id');
    const action = btn.getAttribute('data-action');

    if (action === 'save' || action === 'remove') {
      toggleSaved(id);
    }
  });

  //Filter change simple delegation on the form
  filterForm.addEventListener('change', function () {
    renderAll();
  });

  //Initialization
  loadFromStorage();
  renderAll();
})();
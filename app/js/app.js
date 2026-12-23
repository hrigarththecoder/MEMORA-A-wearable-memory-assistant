/* MEMORA Companion Application Controller
 * Creator: Hrigarth Yadav
 * Screens: Home · Timeline · Record · Reminders · Ask MEMORA
 */

(function () {
  'use strict';

  const Storage = window.MemoraStorage;
  const AudioMod = window.MemoraAudio;
  const Search = window.MemoraSearch;
  const esc = Search.escapeHtml;

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const ICONS = {
    starFilled: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>',
    starOutline: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    mic: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><path d="M12 19v3"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
    clock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    arrowRight: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 5l7 7-7 7"/></svg>',
    spark: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    recordPlay: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><path d="M12 19v3"/><path d="M8 22h8"/></svg>',
    stopSquare: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5l13 7.5-13 7.5z"/></svg>'
  };

  /* Application State */
  const state = {
    activeScreen: 'home',
    memories: Storage.loadMemories(),
    reminders: Storage.loadReminders(),
    prefs: Storage.loadPrefs(),
    chat: Storage.loadChat(),
    timelineQuery: '',
    timelineCategory: 'All', // All | Lecture | Meeting | Personal
    timelineStarredOnly: false,
    reminderFilter: 'All', // All | Pending | Overdue | Completed
    activeDetailId: null,
    isEditingDetail: false,
    pendingAudio: null, // { blob, duration, mimeType, url }
    detailAudioUrl: null,
    syncing: false,
    recorder: null
  };

  /* Helpers */
  function categoryClass(category) {
    if (category === 'Lecture') return 'badge-lecture';
    if (category === 'Meeting') return 'badge-meeting';
    return 'badge-personal';
  }

  function categoryDisplay(category) {
    if (category === 'Lecture') return 'Lecture';
    if (category === 'Meeting') return 'Meeting';
    return 'Personal';
  }

  function formatTimestamp(ms) {
    return new Date(ms).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  }

  function formatTimeOnly(ms) {
    return new Date(ms).toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function dayGroupLabel(ms) {
    const now = new Date();
    const target = new Date(ms);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const diffDays = Math.round((startOfToday - startOfTarget) / (24 * 3600 * 1000));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays > 1 && diffDays <= 7) return 'Earlier this week';
    return target.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  function reminderDueTimestamp(rem) {
    if (!rem.dueDate) return NaN;
    const timePart = rem.dueTime && /^\d{2}:\d{2}$/.test(rem.dueTime) ? rem.dueTime : '23:59';
    return new Date(rem.dueDate + 'T' + timePart + ':00').getTime();
  }

  function isReminderOverdue(rem) {
    if (rem.completed) return false;
    const ts = reminderDueTimestamp(rem);
    return Number.isFinite(ts) && ts < Date.now();
  }

  function formatRelativeDue(rem) {
    const ts = reminderDueTimestamp(rem);
    if (!Number.isFinite(ts)) return 'No date set';
    const dateStr = new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
    if (rem.completed) return 'Was due ' + dateStr;
    const diffMs = ts - Date.now();
    const absMin = Math.round(Math.abs(diffMs) / 60000);
    if (diffMs < 0) {
      if (absMin < 60) return 'Overdue by ' + Math.max(1, absMin) + 'm · ' + dateStr;
      const hrs = Math.round(absMin / 60);
      if (hrs < 48) return 'Overdue by ' + hrs + 'h · ' + dateStr;
      const days = Math.round(hrs / 24);
      return 'Overdue by ' + days + 'd · ' + dateStr;
    }
    if (absMin < 60) return 'Due in ' + Math.max(1, absMin) + 'm · ' + dateStr;
    const hrs = Math.round(absMin / 60);
    if (hrs < 24) return 'Due in ' + hrs + 'h · ' + dateStr;
    return 'Due ' + dateStr;
  }

  function relativeMinutesAgo(ms) {
    const mins = Math.max(0, Math.round((Date.now() - ms) / 60000));
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + 'm ago';
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    return Math.round(hrs / 24) + 'd ago';
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function showToast(message, options) {
    const opts = options || {};
    const container = $('#toastContainer');
    const el = document.createElement('div');
    el.className = 'toast' + (opts.warn ? ' warn' : '');
    el.setAttribute('role', 'status');

    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = opts.actionLabel;
      btn.addEventListener('click', () => {
        el.remove();
        opts.onAction();
      });
      el.appendChild(btn);
    }

    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      setTimeout(() => el.remove(), 220);
    }, opts.duration || 3600);
  }

  /* Custom Accessible Confirm Modal */
  let confirmResolver = null;
  function confirmAction({ title, message, confirmLabel, danger }) {
    const dialog = $('#confirmDialog');
    $('#confirmTitle').textContent = title || 'Are you sure?';
    $('#confirmMessage').textContent = message || '';
    const okBtn = $('#confirmOkBtn');
    okBtn.textContent = confirmLabel || 'Confirm';
    okBtn.className = 'btn ' + (danger ? 'btn-danger' : 'btn-dark');
    if (!dialog.open) dialog.showModal();
    return new Promise(resolve => {
      confirmResolver = resolve;
    });
  }

  function closeConfirm(result) {
    const dialog = $('#confirmDialog');
    if (dialog.open) dialog.close();
    if (confirmResolver) {
      const fn = confirmResolver;
      confirmResolver = null;
      fn(result);
    }
  }

  /* Navigation */
  function navigateTo(screen) {
    if (!['home', 'timeline', 'record', 'reminders', 'ask'].includes(screen)) return;
    state.activeScreen = screen;
    $$('.screen').forEach(el => {
      el.classList.toggle('active', el.dataset.screen === screen);
    });
    $$('.nav-item').forEach(btn => {
      const isActive = btn.dataset.nav === screen;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    if (screen === 'record' && state.recorder) {
      requestAnimationFrame(() => state.recorder.waveform.resize());
    }
    if (screen === 'ask') {
      scrollChatToBottom();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* Persistence Triggers */
  function persistMemories() {
    state.memories.sort((a, b) => b.date - a.date);
    if (!Storage.saveMemories(state.memories)) {
      showToast('Storage is full or unavailable — changes may only last this session.', { warn: true });
    }
    refreshMemories();
  }

  function refreshMemories() {
    renderAllCounts();
    renderHome();
    renderTimeline();
  }

  function persistReminders() {
    if (!Storage.saveReminders(state.reminders)) {
      showToast('Could not save reminders to browser storage.', { warn: true });
    }
    renderAllCounts();
    renderHome();
    renderReminders();
  }

  function persistPrefs() {
    Storage.savePrefs(state.prefs);
    renderWearableStatus();
    renderHomeGreeting();
  }

  /* Decorative Orbital Rings SVG Generator (Honoring original MEMORA motif) */
  function buildHeroRings() {
    const svg = $('#heroRingsSvg');
    if (!svg) return;
    svg.innerHTML = '';
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 24; i++) {
      const ellipse = document.createElementNS(ns, 'ellipse');
      ellipse.setAttribute('cx', '165');
      ellipse.setAttribute('cy', '100');
      ellipse.setAttribute('rx', String(48 + i * 2.4));
      ellipse.setAttribute('ry', '76');
      ellipse.setAttribute('fill', 'none');
      ellipse.setAttribute('stroke', i % 3 === 0 ? '#65e4ff' : '#459bff');
      ellipse.setAttribute('stroke-opacity', String(0.16 + (i % 4) * 0.08));
      ellipse.setAttribute('stroke-width', '1');
      ellipse.setAttribute('transform', 'rotate(' + (i * 7.5) + ' 158 100)');
      svg.appendChild(ellipse);
    }
  }

  /* Memory Card Builder (reused on Home & Timeline) */
  function createMemoryCard(mem, options) {
    const opts = options || {};
    const card = document.createElement('article');
    card.className = 'memory-card';
    card.dataset.memoryId = mem.id;

    const mainBtn = document.createElement('button');
    mainBtn.type = 'button';
    mainBtn.className = 'memory-card-main';
    mainBtn.setAttribute('aria-label', 'Open memory: ' + mem.title);
    mainBtn.innerHTML =
      '<div class="memory-meta">' +
        '<span class="badge ' + categoryClass(mem.category) + '">' + esc(categoryDisplay(mem.category)) + '</span>' +
        (mem.demo ? '<span class="badge badge-demo">Demo</span>' : '') +
        (mem.hasAudio ? '<span class="badge badge-audio">' + ICONS.mic + ' ' + AudioMod.formatDuration(mem.duration) + '</span>' : '') +
        '<time class="memory-time">' + esc(opts.timeOnly ? formatTimeOnly(mem.date) : formatTimestamp(mem.date)) + '</time>' +
      '</div>' +
      '<h3 class="memory-title">' + esc(mem.title) + '</h3>' +
      '<p class="memory-excerpt">' + esc(mem.note || (mem.hasAudio ? 'Audio recording saved locally. Tap to play back.' : 'No notes added yet.')) + '</p>';
    mainBtn.addEventListener('click', () => openMemoryDetail(mem.id));

    const footer = document.createElement('div');
    footer.className = 'memory-footer';

    const tags = document.createElement('div');
    tags.className = 'memory-tags';
    tags.textContent = mem.consentConfirmed ? 'Consent logged' : (mem.demo ? 'Sample data' : 'Saved locally');

    const actions = document.createElement('div');
    actions.className = 'memory-actions';

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'chip-btn' + (mem.star ? ' starred' : '');
    starBtn.setAttribute('aria-pressed', String(Boolean(mem.star)));
    starBtn.setAttribute('aria-label', mem.star ? 'Remove from favourites' : 'Add to favourites');
    starBtn.innerHTML = (mem.star ? ICONS.starFilled : ICONS.starOutline) + ' ' + (mem.star ? 'Starred' : 'Star');
    starBtn.addEventListener('click', e => {
      e.stopPropagation();
      toggleMemoryStar(mem.id);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'chip-btn delete';
    delBtn.setAttribute('aria-label', 'Delete ' + mem.title);
    delBtn.innerHTML = ICONS.trash + (opts.compact ? '' : ' Delete');
    delBtn.addEventListener('click', e => {
      e.stopPropagation();
      promptDeleteMemory(mem.id);
    });

    actions.appendChild(starBtn);
    actions.appendChild(delBtn);
    footer.appendChild(tags);
    footer.appendChild(actions);

    card.appendChild(mainBtn);
    card.appendChild(footer);
    return card;
  }

  /* Render Header / Counts / Wearable */
  function renderAllCounts() {
    const pendingCount = state.reminders.filter(r => !r.completed).length;
    const overdueCount = state.reminders.filter(isReminderOverdue).length;

    $('#statTotalMemories').textContent = String(state.memories.length);
    const starredCount = state.memories.filter(m => m.star).length;
    const audioCount = state.memories.filter(m => m.hasAudio).length;
    $('#statMemoriesFoot').textContent = starredCount + ' starred · ' + audioCount + ' audio';

    $('#statPendingReminders').textContent = String(pendingCount);
    const remFoot = $('#statRemindersFoot');
    if (overdueCount > 0) {
      remFoot.innerHTML = '<strong>' + overdueCount + ' overdue</strong> · Tap to review';
    } else if (pendingCount === 0) {
      remFoot.textContent = 'All caught up';
    } else {
      remFoot.textContent = 'No overdue tasks';
    }

    const navBadge = $('#navReminderBadge');
    if (pendingCount > 0) {
      navBadge.textContent = String(pendingCount);
      navBadge.classList.remove('hidden');
    } else {
      navBadge.classList.add('hidden');
    }
  }

  function renderWearableStatus() {
    const connected = Boolean(state.prefs.wearableConnected);
    const dotTop = $('#topDeviceDot');
    const labelTop = $('#topDeviceLabel');
    const iconBox = $('#wearableIconBox');
    const titleText = $('#wearableStatusTitle');
    const metaText = $('#wearableStatusMeta');
    const toggleBtn = $('#wearableToggleBtn');
    const syncBtn = $('#wearableSyncBtn');

    if (state.syncing) {
      dotTop.className = 'status-dot syncing';
      labelTop.textContent = 'Syncing…';
      titleText.textContent = 'Syncing with MEMORA Clip…';
      syncBtn.disabled = true;
      return;
    }

    syncBtn.disabled = !connected;
    if (connected) {
      dotTop.className = 'status-dot';
      labelTop.textContent = 'Connected · ' + state.prefs.batteryLevel + '%';
      iconBox.className = 'wearable-icon';
      titleText.textContent = 'MEMORA Clip · Connected';
      metaText.textContent = 'Battery ' + state.prefs.batteryLevel + '% · Simulated link · Last sync ' + relativeMinutesAgo(state.prefs.lastSyncedAt);
      toggleBtn.textContent = 'Disconnect';
    } else {
      dotTop.className = 'status-dot disconnected';
      labelTop.textContent = 'Offline';
      iconBox.className = 'wearable-icon offline';
      titleText.textContent = 'MEMORA Clip · Disconnected';
      metaText.textContent = 'Simulated link paused · Phone recording & local notes still work offline';
      toggleBtn.textContent = 'Reconnect';
    }
  }

  function renderHomeGreeting() {
    const name = (state.prefs.userName || 'Friend').trim();
    $('#homeGreeting').textContent = getGreeting() + ', ' + name;
    $('#homeDate').textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  }

  /* SCREEN 1: Home */
  function renderHome() {
    renderHomeGreeting();
    renderWearableStatus();
    renderAllCounts();

    const list = $('#recentMemoriesList');
    list.innerHTML = '';
    const recent = state.memories.slice(0, 4);
    if (recent.length === 0) {
      list.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
          '<div class="empty-icon">' + ICONS.mic + '</div>' +
          '<h3>No memories yet</h3>' +
          '<p>Tap the circular Record button or add a typed memory to begin building your personal timeline.</p>' +
        '</div>';
      return;
    }
    for (const mem of recent) {
      list.appendChild(createMemoryCard(mem, { compact: true }));
    }
  }

  /* SCREEN 2: Memory Timeline */
  function renderTimeline() {
    const query = state.timelineQuery.trim().toLowerCase();
    const filtered = state.memories.filter(m => {
      if (state.timelineStarredOnly && !m.star) return false;
      if (state.timelineCategory !== 'All' && m.category !== state.timelineCategory) return false;
      if (!query) return true;
      const haystack = [m.title, m.category, m.note, m.demo ? 'demo' : '', m.hasAudio ? 'audio recording' : ''].join(' ').toLowerCase();
      return haystack.includes(query);
    });

    $('#timelineCount').textContent = filtered.length + ' of ' + state.memories.length + ' memories';
    $('#timelineSearchClear').classList.toggle('hidden', !state.timelineQuery);

    const container = $('#timelineList');
    container.innerHTML = '';

    if (filtered.length === 0) {
      const emptyMsg = state.memories.length === 0
        ? 'Add your first note or record a moment to start your timeline.'
        : 'No memories match your current search or filters.';
      container.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-icon">' + ICONS.spark + '</div>' +
          '<h3>' + (state.memories.length === 0 ? 'Your timeline is empty' : 'No matches found') + '</h3>' +
          '<p>' + emptyMsg + '</p>' +
          (state.memories.length > 0 ? '<button type="button" class="btn btn-secondary btn-sm" id="resetFiltersBtn">Clear filters</button>' : '') +
        '</div>';
      const resetBtn = $('#resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.timelineQuery = '';
          state.timelineCategory = 'All';
          state.timelineStarredOnly = false;
          $('#timelineSearchInput').value = '';
          syncTimelineFilterButtons();
          renderTimeline();
        });
      }
      return;
    }

    // Group chronologically by day label
    const groups = new Map();
    for (const mem of filtered) {
      const label = dayGroupLabel(mem.date);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(mem);
    }

    for (const [label, items] of groups.entries()) {
      const groupEl = document.createElement('section');
      groupEl.className = 'timeline-group';
      const heading = document.createElement('h3');
      heading.className = 'timeline-group-label';
      heading.textContent = label + ' · ' + items.length;
      groupEl.appendChild(heading);

      const stack = document.createElement('div');
      stack.className = 'timeline-stack';
      for (const mem of items) {
        const wrap = document.createElement('div');
        wrap.className = 'timeline-item';
        wrap.appendChild(createMemoryCard(mem, { timeOnly: label === 'Today' || label === 'Yesterday' }));
        stack.appendChild(wrap);
      }
      groupEl.appendChild(stack);
      container.appendChild(groupEl);
    }
  }

  function syncTimelineFilterButtons() {
    $$('[data-filter-cat]').forEach(btn => {
      const active = btn.dataset.filterCat === state.timelineCategory;
      btn.setAttribute('aria-pressed', String(active));
    });
    $('#filterStarredBtn').setAttribute('aria-pressed', String(state.timelineStarredOnly));
  }

  /* Memory Mutations */
  function toggleMemoryStar(id) {
    const mem = state.memories.find(m => m.id === id);
    if (!mem) return;
    mem.star = !mem.star;
    persistMemories();
    if (state.activeDetailId === id) {
      renderDetailModalContent(mem);
    }
    showToast(mem.star ? 'Added to favourites' : 'Removed from favourites');
  }

  async function promptDeleteMemory(id) {
    const mem = state.memories.find(m => m.id === id);
    if (!mem) return;
    const confirmed = await confirmAction({
      title: 'Delete memory?',
      message: '“' + mem.title + '”' + (mem.hasAudio ? ' and its saved audio recording' : '') + ' will be permanently removed from this device.',
      confirmLabel: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    if (mem.audioId) {
      Storage.deleteAudioRecord(mem.audioId).catch(() => {});
    }
    state.memories = state.memories.filter(m => m.id !== id);
    if (state.activeDetailId === id) {
      closeDetailModal();
    }
    persistMemories();
    showToast('Memory deleted');
  }

  /* Add Text Memory Modal */
  function openAddMemoryModal(prefill) {
    const form = $('#addMemoryForm');
    form.reset();
    $('#addMemoryError').classList.add('hidden');
    if (prefill) {
      if (prefill.title) $('#newMemTitle').value = prefill.title;
      if (prefill.category) $('#newMemCategory').value = prefill.category;
      if (prefill.note) $('#newMemNote').value = prefill.note;
    }
    const dialog = $('#addMemoryDialog');
    if (!dialog.open) dialog.showModal();
    setTimeout(() => $('#newMemTitle').focus(), 40);
  }

  /* Memory Detail Modal */
  function revokeDetailAudioUrl() {
    if (state.detailAudioUrl) {
      URL.revokeObjectURL(state.detailAudioUrl);
      state.detailAudioUrl = null;
    }
  }

  async function renderDetailModalContent(mem) {
    revokeDetailAudioUrl();
    const badgesEl = $('#detailBadges');
    badgesEl.innerHTML =
      '<span class="badge ' + categoryClass(mem.category) + '">' + esc(categoryDisplay(mem.category)) + '</span>' +
      (mem.demo ? '<span class="badge badge-demo">Demo</span>' : '') +
      (mem.hasAudio ? '<span class="badge badge-audio">' + ICONS.mic + ' ' + AudioMod.formatDuration(mem.duration) + '</span>' : '');

    $('#detailTitle').textContent = mem.title;
    $('#detailTimestamp').textContent = formatTimestamp(mem.date) + (mem.consentConfirmed ? ' · Consent confirmed before recording' : '');

    const starBtn = $('#detailStarBtn');
    starBtn.innerHTML = (mem.star ? ICONS.starFilled : ICONS.starOutline) + ' ' + (mem.star ? 'Unstar' : 'Star');
    starBtn.className = 'btn btn-sm ' + (mem.star ? 'btn-primary' : 'btn-secondary');

    const viewPane = $('#detailViewPane');
    const editPane = $('#detailEditPane');
    viewPane.classList.toggle('hidden', state.isEditingDetail);
    editPane.classList.toggle('hidden', !state.isEditingDetail);
    $('#detailEditBtn').textContent = state.isEditingDetail ? 'Cancel edit' : 'Edit';

    if (state.isEditingDetail) {
      $('#editMemTitle').value = mem.title;
      $('#editMemCategory').value = mem.category;
      $('#editMemNote').value = mem.note;
      $('#editMemError').classList.add('hidden');
      return;
    }

    $('#detailNoteText').textContent = mem.note || (mem.hasAudio ? 'No written notes were added for this recording.' : 'No notes.');

    const audioBox = $('#detailAudioBox');
    const player = $('#detailAudioPlayer');
    const audioMeta = $('#detailAudioMeta');
    if (mem.hasAudio && mem.audioId) {
      audioBox.classList.remove('hidden');
      audioMeta.textContent = 'Loading audio from IndexedDB…';
      player.removeAttribute('src');
      try {
        const record = await Storage.getAudioRecord(mem.audioId);
        if (state.activeDetailId !== mem.id) return;
        if (record && record.blob) {
          state.detailAudioUrl = URL.createObjectURL(record.blob);
          player.src = state.detailAudioUrl;
          const kb = Math.max(1, Math.round(record.blob.size / 1024));
          audioMeta.textContent = 'Stored locally · ' + AudioMod.formatDuration(mem.duration) + ' · ' + kb + ' KB';
        } else {
          audioMeta.textContent = 'Audio file could not be found in local IndexedDB.';
        }
      } catch {
        audioMeta.textContent = 'Could not load audio recording from IndexedDB.';
      }
    } else {
      audioBox.classList.add('hidden');
      player.removeAttribute('src');
    }
  }

  function openMemoryDetail(id) {
    const mem = state.memories.find(m => m.id === id);
    if (!mem) return;
    state.activeDetailId = id;
    state.isEditingDetail = false;
    renderDetailModalContent(mem);
    const dialog = $('#detailDialog');
    if (!dialog.open) dialog.showModal();
  }

  function closeDetailModal() {
    const player = $('#detailAudioPlayer');
    if (player) {
      player.pause();
      player.removeAttribute('src');
    }
    revokeDetailAudioUrl();
    state.activeDetailId = null;
    state.isEditingDetail = false;
    const dialog = $('#detailDialog');
    if (dialog.open) dialog.close();
  }

  /* SCREEN 3: Recording Studio */
  function clearPendingAudio() {
    if (state.pendingAudio && state.pendingAudio.url) {
      URL.revokeObjectURL(state.pendingAudio.url);
    }
    state.pendingAudio = null;
    const player = $('#previewAudioPlayer');
    if (player) {
      player.pause();
      player.removeAttribute('src');
    }
  }

  function hideMicError() {
    $('#micErrorBanner').classList.add('hidden');
  }

  function showMicError(err) {
    $('#micErrorTitle').textContent = err.title || 'Microphone error';
    $('#micErrorMessage').textContent = err.message || 'Unable to access microphone.';
    $('#micErrorBanner').classList.remove('hidden');
  }

  function updateRecordingUI(recState) {
    const pill = $('#studioStatePill');
    const pillText = $('#studioStateText');
    const mainBtn = $('#recMainBtn');
    const pauseBtn = $('#recPauseBtn');
    const resetBtn = $('#recResetBtn');
    const hint = $('#transportHint');
    const consentInput = $('#consentCheckbox');
    const saveCard = $('#saveRecordingCard');

    pill.className = 'studio-state-pill';

    if (recState === 'idle') {
      pillText.textContent = 'Ready to capture';
      mainBtn.className = 'transport-main';
      mainBtn.innerHTML = ICONS.recordPlay;
      mainBtn.setAttribute('aria-label', 'Start recording');
      pauseBtn.classList.add('hidden');
      resetBtn.classList.add('hidden');
      consentInput.disabled = false;
      hint.textContent = consentInput.checked
        ? 'Consent confirmed. Tap the microphone to begin.'
        : 'Confirm participant consent above before recording.';
      saveCard.classList.add('hidden');
    } else if (recState === 'recording') {
      pill.classList.add('recording');
      pillText.textContent = 'Recording live';
      mainBtn.className = 'transport-main stop-mode';
      mainBtn.innerHTML = ICONS.stopSquare;
      mainBtn.setAttribute('aria-label', 'Stop recording');
      pauseBtn.classList.remove('hidden');
      pauseBtn.innerHTML = ICONS.pause + ' Pause';
      resetBtn.classList.add('hidden');
      consentInput.disabled = true;
      hint.textContent = 'Speak clearly. Audio stays on this device in IndexedDB.';
      saveCard.classList.add('hidden');
    } else if (recState === 'paused') {
      pill.classList.add('paused');
      pillText.textContent = 'Paused';
      mainBtn.className = 'transport-main stop-mode';
      mainBtn.innerHTML = ICONS.stopSquare;
      mainBtn.setAttribute('aria-label', 'Stop recording');
      pauseBtn.classList.remove('hidden');
      pauseBtn.innerHTML = ICONS.play + ' Resume';
      resetBtn.classList.remove('hidden');
      consentInput.disabled = true;
      hint.textContent = 'Recording paused. Resume or stop to review and save.';
    } else if (recState === 'stopped') {
      pillText.textContent = 'Ready to save';
      mainBtn.className = 'transport-main';
      mainBtn.innerHTML = ICONS.recordPlay;
      mainBtn.setAttribute('aria-label', 'Record again');
      pauseBtn.classList.add('hidden');
      resetBtn.classList.remove('hidden');
      consentInput.disabled = false;
      hint.textContent = 'Listen to your recording and save it on the right.';
      saveCard.classList.remove('hidden');
    }
  }

  function initRecorder() {
    state.recorder = new AudioMod.AudioRecorderController({
      canvas: $('#waveformCanvas'),
      onStateChange: updateRecordingUI,
      onTick: seconds => {
        $('#recTimer').textContent = AudioMod.formatDuration(seconds);
      },
      onComplete: ({ blob, duration, mimeType }) => {
        clearPendingAudio();
        const url = URL.createObjectURL(blob);
        state.pendingAudio = { blob, duration, mimeType, url };
        const player = $('#previewAudioPlayer');
        player.src = url;
        const kb = Math.max(1, Math.round(blob.size / 1024));
        $('#previewAudioMeta').textContent = AudioMod.formatDuration(duration) + ' · ' + kb + ' KB';
        $('#recSaveError').classList.add('hidden');
        $('#recTitleInput').value = '';
        $('#recNoteInput').value = '';
        setTimeout(() => $('#recTitleInput').focus(), 60);
      },
      onError: err => {
        showMicError(err);
      }
    });
    state.recorder.initVisuals($('#waveformCanvas'));
    updateRecordingUI('idle');
  }

  async function handleRecordMainClick() {
    const rec = state.recorder;
    if (!rec) return;

    if (rec.state === 'recording' || rec.state === 'paused') {
      rec.stop();
      return;
    }

    hideMicError();
    const consentInput = $('#consentCheckbox');
    const consentCard = $('#consentCard');
    if (!consentInput.checked) {
      consentCard.classList.remove('attention');
      void consentCard.offsetWidth; // trigger reflow for animation restart
      consentCard.classList.add('attention');
      $('#transportHint').textContent = 'Please tick the consent box above before starting.';
      showToast('Confirm consent before recording', { warn: true });
      return;
    }

    clearPendingAudio();
    await rec.start();
  }

  async function handleSaveRecording(e) {
    e.preventDefault();
    const title = $('#recTitleInput').value.trim();
    const category = $('#recCategoryInput').value;
    const note = $('#recNoteInput').value.trim();
    const errEl = $('#recSaveError');

    if (!state.pendingAudio || !state.pendingAudio.blob) {
      errEl.textContent = 'No audio recording found. Record a clip first.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!title) {
      errEl.textContent = 'Please give this recording a title before saving.';
      errEl.classList.remove('hidden');
      $('#recTitleInput').focus();
      return;
    }

    errEl.classList.add('hidden');
    const saveBtn = $('#saveRecordingBtn');
    window.MemoraUI.busy(saveBtn, true);

    const audioId = Storage.uid('aud');
    try {
      await Storage.saveAudioBlob(audioId, state.pendingAudio.blob, {
        mimeType: state.pendingAudio.mimeType,
        duration: state.pendingAudio.duration
      });
    } catch (err) {
      window.MemoraUI.busy(saveBtn, false);
      errEl.textContent = 'Could not store audio in IndexedDB: ' + (err.message || 'storage unavailable');
      errEl.classList.remove('hidden');
      return;
    }

    const newMemory = {
      id: Storage.uid('mem'),
      title,
      category,
      note: note || 'Audio memory captured with consent.',
      star: false,
      demo: false,
      date: Date.now(),
      hasAudio: true,
      audioId,
      duration: state.pendingAudio.duration,
      consentConfirmed: true
    };

    const next = window.MemoraUI.saveDraft(Storage, state.memories, newMemory, errEl);
    if (!next) {
      await Storage.deleteAudioRecord(audioId).catch(() => {
        errEl.textContent += ' An unlinked audio copy may remain in browser storage.';
      });
      window.MemoraUI.busy(saveBtn, false);
      return;
    }
    state.memories = next;
    clearPendingAudio();
    state.recorder.reset();
    $('#saveRecordingForm').reset();
    window.MemoraUI.busy(saveBtn, false);
    refreshMemories();

    showToast('Recording saved to your timeline', {
      actionLabel: 'View',
      onAction: () => {
        navigateTo('timeline');
        openMemoryDetail(newMemory.id);
      }
    });
  }

  /* SCREEN 4: Smart Reminders */
  function setDefaultReminderDateTime() {
    const now = new Date(Date.now() + 2 * 3600 * 1000);
    const pad = n => String(n).padStart(2, '0');
    $('#remDateInput').value = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    $('#remTimeInput').value = pad(now.getHours()) + ':00';
  }

  function renderReminders() {
    const sorted = state.reminders.slice().sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const aOver = isReminderOverdue(a);
      const bOver = isReminderOverdue(b);
      if (aOver !== bOver) return aOver ? -1 : 1;
      return reminderDueTimestamp(a) - reminderDueTimestamp(b);
    });

    const overdueCount = state.reminders.filter(isReminderOverdue).length;
    const pendingCount = state.reminders.filter(r => !r.completed).length;
    const doneCount = state.reminders.filter(r => r.completed).length;

    $('#remSummaryBar').innerHTML =
      '<span class="badge badge-lecture">' + pendingCount + ' pending</span>' +
      (overdueCount > 0 ? '<span class="badge badge-overdue">' + overdueCount + ' overdue</span>' : '') +
      '<span class="badge badge-done">' + doneCount + ' completed</span>';

    const filtered = sorted.filter(r => {
      if (state.reminderFilter === 'Pending') return !r.completed;
      if (state.reminderFilter === 'Overdue') return isReminderOverdue(r);
      if (state.reminderFilter === 'Completed') return r.completed;
      return true;
    });

    const list = $('#reminderList');
    list.innerHTML = '';

    if (filtered.length === 0) {
      list.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-icon">' + ICONS.check + '</div>' +
          '<h3>No reminders here</h3>' +
          '<p>' + (state.reminderFilter === 'All' ? 'Create a reminder with a date and time to keep track of commitments.' : 'No reminders match the “' + esc(state.reminderFilter) + '” filter.') + '</p>' +
        '</div>';
      return;
    }

    for (const rem of filtered) {
      const overdue = isReminderOverdue(rem);
      const card = document.createElement('article');
      card.className = 'reminder-card' + (rem.completed ? ' completed' : (overdue ? ' overdue' : ''));
      card.dataset.reminderId = rem.id;

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'check-btn';
      checkBtn.setAttribute('aria-pressed', String(Boolean(rem.completed)));
      checkBtn.setAttribute('aria-label', rem.completed ? 'Mark as incomplete: ' + rem.title : 'Mark as completed: ' + rem.title);
      checkBtn.innerHTML = ICONS.check;
      checkBtn.addEventListener('click', () => {
        rem.completed = !rem.completed;
        persistReminders();
        showToast(rem.completed ? 'Reminder completed' : 'Reminder reopened');
      });

      const body = document.createElement('div');
      body.className = 'reminder-body';
      body.innerHTML =
        '<h3 class="reminder-title">' + esc(rem.title) + '</h3>' +
        (rem.note ? '<p class="reminder-note">' + esc(rem.note) + '</p>' : '') +
        '<div class="reminder-meta">' +
          (overdue ? '<span class="badge badge-overdue">Overdue</span>' : '') +
          (rem.completed ? '<span class="badge badge-done">Done</span>' : '') +
          (rem.demo ? '<span class="badge badge-demo">Demo</span>' : '') +
          '<span class="reminder-due' + (overdue ? ' overdue' : '') + '">' + ICONS.clock + ' ' + esc(formatRelativeDue(rem)) + '</span>' +
        '</div>';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'reminder-delete';
      delBtn.setAttribute('aria-label', 'Delete reminder: ' + rem.title);
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener('click', async () => {
        const ok = await confirmAction({
          title: 'Delete reminder?',
          message: 'Remove “' + rem.title + '” from your reminders list?',
          confirmLabel: 'Delete',
          danger: true
        });
        if (!ok) return;
        state.reminders = state.reminders.filter(item => item.id !== rem.id);
        persistReminders();
        showToast('Reminder deleted');
      });

      card.appendChild(checkBtn);
      card.appendChild(body);
      card.appendChild(delBtn);
      list.appendChild(card);
    }
  }

  /* SCREEN 5: Ask MEMORA (Local Keyword Search) */
  function scrollChatToBottom() {
    const box = $('#chatMessages');
    if (box) {
      requestAnimationFrame(() => {
        box.scrollTop = box.scrollHeight;
      });
    }
  }

  function renderChat() {
    const container = $('#chatMessages');
    container.innerHTML = '';

    // Always lead with transparent welcome message
    const welcome = document.createElement('div');
    welcome.className = 'chat-bubble assistant';
    welcome.innerHTML =
      '<strong>Ask MEMORA · Local Keyword Search</strong>' +
      '<p style="margin-top:4px;">Ask about something you saved — like deadlines, lectures, or meetings. I search only your local memories and link straight to the original note. I never guess or invent answers.</p>';
    container.appendChild(welcome);

    for (const msg of state.chat) {
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble ' + msg.role;
      if (msg.role === 'user') {
        bubble.textContent = msg.text;
      } else {
        const summaryP = document.createElement('p');
        summaryP.textContent = msg.text;
        bubble.appendChild(summaryP);

        if (Array.isArray(msg.matches) && msg.matches.length > 0) {
          const sourceList = document.createElement('div');
          sourceList.className = 'source-list';
          for (const match of msg.matches) {
            const liveMem = state.memories.find(m => m.id === match.memoryId);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'source-card';
            if (!liveMem) {
              btn.disabled = true;
              btn.innerHTML =
                '<div class="source-card-top"><span class="badge badge-demo">Deleted source</span></div>' +
                '<strong>' + esc(match.title) + '</strong>' +
                '<p>This original memory is no longer saved on this device.</p>';
            } else {
              btn.innerHTML =
                '<div class="source-card-top">' +
                  '<span class="badge ' + categoryClass(liveMem.category) + '">' + esc(categoryDisplay(liveMem.category)) + '</span>' +
                  (liveMem.demo ? '<span class="badge badge-demo">Demo</span>' : '') +
                  '<span style="color:var(--ink-400);margin-left:auto;">' + esc(formatTimestamp(liveMem.date)) + '</span>' +
                '</div>' +
                '<strong>' + Search.highlightTerms(liveMem.title, match.terms) + '</strong>' +
                '<p>' + Search.highlightTerms(match.snippet, match.terms) + '</p>' +
                '<span class="source-cta">Open original memory →</span>';
              btn.addEventListener('click', () => openMemoryDetail(liveMem.id));
            }
            sourceList.appendChild(btn);
          }
          bubble.appendChild(sourceList);
        }
      }
      container.appendChild(bubble);
    }

    scrollChatToBottom();
  }

  function handleAskSubmit(rawText) {
    const query = String(rawText || '').trim();
    if (!query) return;
    $('#askInput').value = '';

    const result = Search.askMemories(query, state.memories);
    state.chat.push({ role: 'user', text: query, at: Date.now() });
    state.chat.push({
      role: 'assistant',
      text: result.summary,
      matches: result.matches.map(m => ({
        memoryId: m.memory.id,
        title: m.memory.title,
        snippet: m.snippet,
        terms: m.matchedTerms
      })),
      at: Date.now()
    });
    Storage.saveChat(state.chat);
    renderChat();
  }

  /* Simulated Wearable Actions */
  function toggleWearableConnection() {
    if (state.syncing) return;
    state.prefs.wearableConnected = !state.prefs.wearableConnected;
    if (state.prefs.wearableConnected) {
      state.prefs.lastSyncedAt = Date.now();
      showToast('MEMORA Clip reconnected (simulated)');
    } else {
      showToast('MEMORA Clip disconnected');
    }
    persistPrefs();
  }

  function simulateWearableSync() {
    if (!state.prefs.wearableConnected || state.syncing) return;
    state.syncing = true;
    renderWearableStatus();
    setTimeout(() => {
      state.syncing = false;
      state.prefs.lastSyncedAt = Date.now();
      persistPrefs();
      showToast('Clip synced · All local memories up to date');
    }, 900);
  }

  /* Settings Modal */
  function openSettingsModal() {
    $('#prefUserName').value = state.prefs.userName || 'Hrigarth';
    $('#prefStorageStatus').textContent = Storage.isAvailable()
      ? 'localStorage active · Audio stored in IndexedDB · 100% on-device'
      : 'Session-only mode · Browser storage unavailable';
    const dialog = $('#settingsDialog');
    if (!dialog.open) dialog.showModal();
  }

  /* Wire Events */
  function bindEvents() {
    // Bottom nav & brand & screen jump shortcuts
    $$('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
    });
    $$('[data-goto]').forEach(el => {
      el.addEventListener('click', () => navigateTo(el.dataset.goto));
    });

    // Home actions
    $('#homeAddNoteBtn').addEventListener('click', () => openAddMemoryModal());
    $('#timelineAddNoteBtn').addEventListener('click', () => openAddMemoryModal());
    $('#wearableToggleBtn').addEventListener('click', toggleWearableConnection);
    $('#wearableSyncBtn').addEventListener('click', simulateWearableSync);
    $('#topDevicePill').addEventListener('click', () => {
      if (state.prefs.wearableConnected) simulateWearableSync();
      else toggleWearableConnection();
    });
    $('#settingsBtn').addEventListener('click', openSettingsModal);

    // Timeline search & filters
    $('#timelineSearchInput').addEventListener('input', e => {
      state.timelineQuery = e.target.value;
      renderTimeline();
    });
    $('#timelineSearchClear').addEventListener('click', () => {
      state.timelineQuery = '';
      $('#timelineSearchInput').value = '';
      renderTimeline();
      $('#timelineSearchInput').focus();
    });
    $$('[data-filter-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.timelineCategory = btn.dataset.filterCat;
        syncTimelineFilterButtons();
        renderTimeline();
      });
    });
    $('#filterStarredBtn').addEventListener('click', () => {
      state.timelineStarredOnly = !state.timelineStarredOnly;
      syncTimelineFilterButtons();
      renderTimeline();
    });

    // Recording studio
    const consentInput = $('#consentCheckbox');
    consentInput.addEventListener('change', () => {
      $('#consentCard').classList.toggle('confirmed', consentInput.checked);
      $('#consentCard').classList.remove('attention');
      if (state.recorder && state.recorder.state === 'idle') {
        $('#transportHint').textContent = consentInput.checked
          ? 'Consent confirmed. Tap the microphone to begin.'
          : 'Confirm participant consent above before recording.';
      }
    });
    $('#recMainBtn').addEventListener('click', handleRecordMainClick);
    $('#recPauseBtn').addEventListener('click', () => {
      if (!state.recorder) return;
      if (state.recorder.state === 'recording') state.recorder.pause();
      else if (state.recorder.state === 'paused') state.recorder.resume();
    });
    $('#recResetBtn').addEventListener('click', async () => {
      if (!state.recorder) return;
      if (state.pendingAudio || state.recorder.state === 'paused') {
        const ok = await confirmAction({
          title: 'Discard recording?',
          message: 'This unsaved audio clip will be cleared.',
          confirmLabel: 'Discard',
          danger: true
        });
        if (!ok) return;
      }
      clearPendingAudio();
      state.recorder.reset();
      hideMicError();
    });
    $('#saveRecordingForm').addEventListener('submit', handleSaveRecording);
    $('#discardRecordingBtn').addEventListener('click', async () => {
      const ok = await confirmAction({
        title: 'Discard recording?',
        message: 'This unsaved audio clip will not be saved.',
        confirmLabel: 'Discard',
        danger: true
      });
      if (!ok) return;
      clearPendingAudio();
      state.recorder.reset();
      showToast('Recording discarded');
    });
    $('#micRetryBtn').addEventListener('click', handleRecordMainClick);
    $('#micWriteNoteBtn').addEventListener('click', () => openAddMemoryModal());

    // Reminders form & filters
    $('#reminderForm').addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#remTitleInput').value.trim();
      const dueDate = $('#remDateInput').value;
      const dueTime = $('#remTimeInput').value || '09:00';
      const note = $('#remNoteInput').value.trim();
      const errEl = $('#remFormError');

      if (!title || !dueDate) {
        errEl.textContent = 'Please enter a reminder title and choose a date.';
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      state.reminders.push({
        id: Storage.uid('rem'),
        title,
        note,
        dueDate,
        dueTime,
        completed: false,
        demo: false,
        createdAt: Date.now()
      });
      $('#reminderForm').reset();
      setDefaultReminderDateTime();
      persistReminders();
      showToast('Reminder added');
    });

    $$('[data-rem-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.reminderFilter = btn.dataset.remFilter;
        $$('[data-rem-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderReminders();
      });
    });

    // Ask MEMORA
    $('#askForm').addEventListener('submit', e => {
      e.preventDefault();
      handleAskSubmit($('#askInput').value);
    });
    $$('[data-suggestion]').forEach(chip => {
      chip.addEventListener('click', () => handleAskSubmit(chip.dataset.suggestion));
    });
    $('#clearChatBtn').addEventListener('click', async () => {
      if (state.chat.length === 0) return;
      const ok = await confirmAction({
        title: 'Clear search history?',
        message: 'This clears your Ask MEMORA conversation. Your saved memories stay intact.',
        confirmLabel: 'Clear chat',
        danger: false
      });
      if (!ok) return;
      state.chat = [];
      Storage.saveChat(state.chat);
      renderChat();
    });

    // Add memory modal
    $('#addMemoryCloseBtn').addEventListener('click', () => $('#addMemoryDialog').close());
    $('#addMemoryCancelBtn').addEventListener('click', () => $('#addMemoryDialog').close());
    $('#addMemoryForm').addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#newMemTitle').value.trim();
      const note = $('#newMemNote').value.trim();
      const category = $('#newMemCategory').value;
      const errEl = $('#addMemoryError');

      if (!title || !note) {
        errEl.textContent = 'Enter both a title and a note before saving.';
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');

      const newMem = {
        id: Storage.uid('mem'),
        title,
        category,
        note,
        star: false,
        demo: false,
        date: Date.now(),
        hasAudio: false,
        audioId: null,
        duration: 0,
        consentConfirmed: false
      };
      const next = window.MemoraUI.saveDraft(Storage, state.memories, newMem, errEl);
      if (!next) return;
      state.memories = next;
      $('#addMemoryDialog').close();
      refreshMemories();
      showToast('Memory saved', {
        actionLabel: 'Timeline',
        onAction: () => navigateTo('timeline')
      });
    });

    // Detail modal
    $('#detailCloseBtn').addEventListener('click', closeDetailModal);
    $('#detailDialog').addEventListener('cancel', e => {
      e.preventDefault();
      closeDetailModal();
    });
    $('#detailStarBtn').addEventListener('click', () => {
      if (state.activeDetailId) toggleMemoryStar(state.activeDetailId);
    });
    $('#detailDeleteBtn').addEventListener('click', () => {
      if (state.activeDetailId) promptDeleteMemory(state.activeDetailId);
    });
    $('#detailEditBtn').addEventListener('click', () => {
      const mem = state.memories.find(m => m.id === state.activeDetailId);
      if (!mem) return;
      state.isEditingDetail = !state.isEditingDetail;
      renderDetailModalContent(mem);
    });
    $('#detailEditForm').addEventListener('submit', e => {
      e.preventDefault();
      const mem = state.memories.find(m => m.id === state.activeDetailId);
      if (!mem) return;
      const title = $('#editMemTitle').value.trim();
      const note = $('#editMemNote').value.trim();
      const category = $('#editMemCategory').value;
      if (!title || (!note && !mem.hasAudio)) {
        $('#editMemError').textContent = 'Title and note cannot be blank.';
        $('#editMemError').classList.remove('hidden');
        return;
      }
      mem.title = title;
      mem.category = category;
      mem.note = note;
      state.isEditingDetail = false;
      persistMemories();
      renderDetailModalContent(mem);
      showToast('Memory updated');
    });
    $('#detailRemindBtn').addEventListener('click', () => {
      const mem = state.memories.find(m => m.id === state.activeDetailId);
      if (!mem) return;
      closeDetailModal();
      navigateTo('reminders');
      $('#remTitleInput').value = 'Follow up: ' + mem.title;
      $('#remNoteInput').value = (mem.note || '').slice(0, 120);
      $('#remTitleInput').focus();
    });

    // Settings modal
    $('#settingsCloseBtn').addEventListener('click', () => $('#settingsDialog').close());
    $('#settingsForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#prefUserName').value.trim();
      state.prefs.userName = name || 'Friend';
      persistPrefs();
      $('#settingsDialog').close();
      showToast('Preferences saved');
    });

    // Confirm modal
    $('#confirmCancelBtn').addEventListener('click', () => closeConfirm(false));
    $('#confirmOkBtn').addEventListener('click', () => closeConfirm(true));
    $('#confirmDialog').addEventListener('cancel', e => {
      e.preventDefault();
      closeConfirm(false);
    });

    // Click backdrop to close dialogs
    $$('dialog.modal').forEach(dialog => {
      dialog.addEventListener('click', e => {
        if (e.target === dialog) {
          if (dialog.id === 'detailDialog') closeDetailModal();
          else if (dialog.id === 'confirmDialog') closeConfirm(false);
          else dialog.close();
        }
      });
    });

    // Refresh overdue status periodically (every minute)
    setInterval(() => {
      renderAllCounts();
      if (state.activeScreen === 'reminders') renderReminders();
    }, 60000);

    // Resize waveform on viewport change
    window.addEventListener('resize', () => {
      if (state.recorder && state.activeScreen === 'record') {
        state.recorder.waveform.resize();
      }
    });
  }

  /* Boot */
  function init() {
    buildHeroRings();
    setDefaultReminderDateTime();
    syncTimelineFilterButtons();
    renderHome();
    renderTimeline();
    renderReminders();
    renderChat();
    initRecorder();
    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

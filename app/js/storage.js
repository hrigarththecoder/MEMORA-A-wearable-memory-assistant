/* MEMORA Storage Layer
 * - localStorage: user preferences, text memories, reminders, chat history
 * - IndexedDB: recorded audio blobs (large binary files)
 * - Seamlessly migrates legacy 'memora.v1' entries if present.
 */

(function (global) {
  'use strict';

  const KEYS = {
    memories: 'memora.memories.v2',
    legacyMemories: 'memora.v1',
    reminders: 'memora.reminders.v2',
    prefs: 'memora.prefs.v2',
    chat: 'memora.chat.v2'
  };

  const IDB_NAME = 'memora-audio-db';
  const IDB_VERSION = 1;
  const IDB_STORE = 'recordings';

  let storageAvailable = true;

  function uid(prefix) {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return prefix + '_' + global.crypto.randomUUID();
    }
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function safeRead(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      storageAvailable = false;
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function buildDemoMemories() {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;
    return [
      {
        id: 'demo_python_lecture',
        title: 'Python assignment',
        category: 'Lecture',
        note: 'Report due Friday. The demo is still on Monday. Remember to include error handling examples and unit test screenshots.',
        star: true,
        demo: true,
        date: now - 2 * hour,
        hasAudio: false,
        audioId: null,
        duration: 0,
        consentConfirmed: false
      },
      {
        id: 'demo_apex_review',
        title: 'APEX design review',
        category: 'Meeting',
        note: 'Test the race map on a smaller phone before the next demo. Team agreed to simplify the navigation bar and boost contrast outdoors.',
        star: false,
        demo: true,
        date: now - 6 * hour,
        hasAudio: false,
        audioId: null,
        duration: 0,
        consentConfirmed: false
      },
      {
        id: 'demo_commute_thought',
        title: 'A thought for the commute',
        category: 'Personal',
        note: 'Sketch a magnetic clip for the MEMORA wearable prototype so it attaches securely to a collar without blocking the microphone grille.',
        star: true,
        demo: true,
        date: now - 1 * day - 3 * hour,
        hasAudio: false,
        audioId: null,
        duration: 0,
        consentConfirmed: false
      },
      {
        id: 'demo_systems_seminar',
        title: 'Embedded audio seminar',
        category: 'Lecture',
        note: 'Professor suggested comparing MEMS microphones for low-power wake words. Reading list posted in course portal before Wednesday.',
        star: false,
        demo: true,
        date: now - 3 * day - 2 * hour,
        hasAudio: false,
        audioId: null,
        duration: 0,
        consentConfirmed: false
      }
    ];
  }

  function buildDemoReminders() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const toLocalDate = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const toLocalTime = d => pad(d.getHours()) + ':' + pad(d.getMinutes());

    const overdueDate = new Date(now.getTime() - 3 * 3600 * 1000);
    const soonDate = new Date(now.getTime() + 4 * 3600 * 1000);
    const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
    tomorrow.setHours(10, 0, 0, 0);

    return [
      {
        id: 'demo_rem_overdue',
        title: 'Upload Python lab outline',
        note: 'Draft sections before Friday report deadline.',
        dueDate: toLocalDate(overdueDate),
        dueTime: toLocalTime(overdueDate),
        completed: false,
        demo: true,
        createdAt: now.getTime() - 24 * 3600 * 1000
      },
      {
        id: 'demo_rem_review',
        title: 'Test race map on compact phone',
        note: 'Follow-up from APEX design review meeting.',
        dueDate: toLocalDate(soonDate),
        dueTime: toLocalTime(soonDate),
        completed: false,
        demo: true,
        createdAt: now.getTime() - 5 * 3600 * 1000
      },
      {
        id: 'demo_rem_sketch',
        title: 'Sketch magnetic clip enclosure',
        note: 'Compare two collar mounting angles for MEMORA.',
        dueDate: toLocalDate(tomorrow),
        dueTime: '10:00',
        completed: false,
        demo: true,
        createdAt: now.getTime() - 2 * 3600 * 1000
      }
    ];
  }

  function normalizeMemory(item, index) {
    const validCategories = ['Lecture', 'Meeting', 'Personal'];
    const cat = validCategories.includes(item.category) ? item.category : 'Personal';
    return {
      id: item.id || ('migrated_' + Date.now().toString(36) + '_' + index),
      title: String(item.title || 'Untitled memory').trim(),
      category: cat,
      note: String(item.note || '').trim(),
      star: Boolean(item.star),
      demo: Boolean(item.demo),
      date: typeof item.date === 'number' ? item.date : Date.now(),
      hasAudio: Boolean(item.hasAudio && item.audioId),
      audioId: item.audioId || null,
      duration: Number(item.duration) || 0,
      consentConfirmed: Boolean(item.consentConfirmed)
    };
  }

  function loadMemories() {
    const stored = safeRead(KEYS.memories, null);
    if (Array.isArray(stored)) {
      return stored.map(normalizeMemory).sort((a, b) => b.date - a.date);
    }
    // Check legacy v1 key from the initial prototype
    const legacy = safeRead(KEYS.legacyMemories, null);
    if (Array.isArray(legacy) && legacy.length > 0) {
      const migrated = legacy.map(normalizeMemory).sort((a, b) => b.date - a.date);
      safeWrite(KEYS.memories, migrated);
      return migrated;
    }
    const demos = buildDemoMemories();
    safeWrite(KEYS.memories, demos);
    return demos;
  }

  function saveMemories(memories) {
    return safeWrite(KEYS.memories, memories);
  }

  function loadReminders() {
    const stored = safeRead(KEYS.reminders, null);
    if (Array.isArray(stored)) return stored;
    const demos = buildDemoReminders();
    safeWrite(KEYS.reminders, demos);
    return demos;
  }

  function saveReminders(reminders) {
    return safeWrite(KEYS.reminders, reminders);
  }

  function defaultPrefs() {
    return {
      userName: 'Hrigarth',
      wearableConnected: true,
      batteryLevel: 84,
      lastSyncedAt: Date.now() - 8 * 60 * 1000
    };
  }

  function loadPrefs() {
    return Object.assign(defaultPrefs(), safeRead(KEYS.prefs, {}));
  }

  function savePrefs(prefs) {
    return safeWrite(KEYS.prefs, prefs);
  }

  function loadChat() {
    const stored = safeRead(KEYS.chat, null);
    return Array.isArray(stored) ? stored : [];
  }

  function saveChat(messages) {
    return safeWrite(KEYS.chat, messages.slice(-40));
  }

  /* =========================================================
     IndexedDB Audio Repository
     ========================================================= */
  function openAudioDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB is not supported in this browser.'));
        return;
      }
      const req = global.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open audio database.'));
    });
  }

  async function saveAudioBlob(id, blob, meta) {
    const db = await openAudioDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put({
        id,
        blob,
        mimeType: (meta && meta.mimeType) || blob.type || 'audio/webm',
        duration: (meta && meta.duration) || 0,
        createdAt: Date.now()
      });
      tx.oncomplete = () => {
        db.close();
        resolve(id);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to save audio recording.'));
      };
    });
  }

  async function getAudioRecord(id) {
    if (!id) return null;
    const db = await openAudioDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => {
        db.close();
        resolve(req.result || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error || new Error('Failed to load audio recording.'));
      };
    });
  }

  async function deleteAudioRecord(id) {
    if (!id) return;
    const db = await openAudioDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to delete audio recording.'));
      };
    });
  }

  global.MemoraStorage = {
    uid,
    isAvailable: () => storageAvailable,
    loadMemories,
    saveMemories,
    loadReminders,
    saveReminders,
    loadPrefs,
    savePrefs,
    loadChat,
    saveChat,
    saveAudioBlob,
    getAudioRecord,
    deleteAudioRecord
  };
})(window);

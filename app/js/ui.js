// Shared recording and note feedback. Leave drafts open on write failure.
window.MemoraUI = {
  busy(button, pending) {
    button.disabled = pending;
    button.setAttribute('aria-busy', String(pending));
    button.textContent = pending ? 'Saving…' : 'Save recording';
  },
  saveDraft(storage, memories, draft, error) {
    const next = [draft, ...memories].sort((a,b) => b.date - a.date);
    if (storage.saveMemories(next)) {
      error.classList.add('hidden');
      return next;
    }
    error.textContent = 'Could not save. Free up browser storage or allow site data, then try again. Keep this page open to retain your draft.';
    error.setAttribute('role', 'alert');
    error.classList.remove('hidden');
    return null;
  }
};

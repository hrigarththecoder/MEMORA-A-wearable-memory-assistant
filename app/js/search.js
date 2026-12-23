/* MEMORA Local Keyword Search Engine ("Ask MEMORA")
 * Transparent local-only matching — NEVER fabricates answers.
 * Retrieves exact excerpts and original source memories using weighted keyword scoring.
 */

(function (global) {
  'use strict';

  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'what', 'when', 'where', 'who', 'whom', 'which', 'why', 'how',
    'did', 'do', 'does', 'done', 'can', 'could', 'should', 'would', 'will',
    'i', 'me', 'my', 'mine', 'you', 'your', 'we', 'our', 'they', 'their',
    'it', 'its', 'this', 'that', 'these', 'those', 'in', 'on', 'at', 'to',
    'for', 'from', 'of', 'by', 'with', 'about', 'into', 'over', 'after',
    'before', 'and', 'or', 'but', 'if', 'so', 'as', 'any', 'some', 'all',
    'tell', 'show', 'find', 'search', 'list', 'give', 'remember', 'recall',
    'saved', 'note', 'notes', 'memory', 'memories', 'have', 'has', 'had',
    'there', 'here', 'just', 'very', 'more', 'please', 'hello', 'hi', 'hey'
  ]);

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function tokenize(query) {
    const cleaned = String(query || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
      .split(/\s+/)
      .map(t => t.trim())
      .filter(Boolean);

    const meaningful = cleaned.filter(t => t.length > 1 && !STOP_WORDS.has(t));
    // Deduplicate while keeping order
    return Array.from(new Set(meaningful.length ? meaningful : cleaned.filter(t => t.length > 1)));
  }

  function highlightTerms(text, terms) {
    const safe = escapeHtml(text);
    if (!terms || terms.length === 0) return safe;
    const escapedTerms = terms
      .slice()
      .sort((a, b) => b.length - a.length)
      .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp('(' + escapedTerms.join('|') + ')', 'gi');
    return safe.replace(regex, '<mark>$1</mark>');
  }

  function extractSnippet(text, terms, maxLen) {
    const limit = maxLen || 160;
    const source = String(text || '').trim();
    if (source.length <= limit) return source;
    const lower = source.toLowerCase();
    let firstIdx = -1;
    for (const term of terms) {
      const idx = lower.indexOf(term);
      if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
        firstIdx = idx;
      }
    }
    if (firstIdx === -1 || firstIdx < 40) {
      return source.slice(0, limit).trim() + '…';
    }
    const start = Math.max(0, firstIdx - 42);
    const end = Math.min(source.length, start + limit);
    return (start > 0 ? '…' : '') + source.slice(start, end).trim() + (end < source.length ? '…' : '');
  }

  function askMemories(query, memories) {
    const rawQuery = String(query || '').trim();
    if (!rawQuery) {
      return {
        query: '',
        terms: [],
        matches: [],
        summary: 'Type a keyword or question about your saved memories to search locally.'
      };
    }

    const qLower = rawQuery.toLowerCase();
    const terms = tokenize(rawQuery);
    const wantsStarred = /\b(star|starred|fav|favourite|favorite|favourites|favorites|important)\b/i.test(rawQuery);
    const wantsAudio = /\b(audio|recording|recordings|voice|recorded)\b/i.test(rawQuery);

    if (terms.length === 0 && !wantsStarred && !wantsAudio) {
      return {
        query: rawQuery,
        terms: [],
        matches: [],
        summary: 'I need a specific keyword (like "Friday", "Python", "APEX", or "clip") to search your saved memories locally. I never invent answers.'
      };
    }

    const scored = [];
    for (const mem of memories) {
      const titleLower = String(mem.title || '').toLowerCase();
      const noteLower = String(mem.note || '').toLowerCase();
      const catLower = String(mem.category || '').toLowerCase();
      const combined = titleLower + ' ' + noteLower + ' ' + catLower;

      let score = 0;
      const matchedTerms = [];

      // Exact phrase bonus
      if (qLower.length >= 4 && combined.includes(qLower)) {
        score += 12;
      }

      for (const term of terms) {
        let termMatched = false;
        if (titleLower.includes(term)) {
          score += 5;
          termMatched = true;
        }
        if (catLower.includes(term)) {
          score += 4;
          termMatched = true;
        }
        if (noteLower.includes(term)) {
          score += 3;
          termMatched = true;
        }
        // Simple singular/plural tolerant check
        if (!termMatched && term.length > 3) {
          const stem = term.endsWith('s') ? term.slice(0, -1) : term;
          if (stem.length > 2 && combined.includes(stem)) {
            score += 2;
            termMatched = true;
          }
        }
        if (termMatched) matchedTerms.push(term);
      }

      if (wantsStarred && mem.star && terms.length <= 1) {
        score += 6;
      }
      if (wantsAudio && mem.hasAudio && terms.length <= 1) {
        score += 6;
      }

      if (score > 0) {
        scored.push({
          memory: mem,
          score,
          matchedTerms: matchedTerms.length ? matchedTerms : terms,
          snippet: extractSnippet(mem.note || mem.title, matchedTerms.length ? matchedTerms : terms, 150)
        });
      }
    }

    scored.sort((a, b) => b.score - a.score || b.memory.date - a.memory.date);

    if (scored.length === 0) {
      return {
        query: rawQuery,
        terms,
        matches: [],
        summary: 'No saved memories matched those keywords. Because Ask MEMORA currently uses local keyword search (not an AI model), I never fabricate answers. Try another keyword like "Python", "Friday", "APEX", or "clip".'
      };
    }

    const top = scored.slice(0, 5);
    const countLabel = top.length === 1 ? '1 matching saved memory' : top.length + ' matching saved memories';
    const kwLabel = terms.length ? ' for “' + terms.join(', ') + '”' : '';
    return {
      query: rawQuery,
      terms,
      matches: top,
      summary: 'Found ' + countLabel + kwLabel + ' using local keyword search. Here are the original saved notes:'
    };
  }

  global.MemoraSearch = {
    escapeHtml,
    highlightTerms,
    askMemories
  };
})(window);

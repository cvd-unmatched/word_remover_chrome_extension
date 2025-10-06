(() => {
  const TEXT_NODE = 3;

  /**
   * Build a case-insensitive RegExp that matches any of the words as whole words.
   * Escapes special regex chars. If no words, returns null.
   */
  function buildWordRegex(words) {
    const sanitized = (words || [])
      .map(w => (typeof w === 'string' ? w.trim() : ''))
      .filter(Boolean)
      .map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (sanitized.length === 0) return null;
    // Word boundaries: handle unicode letters and emojis by falling back to simple separators
    // Use (?:^|[^\p{L}\p{N}_]) and (?=$|[^\p{L}\p{N}_]) via unicode flag when possible.
    // Simpler approach: use split by word boundary \b, but it fails on non-latin. We'll adopt separators.
    const pattern = `(^|[^\\p{L}\\p{N}_])(?:${sanitized.join('|')})(?=$|[^\\p{L}\\p{N}_])`;
    try {
      return new RegExp(pattern, 'giu');
    } catch (e) {
      // Fallback without unicode classes if unsupported
      const fallback = `(^|[^A-Za-z0-9_])(?:${sanitized.join('|')})(?=$|[^A-Za-z0-9_])`;
      return new RegExp(fallback, 'gi');
    }
  }

  /**
   * Replace matched words in text content.
   */
  function removeWordsFromText(text, regex) {
    if (!regex || !text) return text;
    return text.replace(regex, (m, p1) => p1 || '');
  }

  /**
   * Determine if a node should be ignored (input, textarea, contenteditable, scripts, style, etc.).
   */
  function shouldIgnore(node) {
    if (!node) return true;
    if (node.nodeType !== 1) return false; // element only checks
    const tag = node.tagName;
    if (!tag) return false;
    switch (tag) {
      case 'SCRIPT':
      case 'STYLE':
      case 'NOSCRIPT':
      case 'IFRAME':
      case 'OBJECT':
      case 'EMBED':
      case 'SVG':
        return true;
      default:
        break;
    }
    // Inputs and editable areas
    if (node.isContentEditable) return true;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
    return false;
  }

  /**
   * Walk a subtree and update text nodes.
   */
  function walkAndFilter(node, regex) {
    if (!node || shouldIgnore(node)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        if (!n || !n.parentNode) return NodeFilter.FILTER_REJECT;
        if (shouldIgnore(n.parentNode)) return NodeFilter.FILTER_REJECT;
        if (!n.nodeValue || !regex) return NodeFilter.FILTER_REJECT;
        // Reset regex state in case of global flag to avoid false negatives
        try { regex.lastIndex = 0; } catch (_) {}
        return regex.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });

    const toUpdate = [];
    while (walker.nextNode()) {
      toUpdate.push(walker.currentNode);
    }
    for (const textNode of toUpdate) {
      const before = textNode.nodeValue;
      const after = removeWordsFromText(before, regex);
      if (after !== before) {
        textNode.nodeValue = after;
      }
    }
  }

  let currentRegex = null;

  function applyAll() {
    if (!currentRegex) return;
    walkAndFilter(document.body, currentRegex);
    // Title too
    if (document.title) {
      const newTitle = removeWordsFromText(document.title, currentRegex);
      if (newTitle !== document.title) {
        document.title = newTitle;
      }
    }
  }

  // Observe DOM mutations for dynamic content
  const observer = new MutationObserver((mutations) => {
    if (!currentRegex) return;
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === TEXT_NODE) {
            const before = n.nodeValue;
            const after = removeWordsFromText(before, currentRegex);
            if (after !== before) {
              n.nodeValue = after;
            }
          } else if (n.nodeType === 1 /* ELEMENT_NODE */ && !shouldIgnore(n)) {
            walkAndFilter(n, currentRegex);
          }
        });
      } else if (m.type === 'characterData' && m.target && m.target.nodeType === TEXT_NODE) {
        const before = m.target.nodeValue;
        const after = removeWordsFromText(before, currentRegex);
        if (after !== before) {
          m.target.nodeValue = after;
        }
      }
    }
  });

  function startObserver() {
    observer.observe(document.documentElement || document.body, {
      subtree: true,
      childList: true,
      characterData: true
    });
  }

  function stopObserver() {
    try { observer.disconnect(); } catch (_) {}
  }

  function setWords(words) {
    currentRegex = buildWordRegex(words);
    applyAll();
  }

  // Load initial words
  chrome.storage.sync.get({ words: [] }, (result) => {
    setWords(result.words || []);
  });

  // React to changes from options page
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.words) {
      setWords(changes.words.newValue || []);
    }
  });

  // Kick off
  startObserver();
})();



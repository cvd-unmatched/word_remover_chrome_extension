(() => {
  const wordInput = document.getElementById('wordInput');
  const addBtn = document.getElementById('addBtn');
  const wordList = document.getElementById('wordList');

  function normalizeWord(w) {
    return (w || '').trim();
  }

  function render(words) {
    wordList.innerHTML = '';
    (words || []).forEach((w, index) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = w;
      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => {
        const newWords = [...words.slice(0, index), ...words.slice(index + 1)];
        save(newWords);
      });
      li.appendChild(span);
      li.appendChild(removeBtn);
      wordList.appendChild(li);
    });
  }

  function save(words) {
    chrome.storage.sync.set({ words }, () => {
      render(words);
    });
  }

  function load() {
    chrome.storage.sync.get({ words: [] }, (res) => {
      render(res.words || []);
    });
  }

  addBtn.addEventListener('click', () => {
    const w = normalizeWord(wordInput.value);
    if (!w) return;
    chrome.storage.sync.get({ words: [] }, (res) => {
      const list = res.words || [];
      if (!list.includes(w)) {
        list.push(w);
        save(list);
      } else {
        render(list);
      }
      wordInput.value = '';
      wordInput.focus();
    });
  });

  wordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      addBtn.click();
    }
  });

  document.addEventListener('DOMContentLoaded', load);
})();



(() => {
  'use strict';
  const grid = document.querySelector('.games');
  const cards = Array.from(grid.children);
  const links = cards.map(card => card.querySelector('a'));
  const scores = document.getElementById('scores');
  const controls = document.getElementById('controls');
  const toggleSound = Arcade.bindSound(document.getElementById('sound'));

  function updateScores() {
    const list = scores.querySelector('ol');
    list.replaceChildren();
    cards.forEach((card, index) => {
      const score = card.querySelector('strong');
      score.textContent = String(Arcade.best(index + 1)).padStart(6, '0');
      const row = document.createElement('li');
      row.className = 'v' + (index + 1);
      row.append(card.querySelector('h3').textContent, score.cloneNode(true));
      list.append(row);
    });
  }
  window.addEventListener('pageshow', updateScores);
  window.addEventListener('storage', updateScores);

  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 200;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let activePreview;
  let frame;

  function stopPreview() {
    cancelAnimationFrame(frame);
    canvas.remove();
    activePreview?.setAttribute('aria-pressed', 'false');
    activePreview = null;
  }

  cards.forEach((card, index) => {
    const button = card.querySelector('.preview');
    button.title = button.getAttribute('aria-label');
    button.addEventListener('click', () => {
      const wasOpen = activePreview === button;
      stopPreview();
      if (wasOpen) return;
      activePreview = button;
      button.setAttribute('aria-pressed', 'true');
      button.parentElement.prepend(canvas);
      const start = performance.now();
      function animate(now) {
        previews[index](ctx, (now - start) / 1000);
        frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    });
  });

  for (const dialog of [scores, controls]) {
    document.getElementById(dialog.id + '-btn').addEventListener('click', () => {
      stopPreview();
      dialog.showModal();
    });
    dialog.addEventListener('click', e => {
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
  }

  // Follow the actual number of columns and let native Tab/Enter activate focused controls.
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || scores.open || controls.open) return;
    if (e.key === 'Escape') return stopPreview();
    if (e.code === 'KeyM') return toggleSound();
    if (/^[1-4]$/.test(e.key)) return links[Number(e.key) - 1].click();

    const current = cards.indexOf(document.activeElement.closest('.card'));
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const steps = {
      ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1,
      ArrowDown: columns === cards.length ? 1 : columns,
      ArrowUp: columns === cards.length ? -1 : -columns
    };
    const delta = steps[e.code] ?? (e.code === 'KeyW' ? steps.ArrowUp : e.code === 'KeyS' ? steps.ArrowDown : 0);
    if (delta) {
      e.preventDefault();
      stopPreview();
      const next = current === -1 ? (delta > 0 ? 0 : cards.length - 1) : (current + delta + cards.length) % cards.length;
      links[next].focus({ preventScroll: true });
      cards[next].scrollIntoView({ block: 'nearest' });
    } else if (e.code === 'Space' && current !== -1 && e.target === links[current]) {
      e.preventDefault();
      links[current].click();
    } else if ((e.key === 'Enter' || e.code === 'Space') && e.target === document.body) {
      e.preventDefault();
      (grid.querySelector('a:hover') || links[3]).click();
    }
  });
})();

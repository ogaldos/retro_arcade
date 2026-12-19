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
    if (/^[1-9]$/.test(e.key) && Number(e.key) <= links.length) return links[Number(e.key) - 1].click();

    const current = cards.indexOf(document.activeElement.closest('.card'));
    const horizontal = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code];
    const vertical = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
    if (horizontal || vertical) {
      e.preventDefault();
      stopPreview();
      // On small screens the newest game spans both columns above the older games.
      const order = cards.map((_, i) => i).sort((a, b) => cards[a].offsetTop - cards[b].offsetTop);
      const rows = [...new Set(order.map(i => cards[i].offsetTop))];
      let next;
      if (current < 0 || !vertical || rows.length === 1) {
        const step = horizontal || vertical;
        const pos = current < 0 ? (step > 0 ? -1 : 0) : order.indexOf(current);
        next = order[(pos + step + order.length) % order.length];
      } else {
        const row = rows.indexOf(cards[current].offsetTop);
        const y = rows[(row + vertical + rows.length) % rows.length];
        const distance = i => Math.abs(cards[i].offsetLeft - cards[current].offsetLeft);
        next = order.filter(i => cards[i].offsetTop === y).sort((a, b) => distance(a) - distance(b))[0];
      }
      links[next].focus({ preventScroll: true });
      cards[next].scrollIntoView({ block: 'nearest' });
    } else if (e.code === 'Space' && current !== -1 && e.target === links[current]) {
      e.preventDefault();
      links[current].click();
    } else if ((e.key === 'Enter' || e.code === 'Space') && e.target === document.body) {
      e.preventDefault();
      (grid.querySelector('a:hover') || links.at(-1)).click();
    }
  });
})();

'use strict';
let focusMode = false;
let moving = null;
let orderDraft = [];
const reduced = () =>
  state.reduit || !prefs.animations || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function toggleFocus() {
  if (!$('.feature')?.offsetWidth) return;
  focusMode = !focusMode;
  document.body.classList.toggle('immersif', focusMode);
  const button = $('.immersive-toggle');
  button.outerHTML = expandControl();
  $('.immersive-toggle').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
// Conserve les jeux non visibles pendant les changements de filtre ou de catalogue.
function sortedGames() {
  const rank = state.ordre;
  const keys = new Map(rank.map((id, i) => [id, i]));
  return [...games()].sort((a, b) => (keys.get(a.id) ?? Infinity) - (keys.get(b.id) ?? Infinity));
}
function saveOrder(order) {
  state.ordre = [...order, ...state.ordre.filter((id) => !order.includes(id))];
  state.tri = sort = 'manuel';
  save();
  render();
}
function reorderGame(id, to, relative = false) {
  const list = filtered().map((g) => g.id);
  const i = list.indexOf(id);
  if (i === -1) return;
  let target = relative ? Math.max(0, Math.min(list.length - 1, i + to)) : list.indexOf(to);
  if (i === target || target < 0) return;
  list.splice(i, 1);
  list.splice(target, 0, id);
  let cursor = 0;
  saveOrder(sortedGames().map((g) => (list.includes(g.id) ? list[cursor++] : g.id)));
  const tile = $('[data-game="' + id + '"]');
  tile?.querySelector('a')?.focus({ preventScroll: true });
  tile?.scrollIntoView({ block: 'nearest' });
  notify('Ordre personnalisé enregistré.');
}
function organizePanel() {
  orderDraft = sortedGames()
    .filter((g) => !state.masques.includes(g.id))
    .map((g) => g.id);
  openDialog(
    'Organiser ma bibliothèque',
    `<p>Déplace les jeux avec les flèches. Tu peux aussi les glisser dans la bibliothèque.</p><div id="order-list"></div>
 <div class="form-actions">${btn('fermer', 'Annuler', 'secondary')}${btn('ordre-valider', 'Enregistrer', 'primary')}</div>`,
    'order-panel'
  );
  drawOrder();
}
function drawOrder() {
  $('#order-list').innerHTML =
    orderDraft
      .map((id, i) => {
        const g = byId(id);
        return `<div class="order-row">${art(g.visuel)}<strong>${g.titre}</strong>
  ${ib('monter', 'up', 'Monter ' + g.titre, gid(g) + (i === 0 ? ' disabled' : ''))}
  ${ib('descendre', 'up', 'Descendre ' + g.titre, gid(g) + (i === orderDraft.length - 1 ? ' disabled' : ''))}
  </div>`;
      })
      .join('') || '<p>Aucun jeu visible.</p>';
}
function changeOrder(id, dir) {
  const start = orderDraft.indexOf(id);
  if (start < 0 || start + dir < 0 || start + dir >= orderDraft.length) return;
  orderDraft.splice(start, 1);
  orderDraft.splice(start + dir, 0, id);
  drawOrder();
  const a = dir === 1 ? 'descendre' : 'monter';
  const item = $('#order-list [data-id="' + id + '"][data-action="' + a + '"]');
  (item.disabled ? $('#order-list [data-id="' + id + '"]:not(:disabled)') : item).focus();
}
function placeMenu(ev, trigger) {
  const keyboard = !ev || ev.type === 'keydown' || (ev.type === 'click' && ev.detail === 0);
  const box = trigger.getBoundingClientRect();
  const x = keyboard ? box.left : ev.clientX,
    y = keyboard ? box.bottom : ev.clientY;
  const r = dialog.getBoundingClientRect(),
    gap = 10;
  dialog.style.left = Math.max(gap, Math.min(x, innerWidth - r.width - gap)) + 'px';
  dialog.style.top = Math.max(gap, Math.min(y, innerHeight - dialog.offsetHeight - gap)) + 'px';
}
function lookup(val) {
  const normalize = (s) =>
    s
      .toLocaleLowerCase('fr')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const text = normalize(val.trim());
  const items = games().filter(
    (g) =>
      !state.masques.includes(g.id) && normalize(g.titre + ' ' + g.genre + ' ' + g.auteur).includes(text)
  );
  const news = E.jeux[0].actus
    .map((a, i) => ({ ...a, i }))
    .filter((a) => normalize(a.titre + ' ' + a.type + ' Actualités').includes(text));
  const links = [
    ['accueil', 'Accueil', 'home'],
    ['bibliotheque', 'Bibliothèque', 'books'],
    ['boutique', 'Boutique', 'bag'],
    ['amis', 'Amis', 'people'],
  ].filter((v) => normalize(v[1]).includes(text) && (v[0] !== 'boutique' || !E.K.magasin));
  const row = (url, img, title, extra) =>
    `<a class="lookup-row menu-item" href="${url}">${img}<span>${title}</span><small>${extra}</small>${icon('next', 16)}</a>`;
  const markup = [
    friendsSearch(text),
    hasMember() && text && 'mon profil'.includes(text)
      ? row(href('profil'), icon('user', 20), 'Mon profil', '')
      : '',
    settingsMatches(text),
    items.length
      ? `<h3>Jeux</h3>${items.map((g) => row(href('jeu', g), art(g.visuel), g.titre, g.genre)).join('')}`
      : '',
    news.length
      ? `<h3>Actualités</h3>${news.map((a) => btn('article', art(a.image) + '<span>' + a.titre + '</span><small>' + a.type + '</small>' + icon('next', 16), 'lookup-row menu-item', gid(E.jeux[0]) + ' data-val="' + a.i + '"')).join('')}`
      : '',
    links.length
      ? `<h3>Navigation</h3>${links.map(([k, t, i]) => row(href(k), icon(i, 20), t, '')).join('')}`
      : '',
  ].join('');
  $('#matches').innerHTML = markup || '<p>Aucun résultat. Essaie un titre ou un genre.</p>';
  $('#matches').scrollTop = 0;
}
function globalSearch() {
  openDialog(
    'Rechercher',
    `<label class="omni">${icon('search', 22)}<input type="search" id="partout" aria-label="Rechercher partout" placeholder="Jeu, ami, réglage ou page…" autocomplete="off" autofocus></label><div id="matches"></div>`,
    'command'
  );
  lookup('');
  $('#partout').focus();
}
function notificationPanel() {
  const h = E.jeux[0];
  openDialog(
    'Notifications',
    `${incomingNotice()}${prefs.actu ? '<div class="stories">' + actualites(h) + '</div>' : !incomingNotice() ? '<p>Aucune notification.</p>' : ''}<a class="link adjust-notices" href="${settingsURL('notifications')}">${icon('gear', 17)} Gérer les notifications</a>`,
    'wide-dialog'
  );
}
function newActions(action, id) {
  switch (action) {
    case 'immersion':
      toggleFocus();
      return true;
    case 'chercher':
      globalSearch();
      return true;
    case 'ordonner':
      organizePanel();
      return true;
    case 'monter':
    case 'descendre':
      changeOrder(id, action === 'monter' ? -1 : 1);
      return true;
    case 'ordre-valider':
      dialog.close();
      saveOrder(orderDraft);
      notify('Ordre personnalisé enregistré.');
      return true;
    case 'notifications':
      notificationPanel();
      return true;
  }
  return false;
}
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'partout') lookup(ev.target.value);
});
document.addEventListener('keydown', (ev) => {
  const { key } = ev;
  const input = ev.target.matches('input,select,textarea');
  if ((ev.ctrlKey || ev.metaKey) && key.toLowerCase() === 'k') {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (!dialog.open) globalSearch();
    else if ($('#partout')) $('#partout').select();
    return;
  }
  if (dialog.open) {
    if (key === 'Escape' && dialog.classList.contains('command')) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      dialog.close();
      return;
    }
    if (dialog.classList.contains('command')) {
      const choices = $$('#matches .lookup-row');
      const active = choices.indexOf(document.activeElement);
      if (key === 'Enter' && ev.target.id === 'partout') {
        ev.preventDefault();
        choices[0]?.click();
      }
      if (['ArrowDown', 'ArrowUp'].includes(key)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        let pos = active + (key === 'ArrowDown' ? 1 : -1);
        if (pos === -2) pos = choices.length - 1;
        (choices[pos] || $('#partout')).focus();
      }
    }
    if (input || dialog.classList.contains('order-panel')) ev.stopImmediatePropagation();
    return;
  }
  if (input) return;
  if (
    (key === 'Escape' && focusMode) ||
    (key.toLowerCase() === 'f' && !ev.ctrlKey && !ev.altKey && !ev.metaKey && $('.feature'))
  ) {
    ev.preventDefault();
    toggleFocus();
  }
  const card = ev.target.closest('.game-card');
  if (card && isLibrary && ev.altKey && ['ArrowUp', 'ArrowDown'].includes(key)) {
    ev.preventDefault();
    reorderGame(card.dataset.game, key === 'ArrowUp' ? -1 : 1, true);
  }
});
if (isLibrary) {
  const clear = () => {
    $$('.drop-here,.pickup').forEach((e) => e.classList.remove('pickup', 'drop-here'));
    moving = null;
  };
  main.addEventListener('dragstart', (e) => {
    const tile = e.target.closest('.game-card');
    if (!tile) return;
    moving = tile.dataset.game;
    e.dataTransfer.setData('text/plain', moving);
    e.dataTransfer.effectAllowed = 'move';
    tile.classList.add('pickup');
  });
  main.addEventListener('dragover', (e) => {
    if (!moving) return;
    const tile = e.target.closest('.game-card');
    if (!tile) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!tile.classList.contains('drop-here')) {
      $('.drop-here')?.classList.remove('drop-here');
      if (tile.dataset.game !== moving) tile.classList.add('drop-here');
    }
  });
  main.addEventListener('drop', (e) => {
    const tile = e.target.closest('.game-card');
    if (!moving || !tile) return;
    e.preventDefault();
    reorderGame(moving, tile.dataset.game);
    clear();
  });
  document.addEventListener('dragend', clear);
}
// La profondeur est limitée au décor. Elle n'affecte ni la lecture ni les boutons.
let motionFrame = 0;
main.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || reduced() || motionFrame) return;
  const feature = e.target.closest('.feature');
  if (!feature) return;
  motionFrame = requestAnimationFrame(() => {
    const { left, top, width, height } = feature.getBoundingClientRect();
    feature.style.setProperty('--dx', ((0.5 - (e.clientX - left) / width) * 12).toFixed(2) + 'px');
    feature.style.setProperty('--dy', ((0.5 - (e.clientY - top) / height) * 8).toFixed(2) + 'px');
    motionFrame = 0;
  });
});

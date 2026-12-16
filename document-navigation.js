(() => {
  const key = 'document-return';
  const current = new URL(location.href);
  const returnPosition = current.searchParams.get(key);
  const returnLinks = document.querySelectorAll(
    '[data-document-home], [data-document-project], .project-hero .document-preview-link'
  );

  // Pass the home position through project pages so either route into the reader can restore it.
  if (returnLinks.length) {
    if (returnPosition) {
      for (const link of returnLinks) {
        const destination = new URL(link.href);
        destination.searchParams.set(key, returnPosition);
        link.href = destination.href;
      }
    }
    return;
  }

  const cards = [...document.querySelectorAll('.project-row')];
  function rememberHome(event) {
    const link = event.currentTarget;
    const card = link.closest('.project-row');
    const destination = new URL(link.href);
    const search = new URLSearchParams(location.search);
    search.delete(key);
    destination.searchParams.set(key, JSON.stringify({
      card: card.id,
      y: window.scrollY,
      offset: card.getBoundingClientRect().top,
      width: document.documentElement.clientWidth,
      open: cards.filter(card => card.querySelector('details[open]')).map(card => card.id),
      search: search.toString(),
    }));
    link.href = destination.href;
  }

  for (const card of cards.filter(card => card.querySelector('.document-preview-link'))) {
    const detailPath = new URL(card.querySelector('.project-card-link').href).pathname;
    for (const link of card.querySelectorAll('a[href]')) {
      if (link.pathname !== detailPath && !link.classList.contains('document-preview-link')) continue;
      for (const type of ['pointerdown', 'click', 'auxclick', 'contextmenu']) {
        link.addEventListener(type, rememberHome);
      }
    }
  }

  if (!returnPosition) return;

  // Restore open cards before calculating the scroll offset. The anchor remains the fallback.
  let position;
  try {
    position = JSON.parse(returnPosition);
  } catch {
    return;
  }
  const card = cards.find(card => card.id === position?.card);
  if (!card || !Number.isFinite(position.y) || !Number.isFinite(position.offset)) return;

  for (const item of cards) {
    const details = item.querySelector('details');
    if (details) details.open = Array.isArray(position.open) && position.open.includes(item.id);
  }

  // Keep local preview parameters and apply the position after layout and fonts settle.
  const search = new URLSearchParams(typeof position.search === 'string' ? position.search : '');
  search.delete(key);
  current.search = search.toString();
  // Some browsers reject updates to the query string on file URLs.
  if (location.protocol !== 'file:') history.replaceState(history.state, '', current.href);
  const restore = async () => {
    await document.fonts.ready;
    requestAnimationFrame(() => {
      const sameWidth = document.documentElement.clientWidth === position.width;
      const top = sameWidth ? position.y : card.getBoundingClientRect().top + window.scrollY - position.offset;
      window.scrollTo({ top, behavior: 'instant' });
    });
  };
  if (document.readyState === 'complete') restore();
  else window.addEventListener('load', restore, { once: true });
})();

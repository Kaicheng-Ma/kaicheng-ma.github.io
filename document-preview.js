const toolbar = document.querySelector('.document-controls');
const viewport = document.querySelector('.document-pages');
const pages = [...viewport.querySelectorAll('.document-sheet')];
const pagePicker = toolbar.querySelector('select');
const pageStatus = toolbar.querySelector('[data-page-status]');
const previous = toolbar.querySelector('[data-previous]');
const next = toolbar.querySelector('[data-next]');
const zoomOut = toolbar.querySelector('[data-zoom-out]');
const zoomIn = toolbar.querySelector('[data-zoom-in]');
const zoomStatus = toolbar.querySelector('[data-zoom-status]');
const zoomLevels = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];
const continuous = viewport.hasAttribute('data-continuous');
let pageIndex = 0;
let zoomIndex = zoomLevels.indexOf(1);

function updatePage(index) {
  pageIndex = index;
  pagePicker.selectedIndex = index;
  pageStatus.textContent = 'Page ' + (index + 1) + ' of ' + pages.length;
}

/* The paper keeps every page in the reading flow; the portfolios keep their slide controls. */
function showPage(index) {
  if (index < 0 || index >= pages.length) return;

  if (continuous) {
    const top = pages[index].getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - toolbar.offsetHeight - 8, behavior: 'instant' });
  } else {
    pages[pageIndex].hidden = true;
    pages[index].hidden = false;
    previous.disabled = index === 0;
    next.disabled = index === pages.length - 1;
    viewport.scrollLeft = 0;
  }
  updatePage(index);
}

function pageAtToolbar() {
  const toolbarBottom = toolbar.getBoundingClientRect().bottom;
  const visible = pages.findIndex(page => page.getBoundingClientRect().bottom > toolbarBottom + 16);
  return visible < 0 ? pages.length - 1 : visible;
}

function setZoom(index) {
  const readingPage = pages[continuous ? pageAtToolbar() : pageIndex];
  const readingTop = toolbar.getBoundingClientRect().bottom;
  const before = readingPage.getBoundingClientRect();
  const fraction = Math.max(0, (readingTop - before.top) / before.height);
  const anchorOffset = before.top + fraction * before.height - readingTop;
  const centerX = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
  const centerFraction = (centerX - before.left) / before.width;

  zoomIndex = index;
  // Scale the whole document stack, including link hit areas and pages outside the viewport.
  viewport.style.setProperty('--page-scale', zoomLevels[zoomIndex]);
  zoomStatus.textContent = Math.round(zoomLevels[zoomIndex] * 100) + '%';
  zoomOut.disabled = zoomIndex === 0;
  zoomIn.disabled = zoomIndex === zoomLevels.length - 1;

  // Keep the current line in view when page heights change during continuous reading.
  const after = readingPage.getBoundingClientRect();
  viewport.scrollLeft += after.left + centerFraction * after.width - centerX;
  if (continuous) {
    const documentTop = after.top + window.scrollY;
    const top = documentTop + fraction * after.height - readingTop - anchorOffset;
    window.scrollTo({ top, behavior: 'instant' });
  }
}

pagePicker.addEventListener('change', () => showPage(pagePicker.selectedIndex));
zoomOut.addEventListener('click', () => setZoom(zoomIndex - 1));
zoomIn.addEventListener('click', () => setZoom(zoomIndex + 1));

if (continuous) {
  let pending = false;
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      const index = pageAtToolbar();
      if (index !== pageIndex) updatePage(index);
      pending = false;
    });
  }, { passive: true });
  updatePage(pageAtToolbar());
} else {
  pages.forEach(page => { page.hidden = true; });
  previous.addEventListener('click', () => showPage(pageIndex - 1));
  next.addEventListener('click', () => showPage(pageIndex + 1));
  showPage(0);
}
toolbar.hidden = false;

if (continuous) {
  // In-page citation targets must land just below the sticky controls at every viewport width.
  new ResizeObserver(() => {
    viewport.style.setProperty('--reference-scroll-margin', `${toolbar.offsetHeight + 16}px`);
  }).observe(toolbar);

  function alignReference() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.classList.contains('document-reference-target')) return;

    requestAnimationFrame(() => {
      const top = target.getBoundingClientRect().top + window.scrollY - toolbar.offsetHeight - 16;
      window.scrollTo({ top, behavior: 'instant' });
    });
  }
  window.addEventListener('hashchange', alignReference);
  alignReference();
}

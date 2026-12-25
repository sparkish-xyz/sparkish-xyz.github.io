// Direct WebP links still work without scripts or dialog support.
(() => {
  const dialog = document.querySelector('dialog');
  if (!dialog?.showModal) return;

  const viewport = dialog.querySelector('.preview-image');
  const caption = dialog.querySelector('#preview-caption');
  const zoom = dialog.querySelector('[data-zoom]');
  const enlargeLabel = zoom.textContent;

  for (const link of document.querySelectorAll('.screen, .feature-screen')) {
    link.setAttribute('aria-haspopup', 'dialog');
    // Keep "Open link in new tab" in sync with the selected picture source.
    const responsiveImage = link.querySelector('picture img');
    if (responsiveImage) {
      const syncSource = () => {
        if (responsiveImage.currentSrc) link.href = responsiveImage.currentSrc;
      };
      responsiveImage.addEventListener('load', syncSource);
      syncSource();
    }
    // Some browsers leave the next capture only partly visible when tabbing into it.
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible') && link.parentElement.scrollWidth > link.parentElement.clientWidth) {
        link.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
      }
    });
    link.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (link.parentElement.scrollWidth <= link.parentElement.clientWidth) return;
      const next = event.key === 'ArrowRight' ? link.nextElementSibling
        : event.key === 'ArrowLeft' ? link.previousElementSibling : null;
      if (next?.matches('.screen')) {
        event.preventDefault();
        next.focus();
      }
    });
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const capture = link.querySelector('img');
      const image = new Image();
      // The update links load their full screen only when opened.
      zoom.disabled = true;
      image.onload = () => {
        if (image.parentElement === viewport) zoom.disabled = false;
      };
      image.src = capture?.currentSrc || link.href;
      caption.textContent = capture?.alt || link.dataset.caption;
      image.alt = '';
      viewport.replaceChildren(image);
      viewport.classList.remove('enlarged');
      zoom.textContent = enlargeLabel;
      dialog.showModal();
    });
  }

  zoom.addEventListener('click', () => {
    const image = viewport.querySelector('img');
    if (!image.naturalWidth) return;
    const ratio = image.naturalWidth / image.naturalHeight;
    const fittedWidth = Math.min(viewport.clientWidth, viewport.clientHeight * ratio);
    viewport.style.setProperty('--zoom-width', fittedWidth * 2 + 'px');
    const enlarged = viewport.classList.toggle('enlarged');
    zoom.textContent = enlarged ? zoom.dataset.fit : enlargeLabel;
    viewport.scrollTo((viewport.scrollWidth - viewport.clientWidth) / 2,
      (viewport.scrollHeight - viewport.clientHeight) / 2);
    viewport.focus();
  });
})();

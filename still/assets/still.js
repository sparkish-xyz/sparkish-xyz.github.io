(() => {
  // Progressive enhancement: EXIF sample filter bar and export preview mode switcher.
  // Without JavaScript, all six sample photographs and all export mode descriptions remain readable.
  const filterGroup = document.querySelector('[data-exif-filters]');
  const statusEl = document.querySelector('[data-exif-status]');
  const cards = Array.from(document.querySelectorAll('[data-exif-card]'));

  if (filterGroup && cards.length > 0) {
    const buttons = Array.from(filterGroup.querySelectorAll('button[data-filter]'));

    const applyFilter = (key) => {
      let visibleCount = 0;
      for (const card of cards) {
        const tokens = (card.getAttribute('data-tags') || '').split(/\s+/).filter(Boolean);
        const match = key === 'all' || tokens.includes(key);
        card.setAttribute('data-muted', match ? 'false' : 'true');
        if (match) visibleCount += 1;
      }

      for (const button of buttons) {
        const active = button.getAttribute('data-filter') === key;
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      }

      if (statusEl) {
        const template = statusEl.getAttribute('data-template') || '{n} / {total}';
        statusEl.textContent = template
          .replace('{n}', String(visibleCount))
          .replace('{total}', String(cards.length));
      }
    };

    filterGroup.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('button[data-filter]') : null;
      if (!button) return;
      applyFilter(button.getAttribute('data-filter') || 'all');
    });
  }

  const exportStage = document.querySelector('[data-export-stage]');
  if (exportStage) {
    const tabs = Array.from(exportStage.querySelectorAll('[role="tab"][data-mode]'));
    const labelEl = exportStage.querySelector('[data-export-label]');
    const detailEl = exportStage.querySelector('[data-export-detail]');

    const activateMode = (tab) => {
      const mode = tab.getAttribute('data-mode') || 'photoCard';
      exportStage.setAttribute('data-mode', mode);
      for (const item of tabs) {
        const selected = item === tab;
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        item.setAttribute('tabindex', selected ? '0' : '-1');
      }
      if (labelEl) labelEl.textContent = tab.getAttribute('data-summary-label') || '';
      if (detailEl) detailEl.textContent = tab.getAttribute('data-summary-detail') || '';
    };

    exportStage.addEventListener('click', (event) => {
      const tab = event.target instanceof Element ? event.target.closest('[role="tab"][data-mode]') : null;
      if (!tab) return;
      activateMode(tab);
    });

    exportStage.addEventListener('keydown', (event) => {
      const current = event.target instanceof Element ? event.target.closest('[role="tab"][data-mode]') : null;
      if (!current) return;
      const index = tabs.indexOf(current);
      if (index === -1) return;

      let nextIndex = -1;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;

      if (nextIndex !== -1) {
        event.preventDefault();
        const nextTab = tabs[nextIndex];
        activateMode(nextTab);
        nextTab.focus();
      }
    });
  }
})();

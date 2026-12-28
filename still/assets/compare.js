(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  const pair = find('.pair');
  const panes = [...pair.querySelectorAll('.pane')];
  const frames = panes.map(pane => pane.querySelector('.frame'));
  const samples = frames.map(frame => frame.firstElementChild);
  const instructions = find('#instructions');
  const hint = instructions.textContent;
  const pointers = new Map();
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  let zoom = 1, x = 0, y = 0;
  let gesture, activePane, tap;

  // Both frames use the same affine map, in fractions of their own width and height.
  // A transformed image covers [0, 1] exactly when 1 - zoom <= offset <= 0.
  function view(scale, dx, dy) {
    zoom = scale;
    x = clamp(dx, 1 - zoom, 0);
    y = clamp(dy, 1 - zoom, 0);
    pair.style.setProperty('--view', 'translate(' + x * 100 + '%, ' + y * 100 + '%) scale(' + zoom + ')');
    pair.classList.toggle('magnified', zoom > 1);
    find('output').textContent = Number(zoom.toFixed(2)) + '×';
    find('#out').disabled = zoom === 1;
    find('#in').disabled = zoom === 6;
  }

  // Keep the same source point under the (possibly moving) gesture center.
  function move(scale, from, to = from) {
    const z = clamp(scale, 1, 6);
    view(z, to.x - (from.x - x) * z / zoom, to.y - (from.y - y) * z / zoom);
  }

  function step(delta) {
    move(Math.round(zoom + delta), { x: .5, y: .5 });
  }

  function position() {
    const [a, b = a] = pointers.values();
    const rect = activePane.querySelector('.frame').getBoundingClientRect();
    return {
      x: ((a.clientX + b.clientX) / 2 - rect.left) / rect.width,
      y: ((a.clientY + b.clientY) / 2 - rect.top) / rect.height,
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    };
  }

  function endGesture() {
    pointers.clear();
    activePane = gesture = tap = null;
  }

  for (const pane of panes) {
    pane.tabIndex = 0;
    pane.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pointers.size >= 2 || (activePane && activePane !== pane)) return;
      activePane = pane;
      pane.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, event);
      gesture = position();
      tap = pointers.size === 1 ? event : null;
    });
    pane.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      if (tap && Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) > 5) tap = null;
      pointers.set(event.pointerId, event);
      const next = position();
      move(zoom * next.distance / gesture.distance, gesture, next);
      gesture = next;
    });
    function finish(event) {
      if (!pointers.delete(event.pointerId)) return;
      if (tap && event.type === 'pointerup' && zoom === 1) move(3, gesture, { x: .5, y: .5 });
      if (pointers.size) gesture = position();
      else endGesture();
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pane.addEventListener(type, finish);
    pane.addEventListener('keydown', event => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      switch (event.key) {
        case '+': case '=': step(1); break;
        case '-': step(-1); break;
        case 'ArrowLeft': view(zoom, x + .15, y); break;
        case 'ArrowRight': view(zoom, x - .15, y); break;
        case 'ArrowUp': view(zoom, x, y + .15); break;
        case 'ArrowDown': view(zoom, x, y - .15); break;
        case 'Home': view(1, 0, 0); break;
        default: return;
      }
      event.preventDefault();
    });
  }
  find('#in').onclick = () => step(1);
  find('#out').onclick = () => step(-1);
  view(1, 0, 0);
  find('.tools').hidden = false;

  // The only share payload is the language's fixed public sample URL.
  const share = find('#share');
  const feedback = find('#feedback');
  const url = find('link[rel=canonical]').href;
  if (!navigator.share) share.querySelector('span').textContent = share.dataset.copy;
  share.hidden = false;
  share.onclick = async () => {
    feedback.textContent = '';
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        feedback.textContent = share.dataset.done;
      }
    } catch (error) {
      if (error.name !== 'AbortError') feedback.textContent = share.dataset.manual + ' ' + url;
    }
  };

  // Check dimensions before allocating a pixel buffer. Ignore metadata and filenames.
  function fits(width, height) {
    return width > 0 && height > 0 && Math.max(width, height) <= 8192 && width * height <= 16000000;
  }

  async function check(file) {
    if (!file.size || file.size > 12 * 1024 * 1024) return false;
    const bytes = new DataView(await file.slice(0, 512 * 1024).arrayBuffer());
    if (file.type === 'image/png' && bytes.getUint32(0) === 0x89504e47 &&
        bytes.getUint32(4) === 0x0d0a1a0a && bytes.getUint32(12) === 0x49484452) {
      return fits(bytes.getUint32(16), bytes.getUint32(20));
    }
    if (file.type !== 'image/jpeg' || bytes.getUint16(0) !== 0xffd8) return false;
    let i = 2;
    while (i < bytes.byteLength && bytes.getUint8(i++) === 0xff) {
      while (bytes.getUint8(i) === 0xff) i++;
      const marker = bytes.getUint8(i++);
      const length = bytes.getUint16(i);
      if (length < 2 || marker === 0xda || marker === 0xd9) return false;
      if (marker >= 0xc0 && marker <= 0xc3) return fits(bytes.getUint16(i + 5), bytes.getUint16(i + 3));
      i += length;
    }
    return false;
  }

  const input = find('input');
  const message = find('#message');
  let pending, decoding = false;

  function release(canvas) {
    canvas.width = canvas.height = 0;
    canvas.remove();
  }

  function reset() {
    pending = null;
    input.value = '';
    endGesture();
    for (const canvas of pair.querySelectorAll('canvas')) release(canvas);
    frames.forEach((frame, i) => {
      if (frame.firstElementChild !== samples[i]) frame.replaceChildren(samples[i]);
      frame.style.removeProperty('--ratio');
    });
    pair.classList.remove('local');
    instructions.textContent = hint;
    find('#answer').open = false;
    find('#sample').hidden = false;
    message.textContent = feedback.textContent = '';
    view(1, 0, 0);
  }
  find('#reset').onclick = reset;
  window.addEventListener('pagehide', reset);

  // One decoder, one replaceable pending pair. Check identity after every await.
  // Only attach completed pairs. Close bitmaps even on cancellation or drawing failure.
  async function load(files) {
    const canvases = [];
    try {
      if (files.length !== 2) throw new Error();
      for (const file of files) {
        if (!await check(file)) throw new Error();
        if (pending !== files) return;
        const bitmap = await createImageBitmap(file);
        try {
          if (pending !== files) return;
          if (!fits(bitmap.width, bitmap.height)) throw new Error();
          const canvas = document.createElement('canvas');
          canvases.push(canvas);
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          canvas.setAttribute('role', 'img');
          canvas.setAttribute('aria-label', pair.dataset.local);
          canvas.getContext('2d').drawImage(bitmap, 0, 0);
        } finally {
          bitmap.close();
        }
      }
      frames.forEach((frame, i) => {
        const canvas = canvases[i];
        frame.style.setProperty('--ratio', canvas.width / canvas.height);
        frame.replaceChildren(canvas);
      });
      pair.classList.add('local');
      find('#sample').hidden = true;
      instructions.textContent = instructions.dataset.local;
      message.textContent = message.dataset.loaded;
      endGesture();
      view(1, 0, 0);
    } catch {
      if (pending === files) message.textContent = message.dataset.error;
    } finally {
      for (const canvas of canvases) if (!canvas.isConnected) release(canvas);
    }
  }

  input.onchange = async () => {
    const files = Array.from(input.files);
    reset();
    if (!files.length) return;
    pending = files;
    message.textContent = message.dataset.loading;
    if (decoding) return;
    decoding = true;
    while (pending) {
      const current = pending;
      await load(current);
      if (pending === current) pending = null;
    }
    decoding = false;
  };
  input.oncancel = () => {
    pending = null;
    message.textContent = message.dataset.cancel;
  };
  find('#choose').onclick = () => input.click();
  find('#local').hidden = !window.createImageBitmap;
})();

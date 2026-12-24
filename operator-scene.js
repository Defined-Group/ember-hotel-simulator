(() => {
  function buildFrame(graphics, state, timing, options) {
    const frame = graphics.fromSimulation(state, timing, options);
    const staged = new Map();

    for (const tower of state.towers) {
      for (const bay of tower.bays) {
        const aligned = !tower.ride && !tower.shaftJob && tower.shaft === bay.level;
        const riding = tower.ride?.level === bay.level;
        if (aligned || riding || bay.guests === 0) continue;
        // The console can load a bay before its shaft aligns. Keep these
        // guests on the landing and reserve car-door motion for an aligned car.
        frame.doors[bay.id] = 0;
        staged.set(bay.id, bay);
      }
    }

    if (staged.size) {
      frame.guests = frame.guests.filter(guest => !staged.has(guest.route));
      for (const bay of staged.values()) {
        const visible = Math.min(12, bay.waiting + bay.guests);
        for (let slot = 0; slot < visible; slot++) {
          frame.guests.push({ route: bay.id, slot, progress: 0, step: 0, variant: slot + bay.level });
        }
      }
    }
    return frame;
  }

  function mount({ canvas, camera, fallback, state, timing, reducedMotion }) {
    const graphics = globalThis.EmberGraphics;
    let view;
    let observer;
    let previousFrame;
    let previousDraw = -Infinity;

    function useFallback(error) {
      view = null;
      observer?.disconnect();
      canvas.hidden = true;
      camera.disabled = true;
      fallback.hidden = false;
      console.warn('Hotel artwork unavailable:', error);
    }

    function draw(now = performance.now(), force = false) {
      if (!view || document.hidden || (!force && now - previousDraw < 1000 / 30)) return;
      previousDraw = now;
      try {
        const frame = buildFrame(graphics, state, timing, { reducedMotion: reducedMotion.matches });
        const signature = JSON.stringify(frame);
        if (force || signature !== previousFrame) {
          view.render(frame);
          previousFrame = signature;
        }
      } catch (error) {
        useFallback(error);
      }
    }

    function resize() {
      if (!view) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const density = Math.min(window.devicePixelRatio || 1, 1.5, 1200 / rect.width);
      const width = Math.max(1, Math.round(rect.width * density));
      const height = Math.max(1, Math.round(rect.height * density));
      if (width === canvas.width && height === canvas.height && previousFrame !== undefined) return;
      canvas.width = width;
      canvas.height = height;
      draw(performance.now(), true);
    }

    try {
      view = graphics.create(canvas);
      view.setView(camera.value);
      resize();
      if (view && typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(resize);
        observer.observe(canvas);
      }
    } catch (error) {
      useFallback(error);
    }

    camera.addEventListener('change', () => {
      if (!view) return;
      try {
        view.setView(camera.value);
        draw(performance.now(), true);
      } catch (error) {
        useFallback(error);
      }
    });

    return { draw };
  }

  const api = { buildFrame, mount };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.EmberOperatorScene = api;
})();

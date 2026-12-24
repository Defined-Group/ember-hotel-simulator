(() => {
  // Frames, visibility changes and commands all consume the same time interval once.
  // Sample performance.now() throughout. A queued frame's timestamp may predate an input.
  function createOperatorClock(simulator, speed = 1, now = () => performance.now()) {
    let previous = now();

    function update() {
      const current = now();
      if (current <= previous) return;
      const elapsed = (current - previous) * speed;
      previous = current;
      // No automatic sequence lasts five minutes, even with unloading. Avoid
      // replaying hours of idle 20 ms steps if a device has been left asleep.
      simulator.advance(Math.min(elapsed, 5 * 60_000));
    }

    function loseFocus() {
      // An interrupted hold must never complete from time spent away.
      if (simulator.state.resetHeld) simulator.command('reset-end');
      update();
    }

    return { update, loseFocus };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { createOperatorClock };
    return;
  }

  const { createSimulation, timing, capacity, levelName } = EmberSimulation;
  const simulator = createSimulation();
  const { state } = simulator;
  const byId = id => document.getElementById(id);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const speed = new URLSearchParams(location.search).get('test-clock') === '1' ? 10 : 1;
  const clock = createOperatorClock(simulator, speed);
  byId('test-clock').hidden = speed === 1;
  const labels = { empty: 'Empty', loading: 'Loading', loaded: 'Loaded', show: 'Pre-show', checking: 'Checking', ready: 'Ready', riding: 'On ride', unloading: 'Unloading' };
  const keys = {
    p: ['power'], n: ['mode', 'normal'], m: ['mode', 'maintenance'], s: ['stop'],
    Escape: ['stop'], ArrowLeft: ['step-selection', -1], ArrowRight: ['step-selection', 1],
    ' ': ['fill'], c: ['cancel'], Enter: ['enter'], ArrowUp: ['move', 1], ArrowDown: ['move', 0],
    t: ['test-door']
  };

  // A static, seeded skyline keeps the scene edges consistent between camera changes.
  function paintSky() {
    let seed = 945;
    const random = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
    const stars = [[], [], []];
    for (let i = 0; i < 450; i++) {
      const x = Math.floor(random() * 1600);
      const y = Math.floor(random() * 714);
      const layer = Math.floor(random() * 3);
      stars[layer].push(`M${x} ${y}h1`);
    }
    let painting = stars.map((paths, index) =>
      `<path d="${paths.join('')}" stroke="#b5d9ff" stroke-linecap="round" stroke-width="${index * .5 + .6}" opacity="${.24 + index * .15}"/>`
    ).join('');
    for (const [layer, colour] of ['#14234a', '#0c1835', '#070f24'].entries()) {
      const outlines = [], lights = [];
      for (let x = -10; x < 1610;) {
        const width = 16 + Math.floor(random() * 43);
        const height = Math.floor(90 + random() ** 2 * 155 + (2 - layer) * 53);
        const roof = 900 - height;
        const crown = random() > .76 ? 'h5v-12h4v-6h2v6h4v12h' + (width - 15) : 'h' + width;
        outlines.push(`M${x} 900V${roof}${crown}V900Z`);
        for (let row = roof + 6; row < 900; row += 10) {
          for (let col = x + 4; col < x + width - 4; col += 8) {
            if (random() > .82) lights.push(`M${col} ${row}h3`);
          }
        }
        x += width;
      }
      painting += `<g opacity="${.48 + layer * .2}"><path fill="${colour}" d="${outlines.join('')}"/>
        <path d="${lights.join('')}" stroke="${layer === 1 ? '#ffd29b' : '#a6c7ff'}" stroke-width="3" opacity=".24"/></g>`;
    }
    byId('skyline').innerHTML = painting;
  }
  paintSky();

  function stationLine(id, name, gateName) {
    return `<div class="station-line">
      <button type="button" data-select="${id}" aria-label="Select ${name}">
        <strong>${name}</strong><span id="${id}-state"></span>
      </button>
      <button type="button" class="gate" data-toggle="${id}" id="${id}-gate" aria-label="Enable ${gateName}"></button>
    </div>`;
  }

  const dialogs = [...document.querySelectorAll('dialog')];
  for (const dialog of dialogs) {
    dialog.append(byId('dialog-footer').content.cloneNode(true));
  }
  byId('tower-readouts').innerHTML = state.towers.map(tower => `
    <button type="button" data-open="stations" data-tower="${tower.id}">
      <strong>Tower ${tower.id}</strong><span id="${tower.id}-live"></span>
    </button>`).join('');
  byId('station-list').innerHTML = `
    <div class="station-group libraries">
      ${state.libraries.map(library => stationLine(library.id, library.name, library.name)).join('')}
    </div>
    ${state.towers.map(tower => `<div class="station-group tower">
      <div class="tower-head">
        <h3>Tower ${tower.id}</h3>
        <button type="button" class="gate" data-toggle="${tower.id}" id="${tower.id}-gate" aria-label="Enable Tower ${tower.id}"></button>
      </div>
      <small id="${tower.id}-status" class="tower-status"></small>
      ${[...tower.bays].reverse().map(bay => stationLine(bay.id, tower.id + ' ' + levelName(bay.level), 'bay ' + tower.id + ' ' + levelName(bay.level))).join('')}
    </div>`).join('')}`;
  const selectionButtons = new Map([...document.querySelectorAll('[data-select]')].map(button => [button.dataset.select, button]));
  const reset = byId('hold-reset');
  const firstRoute = ['entrance', 'library-1', 'A', 'A-lower'];
  reset.setAttribute('aria-describedby', 'reset-gauge');
  byId('reset-gauge').max = timing.reset;
  let resetOwner = null;
  let keyboardNavigation = false;
  let lastLog = null;
  let noticeTimer;
  const camera = byId('camera');
  const cameraMenu = byId('camera-menu');
  const fill = document.querySelector('[data-action="fill"]');
  const enter = document.querySelector('[data-action="enter"]');
  const shaftButtons = [...document.querySelectorAll('[data-action="move"]')];
  const serviceButton = document.querySelector('[data-open="service-tools"]');
  const stopButtons = [...document.querySelectorAll('[data-action="stop"]')];
  const serviceMode = byId('service-tools').querySelector('[data-action="mode"]');
  const repair = document.querySelector('[data-action="repair"]');
  const testDoor = document.querySelector('[data-action="test-door"]');
  const scene = EmberOperatorScene.mount({
    canvas: byId('hotel'), camera, fallback: byId('scene-fallback'),
    state, timing, reducedMotion
  });

  function write(id, value) {
    const element = byId(id);
    if (element.textContent !== String(value)) element.textContent = value;
  }

  function pressed(element, active) {
    const value = String(Boolean(active));
    if (element.getAttribute('aria-pressed') !== value) element.setAttribute('aria-pressed', value);
  }

  function attribute(element, key, value) {
    if (element.getAttribute(key) !== String(value)) element.setAttribute(key, value);
  }

  function visible(id, show) {
    const element = byId(id);
    const hidden = !show;
    if (element.hidden !== hidden) element.hidden = hidden;
  }

  function systemStatus() {
    if (state.resetHeld) return 'Resetting';
    if (state.stopped) return 'Stopped';
    if (!state.powered) return 'Power off';
    if (!state.armed) return 'Reset required';
    if (!state.mode) return 'Select mode';
    return state.mode === 'normal' ? 'Online' : 'Maintenance';
  }

  function nextAction(station, tower) {
    if (station.phase === 'loaded') return tower ? 'Check car' : 'Start pre-show';
    if (station.phase === 'ready') return 'Dispatch';
    if (station.phase === 'empty') return 'Load';
    return labels[station.phase] + '…';
  }

  function hint(station, tower) {
    if (!state.mode) return '';
    if (tower?.fault) return 'Faulted shaft. Select Maintenance and service this tower.';
    if (tower && !tower.enabled) return 'Open Stations and enable Tower ' + tower.id + '.';
    if (!station.enabled) return 'Enable ' + simulator.locate().name + ' in Stations.';
    if (station.phase !== 'empty' && station.test !== (state.mode === 'maintenance')) {
      return 'Switch to ' + (station.test ? 'Maintenance' : 'Normal') + ' to resume this cycle.';
    }
    if (station.fill) return 'Wait or choose Cancel fill to load a smaller group.';
    if (station.phase === 'ready' && (tower.shaftJob || tower.ride || tower.shaft !== station.level)) {
      return 'Align the idle shaft at ' + levelName(station.level).toLowerCase() + ' before dispatch.';
    }
    if (station.phase === 'empty' && state.mode === 'maintenance') return tower ? 'Use Tower service to close the test door.' : 'Select an empty lift bay for a test run.';
    if (station.phase === 'empty' && !station.waiting) {
      if (!tower && !state.entrance.enabled) return 'Enable the entrance to supply this library.';
      return tower ? 'Fill from queue ' + (station.level ? 'F' : 'G') + ' (' + state.queues[station.level] + ' waiting).' : 'Fill from the entrance (' + state.entrance.guests + ' waiting).';
    }
    if (station.phase === 'show') return 'The group will move to queue ' + (station.exitLevel ? 'F' : 'G') + ' after the show.';
    if (station.phase === 'riding') return 'The lift will return and unload automatically.';
    if (['empty', 'loaded', 'ready'].includes(station.phase)) return station.test ? 'Empty car test' : (station.waiting || station.guests) + ' in this group.';
    return labels[station.phase] + ' in progress.';
  }

  function rideStatus(tower, compact = false) {
    const car = tower.bays[tower.ride.level];
    const moving = !tower.fault && state.mode && car.test === (state.mode === 'maintenance');
    const seconds = Math.ceil((timing.ride - tower.ride.elapsed) / 1000);
    if (compact) return (moving ? 'Running' : 'Ride paused') + ' · ' + seconds + 's';
    return (moving ? 'Running' : 'Ride paused') + ' · ' + seconds + 's left';
  }

  function renderCycle(station, tower) {
    const riding = station.phase === 'riding';
    const busy = riding || station.phase === 'show';
    visible('cycle', busy);
    if (!busy) return false;
    const elapsed = riding ? tower.ride.elapsed / timing.ride : 1 - station.job.remaining / timing.show;
    const progress = byId('cycle-progress');
    const value = Math.round(elapsed * 1000) / 1000;
    if (progress.value !== value) progress.value = value;
    const guests = station.guests + (station.guests === 1 ? ' guest' : ' guests');
    write('group-count', station.test ? 'Empty test car' : guests + (riding ? ' on board' : ' in the library'));
    return true;
  }

  function phaseText(station, tower) {
    if (tower?.fault) return 'Service fault';
    if (station.fill || station.waiting) return (station.fill ? 'Filling' : 'Waiting') + ' · ' + station.waiting + '/' + (tower ? capacity.bay : capacity.library);
    if (station.phase === 'show') return 'Pre-show · ' + Math.ceil(station.job.remaining / 1000) + 's';
    if (station.phase === 'riding') return rideStatus(tower);
    if (!station.enabled || (tower && !tower.enabled)) return 'Disabled';
    return labels[station.phase] + (station.guests ? ' · ' + station.guests : '');
  }

  function renderStation(station, tower) {
    const text = phaseText(station, tower);
    const group = station.guests + (station.guests === 1 ? ' guest' : ' guests');
    write(station.id + '-state', text + (station.guests && ['show', 'riding'].includes(station.phase) ? ' · ' + group : ''));
    const selector = selectionButtons.get(station.id);
    const signal = tower?.fault ? 'fault' : !station.enabled || (tower && !tower.enabled) || !state.mode ? 'off' :
      (station.fill || station.job || station.phase === 'riding') ? 'busy' : 'available';
    if (selector.dataset.signal !== signal) selector.dataset.signal = signal;
    pressed(selector, station.id === state.target);
    attribute(selector, 'aria-describedby', station.id + '-state');
    pressed(byId(station.id + '-gate'), station.enabled);
  }

  function renderTower(tower) {
    let suffix = 'Aligned ' + levelName(tower.shaft).toLowerCase();
    if (!tower.enabled) suffix = 'Offline';
    if (tower.shaftJob) suffix = state.mode ? 'Aligning' : 'Alignment paused';
    if (tower.ride) suffix = rideStatus(tower);
    if (tower.fault) suffix = 'Service fault';
    if (tower.repair) suffix = state.mode === 'maintenance' ? 'Service in progress' : 'Service paused';
    write(tower.id + '-status', suffix);
    attribute(byId(tower.id + '-status'), 'data-fault', tower.fault);
    write(tower.id + '-live', tower.ride && !tower.fault ? rideStatus(tower, true) : suffix);
    attribute(byId(tower.id + '-live').parentElement, 'data-signal', tower.fault ? 'fault' :
      tower.ride || tower.shaftJob ? 'busy' : tower.enabled ? 'available' : 'off');
    pressed(byId(tower.id + '-gate'), tower.enabled);
    for (const station of tower.bays) renderStation(station, tower);
  }

  function firstRouteReady() {
    const [tower] = state.towers;
    return state.entrance.enabled && state.libraries[0].enabled && tower.enabled && tower.bays[0].enabled;
  }

  function guide(station, tower) {
    if (!state.powered) return ['Light up the hotel', 'Choose Power on to bring the hotel to life.'];
    if (state.resetHeld) return ['Keep holding Reset', 'Release when the gauge is full and the mode prompt appears.'];
    if (state.stopped) return ['Emergency stop active', 'Hold Reset until the gauge fills, then choose a mode to resume.'];
    if (!state.armed) return ['Hold Reset to arm', 'Keep the button pressed until the gauge is full.'];
    if (!state.mode) return ['Choose Normal mode', 'Normal opens guest operations. Maintenance is for empty tests and tower service.'];
    if (tower?.fault) return ['Service the selected tower', 'Open Tower service, choose Maintenance and select Service tower.'];
    if (state.mode === 'maintenance') return ['Maintenance is active', 'Open Tower service for tests. Choose Normal to carry guests.'];
    if (state.cycles) return ['First ride complete', 'Try the other library route or keep more than one tower running.'];
    if (!station.enabled || (tower && !tower.enabled) || (!tower && !state.entrance.enabled && station.phase === 'empty' && !station.waiting)) {
      return firstRouteReady()
        ? ['Choose a station', 'Enable this station or use Library 1 and A lower.', 'stations']
        : ['Open a route for guests', 'Start with Library 1 and Tower A’s lower bay, or set your own route in Stations.', 'setup'];
    }
    if (station.fill) return ['Let guests fill the waiting area', 'Cancel fill keeps everyone already waiting. Load becomes available when filling ends.'];
    if (station.phase === 'show') return ['Watch the pre-show', 'The room relights at the end and the guests move into its lift queue.'];
    if (station.phase === 'riding' || station.phase === 'unloading') return ['Watch the ride finish', 'The car returns and unloads automatically. You can prepare another bay meanwhile.'];
    if (!tower && station.phase === 'empty' && !station.waiting && state.queues[station.exitLevel] > 0) {
      const upper = station.exitLevel === 1;
      return [upper ? 'Select an upper bay' : 'Select a lower bay', 'Guests are in queue ' + (upper ? 'F' : 'G') + '. Choose an enabled bay on that level.', upper ? 'upper' : 'lower'];
    }
    if (tower && station.phase === 'ready' && (tower.shaftJob || tower.shaft !== station.level || tower.ride)) {
      return ['Align the shaft', 'Use Shaft ' + (station.level ? 'up' : 'down') + '. Dispatch when the shaft is idle and aligned.'];
    }
    if (station.phase === 'empty' && !station.waiting) {
      return tower && state.queues[station.level] === 0
        ? ['Send guests to this level', 'Start a show in Library ' + (station.level ? '2 for upper bays.' : '1 for lower bays.'), 'stations']
        : ['Fill the waiting area', 'Use Fill to bring in guests one at a time.'];
    }
    if (station.phase === 'empty') return ['Load your group', 'Choose Load to bring the waiting guests inside.'];
    if (station.phase === 'loaded') return tower ? ['Check the car', 'Choose Check car before dispatching the lift.'] :
      ['Start the pre-show', 'The library will go dark for about 95 seconds.'];
    if (station.phase === 'ready') return ['Dispatch the lift', 'The car is checked and aligned. The ride lasts 135 seconds.'];
    return [nextAction(station, tower), 'Wait for the station to finish before continuing.'];
  }

  function setUpFirstRoute() {
    const [tower] = state.towers;
    const enabled = [state.entrance.enabled, state.libraries[0].enabled, tower.enabled, tower.bays[0].enabled];
    firstRoute.forEach((id, index) => {
      if (!enabled[index]) simulator.command('toggle', id);
    });
    simulator.command('select', state.queues[0] > 0 ? 'A-lower' : 'library-1');
  }

  function renderService(station, tower, name) {
    write('service-name', tower ? 'Tower ' + name : name);
    let tip = 'Choose a lift bay to test or service it.';
    if (!state.mode) tip = 'Power on, hold Reset and choose a mode first.';
    else if (tower?.repair) tip = state.mode === 'maintenance' ? 'Repair in progress.' : 'Choose Maintenance to finish servicing.';
    else if (tower?.fault) tip = 'Fault detected. Choose Maintenance, then Service tower.';
    else if (tower && (!tower.enabled || !station.enabled)) tip = 'Enable the tower and bay in Stations.';
    else if (tower) tip = 'Use Maintenance and Test door on an empty bay. Return to the console to check and dispatch.';
    write('service-tip', tip);
    pressed(serviceMode, state.mode === 'maintenance');
    attribute(serviceMode, 'data-next', state.mode === 'normal' && tower?.fault === true);
    attribute(repair, 'data-next', state.mode === 'maintenance' && tower?.fault === true && !tower.repair);
    attribute(testDoor, 'data-next', state.mode === 'maintenance' && !!tower && !tower.fault && tower.enabled && station.enabled && station.phase === 'empty' && !station.waiting && !station.fill);
  }

  function controlNames(text) {
    return text.replace(/hold R\b/gi, 'Hold Reset').replace('Use Space', 'Use Fill').replace('Use T ', 'Use Test door ');
  }

  function message(text) {
    text = controlNames(text);
    const dialog = dialogs.find(item => item.open);
    if (dialog) {
      dialog.querySelector('.dialog-message').textContent = text;
      return;
    }
    const notice = byId('last-event');
    clearTimeout(noticeTimer);
    write('last-event', text);
    notice.hidden = false;
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 3400);
  }

  function render() {
    for (const metric of ['score', 'riders', 'cycles', 'tests', 'faults']) write(metric, state[metric]);
    write('power-label', state.powered ? 'Power off' : 'Power on');
    write('mode-status', systemStatus());
    attribute(byId('mode-readout'), 'data-mode', state.stopped ? 'stop' : state.mode ? 'active' : state.powered ? 'arming' : 'off');
    const gauge = byId('reset-gauge');
    if (gauge.value !== state.resetTime) gauge.value = state.resetTime;
    attribute(byId('power'), 'data-next', !state.powered);
    attribute(reset, 'data-next', state.powered && !state.armed);
    attribute(byId('normal'), 'data-next', state.armed && !state.mode);
    for (const mode of ['normal', 'maintenance']) pressed(byId(mode), state.mode === mode);
    pressed(byId('hold-reset'), state.resetHeld);
    for (const button of stopButtons) pressed(button, state.stopped);
    pressed(byId('entrance-gate'), state.entrance.enabled);
    write('entrance-wait', state.entrance.guests + ' waiting');
    write('entrance-count', state.entrance.guests);
    write('queue-lower', state.queues[0]);
    write('queue-upper', state.queues[1]);
    for (const station of state.libraries) renderStation(station, null);
    for (const tower of state.towers) renderTower(tower);
    const towersActive = state.towers.some(item => item.enabled || item.fault);
    visible('tower-readouts', towersActive);
    attribute(serviceButton, 'data-alert', state.towers.some(item => item.fault));
    write('stations-tip', state.mode ? 'Switch on the entrance, a library, a tower and a bay. Choose a name to operate it.' : 'You can select a station now. Power on, hold Reset and choose a mode to use the switches.');
    const { name, station, tower } = simulator.locate();
    write('station-name', name);
    attribute(byId('station-icon'), 'href', tower ? '#i-lift' : '#i-book');
    write('station-phase', phaseText(station, tower));
    write('station-hint', hint(station, tower));
    write('enter-label', nextAction(station, tower));
    const enabled = state.mode && station.enabled && (!tower || (tower.enabled && !tower.fault));
    const sourceReady = tower ? state.queues[station.level] : state.entrance.enabled && state.entrance.guests;
    const aligned = tower && !tower.shaftJob && !tower.ride && tower.shaft === station.level;
    const ready = station.phase === 'ready';
    const [guideTitle, guideCopy, action] = guide(station, tower);
    attribute(fill, 'data-next', Boolean(!action && enabled && state.mode === 'normal' && sourceReady && station.phase === 'empty' && !station.waiting && !station.fill));
    attribute(enter, 'data-next', Boolean(enabled && !station.fill && station.test === (state.mode === 'maintenance') &&
      (station.waiting || station.phase === 'loaded' || (ready && aligned))));
    for (const button of shaftButtons) {
      const level = Number(button.dataset.value);
      pressed(button, tower && !tower.shaftJob && !tower.ride && tower.shaft === level);
      attribute(button, 'data-next', Boolean(enabled && tower && ready && !tower.shaftJob && !tower.ride && !aligned && station.level === level));
    }
    if (byId('service-tools').open) renderService(station, tower, name);
    const inCycle = renderCycle(station, tower);
    visible('station-actions', !inCycle && state.mode && station.enabled && (!tower || tower.enabled));
    visible('guest-controls', state.mode === 'normal');
    visible('shaft-controls', tower);
    write('guide-title', guideTitle);
    write('guide-copy', guideCopy);
    visible('guide-setup', action === 'setup' && !firstRouteReady());
    visible('guide-link', ['stations', 'upper', 'lower'].includes(action));
    write('guide-link', action === 'upper' || action === 'lower' ? guideTitle : 'Choose a station');
    if (lastLog !== state.events[0]) {
      lastLog = state.events[0];
      if (byId('service-tools').open) {
        byId('service-tools').querySelector('.dialog-message').textContent = controlNames(lastLog.message);
      }
      byId('events').replaceChildren(...state.events.map(event => {
        const item = document.createElement('li');
        item.textContent = controlNames(event.message);
        return item;
      }));
    }
  }

  function run(action, value) {
    // Charge time to the mode that was active before this command, especially
    // when Stop or Resume arrives before the first frame after a tab switch.
    clock.update();
    if (action === 'starter-setup') {
      if (state.mode === 'normal') setUpFirstRoute();
    } else {
      const changed = simulator.command(action, value);
      if (action === 'stop') {
        closeMenus();
        expandView(false);
        if (matchMedia('(max-width: 900px), (pointer: coarse)').matches) byId('console-title').scrollIntoView({ block: 'start' });
      }
      if (changed && ['test-door', 'select'].includes(action)) dialogs.find(item => item.open)?.close();
      if (state.events[0] !== lastLog && (!changed || action === 'stop' || action === 'fault' || dialogs.some(item => item.open))) {
        message(state.events[0].message);
      } else if (changed) byId('last-event').hidden = true;
    }
    render();
    scene.draw();
  }

  function startReset(input) {
    if (document.hidden || resetOwner !== null) return;
    resetOwner = input;
    run('reset-start');
  }

  function endReset(input) {
    if (resetOwner === null || (input !== undefined && input !== resetOwner)) return;
    resetOwner = null;
    run('reset-end');
  }

  function showCameras(open) {
    cameraMenu.hidden = !open;
    attribute(camera, 'aria-expanded', open);
  }

  function expandView(expand) {
    if (document.body.classList.contains('expanded') === expand) return;
    document.body.classList.toggle('expanded', expand);
    const button = byId('expand');
    const label = expand ? 'Exit expanded view' : 'Expand hotel view';
    button.title = label;
    attribute(button, 'aria-label', label);
    attribute(button.querySelector('use'), 'href', expand ? '#i-close' : '#i-full');
    pressed(button, expand);
  }

  function closeMenus() {
    showCameras(false);
    for (const dialog of dialogs) if (dialog.open) dialog.close();
  }

  function openMenu(id) {
    closeMenus();
    byId('last-event').hidden = true;
    const dialog = byId(id);
    dialog.querySelector('.dialog-message').textContent = systemStatus();
    dialog.showModal();
    render();
    dialog.querySelector('.scroll').scrollTop = 0;
  }

  for (const dialog of dialogs) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  }
  camera.addEventListener('click', () => showCameras(cameraMenu.hidden));
  byId('expand').addEventListener('click', () => expandView(!document.body.classList.contains('expanded')));
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.cameras')) showCameras(false);
  });
  document.addEventListener('pointerdown', event => {
    keyboardNavigation = false;
    if (!event.target.closest('.cameras')) showCameras(false);
  });
  reset.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || resetOwner !== null) return;
    reset.setPointerCapture(event.pointerId);
    startReset(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    reset.addEventListener(type, event => endReset(event.pointerId));
  }
  reset.addEventListener('contextmenu', event => event.preventDefault());
  function loseFocus() {
    resetOwner = null;
    clock.loseFocus();
  }
  window.addEventListener('blur', loseFocus);

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { action, value, toggle, select, open, close, view, tower } = button.dataset;
    if (open) {
      openMenu(open);
      if (tower) byId(tower + '-gate').focus();
    }
    if (close !== undefined) button.closest('dialog').close();
    if (view) {
      camera.value = view;
      write('view-name', button.textContent);
      for (const item of cameraMenu.querySelectorAll('button')) pressed(item, item === button);
      document.querySelector('.scene').dataset.view = view;
      showCameras(false);
      camera.focus({ preventScroll: true });
      camera.dispatchEvent(new Event('change'));
    }
    if (action) run(action, ['move', 'step-selection'].includes(action) ? Number(value) : value);
    if (toggle) run('toggle', toggle);
    if (select) {
      run('select', select);
      if (byId('console-title').getBoundingClientRect().top > innerHeight * .58) {
        byId('console-title').scrollIntoView({ block: 'start' });
      }
    }
  });

  function keyboardReset(event) {
    return event.target === reset && keyboardNavigation && [' ', 'Enter'].includes(event.key);
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Tab') keyboardNavigation = true;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (event.key === 'Escape') {
      if (dialogs.some(item => item.open)) return;
      if (!cameraMenu.hidden) {
        event.preventDefault();
        showCameras(false);
        camera.focus();
        return;
      }
      if (document.body.classList.contains('expanded')) {
        event.preventDefault();
        expandView(false);
        return;
      }
    }
    // S remains available over every menu. Modal navigation cannot send a ride command.
    if (event.key.toLowerCase() !== 's') {
      const menu = dialogs.find(item => item.open);
      if (menu && (menu.id !== 'service-tools' || !['m', 't'].includes(event.key.toLowerCase()))) return;
      if (!cameraMenu.hidden || document.body.classList.contains('expanded')) return;
    }
    if (event.key.toLowerCase() === 'r' || keyboardReset(event)) {
      event.preventDefault();
      if (!event.repeat) startReset('keyboard');
      return;
    }
    if (event.target instanceof HTMLElement && ['SUMMARY', 'A'].includes(event.target.tagName) && [' ', 'Enter'].includes(event.key)) return;
    if (keyboardNavigation && event.target instanceof HTMLButtonElement && [' ', 'Enter'].includes(event.key)) return;
    const input = keys[event.key] || keys[event.key.toLowerCase()];
    if (!Array.isArray(input)) return;
    event.preventDefault();
    if (!event.repeat) run(...input);
  });
  document.addEventListener('keyup', event => {
    if (event.key.toLowerCase() === 'r' || (resetOwner === 'keyboard' && [' ', 'Enter'].includes(event.key))) endReset('keyboard');
  });

  let lastReadout = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      loseFocus();
      return;
    }
    // Hidden tabs can receive no frames at all. Catch up through the normal
    // simulation rules before showing the first visible readout.
    clock.update();
    render();
    scene.draw();
  });
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    clock.update();
    // Leave the simulation clock precise. Only the reset gauge needs frame-rate DOM updates.
    if (resetOwner !== null || now - lastReadout >= 75) {
      render();
      lastReadout = now;
    }
    scene.draw(now);
  }

  render();
  scene.draw();
  requestAnimationFrame(frame);
})();

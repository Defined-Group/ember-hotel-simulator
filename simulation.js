/* Deterministic operator rules shared by the browser and the Node tests. */
(() => {
  const timing = Object.freeze({
    reset: 900, fill: 360, arrival: 1200, load: 2300, libraryCredit: 17000, show: 95000,
    check: 900, shaft: 1400, ride: 135000, unload: 1050, recovery: 1250
  });
  const capacity = Object.freeze({ library: 32, bay: 12 });
  const levelName = level => level === 1 ? 'Upper' : 'Lower';
  const bay = () => ({ enabled: false, waiting: 0, guests: 0, phase: 'empty', fill: null, job: null, test: false });
  const levels = [0, 1];
  const targets = ['library-1', 'library-2', ...['A', 'B', 'C'].flatMap(id => [id + '-upper', id + '-lower'])];

  function createSimulation() {
    const state = {
      powered: false, stopped: false, armed: false, mode: null, resetHeld: false, resetTime: 0,
      entrance: { enabled: false, guests: 12, arrivalTime: 0 },
      libraries: [
        { ...bay(), id: 'library-1', name: 'Library 1', exitLevel: 0, credit: null },
        { ...bay(), id: 'library-2', name: 'Library 2', exitLevel: 1, credit: null }
      ],
      queues: [0, 0],
      towers: ['A', 'B', 'C'].map(id => ({
        id, enabled: false, shaft: 0, shaftJob: null, ride: null, fault: false, repair: null,
        bays: levels.map(level => ({ ...bay(), id: id + '-' + levelName(level).toLowerCase(), level }))
      })),
      target: 'library-1', score: 0, riders: 0, cycles: 0, tests: 0, faults: 0, time: 0,
      events: [{ at: 0, message: 'Console offline. Switch on power to begin.' }]
    };

    function log(message) {
      state.events.unshift({ at: state.time, message });
      state.events.length = Math.min(state.events.length, 6);
    }

    function result(allowed, message) {
      log(message);
      return allowed;
    }

    function locate(id = state.target) {
      const library = state.libraries.find(item => item.id === id);
      if (library) return { station: library, name: library.name, tower: null };
      const tower = state.towers.find(item => id.startsWith(item.id + '-'));
      const station = tower?.bays.find(item => item.id === id);
      return station ? { station, tower, name: tower.id + ' ' + levelName(station.level).toLowerCase() } : null;
    }

    function busy(station) {
      return station.waiting > 0 || station.phase !== 'empty' || station.fill !== null;
    }

    function readiness(found) {
      const { station, tower, name } = found;
      if (!station.enabled) return name + ' is disabled.';
      if (tower && !tower.enabled) return 'Enable Tower ' + tower.id + ' first.';
      if (tower?.fault) return 'Tower ' + tower.id + ' has a service fault.';
      return null;
    }

    function sourceCount(station, tower) {
      return tower ? state.queues[station.level] : state.entrance.guests;
    }

    function waitCapacity(tower) {
      return tower ? capacity.bay : capacity.library;
    }

    function startJob(station, phase, duration) {
      station.phase = phase;
      station.job = { remaining: duration };
    }

    function toggle(id) {
      if (id === 'entrance') {
        const entrance = state.entrance;
        if (entrance.enabled && state.libraries.some(item => item.fill)) return result(false, 'Cancel library filling before closing the entrance.');
        entrance.enabled = !entrance.enabled;
        return result(true, entrance.enabled ? 'Entrance opened.' : 'Entrance closed.');
      }
      const tower = state.towers.find(item => item.id === id);
      if (tower) {
        if (tower.enabled && (tower.shaftJob || tower.ride || tower.repair || tower.bays.some(busy))) {
          return result(false, 'Tower ' + id + ' is in use.');
        }
        tower.enabled = !tower.enabled;
        return result(true, 'Tower ' + id + (tower.enabled ? ' enabled.' : ' disabled.'));
      }
      const found = locate(id);
      if (!found) return false;
      if (found.station.enabled && busy(found.station)) return result(false, found.name + ' is in use.');
      found.station.enabled = !found.station.enabled;
      return result(true, found.name + (found.station.enabled ? ' enabled.' : ' disabled.'));
    }

    function fill(found) {
      const { station, tower, name } = found;
      if (state.mode !== 'normal') return result(false, 'Guest filling requires Normal mode.');
      if (station.fill) return result(false, name + ' is already filling.');
      if (station.phase !== 'empty') return result(false, name + ' is occupied.');
      if (station.waiting >= waitCapacity(tower)) return result(false, name + ' waiting area is full.');
      if (!tower && !state.entrance.enabled) return result(false, 'Open the entrance first.');
      if (sourceCount(station, tower) === 0) return result(false, 'No guests are waiting at the source.');
      station.fill = { remaining: timing.fill };
      return result(true, 'Filling ' + name + '.');
    }

    function enter(found) {
      const { station, tower, name } = found;
      if (station.fill) return result(false, 'Finish or cancel filling before loading ' + name + '.');
      if (station.phase === 'empty') {
        if (state.mode !== 'normal') return result(false, 'Use T to close an empty bay for a maintenance test.');
        if (!station.waiting) return result(false, 'Use Space to fill the waiting area first.');
        station.guests = station.waiting;
        station.waiting = 0;
        startJob(station, 'loading', timing.load);
        return result(true, 'Loading ' + name + '.');
      }
      if (station.phase === 'loaded') {
        if (!tower && state.mode === 'normal') {
          startJob(station, 'show', timing.show);
          return result(true, name + ' pre-show started.');
        }
        if (tower && station.test === (state.mode === 'maintenance')) {
          startJob(station, 'checking', timing.check);
          return result(true, 'Checking ' + name + ' car.');
        }
      }
      if (station.phase === 'ready' && station.test === (state.mode === 'maintenance')) {
        if (tower.shaftJob || tower.ride || tower.shaft !== station.level) {
          return result(false, 'Dispatch needs an idle shaft at ' + name + '.');
        }
        station.phase = 'riding';
        tower.ride = { level: station.level, elapsed: 0 };
        return result(true, name + (station.test ? ' test dispatched.' : ' dispatched.'));
      }
      return result(false, name + ' is ' + station.phase + '. Check its mode and status.');
    }

    function move(found, level) {
      const { tower } = found;
      if (!tower) return result(false, 'Select a lift bay to move its shaft.');
      if (!tower.bays[level].enabled) return result(false, 'Enable the destination bay first.');
      if (tower.shaftJob || tower.ride) return result(false, 'Tower ' + tower.id + ' shaft is occupied.');
      if (tower.shaft === level) return result(false, 'Shaft is already at ' + levelName(level).toLowerCase() + '.');
      tower.shaftJob = { from: tower.shaft, to: level, elapsed: 0 };
      return result(true, 'Tower ' + tower.id + ' shaft moving ' + levelName(level).toLowerCase() + '.');
    }

    function command(action, value) {
      switch (action) {
        case 'select':
          if (!targets.includes(value)) return false;
          state.target = value;
          return true;
        case 'step-selection':
          return command('select', targets[(targets.indexOf(state.target) + value + targets.length) % targets.length]);
        case 'power':
          state.powered = !state.powered;
          state.armed = false;
          state.mode = null;
          state.resetHeld = false;
          state.resetTime = 0;
          return result(true, state.powered ? 'Power on. Hold R to reset.' : 'Power off. All motion paused.');
        case 'stop':
          state.stopped = true;
          state.armed = false;
          state.mode = null;
          state.resetHeld = false;
          state.resetTime = 0;
          return result(true, 'Emergency stop latched. All motion paused. Hold R with power on to reset.');
        case 'reset-start':
          if (!state.powered) return result(false, 'Switch on power before resetting.');
          state.resetHeld = true;
          state.resetTime = 0;
          state.armed = false;
          state.mode = null;
          return result(true, 'Hold reset until the gauge is full.');
        case 'reset-end':
          if (state.resetHeld) {
            state.resetHeld = false;
            state.resetTime = 0;
            return result(true, 'Reset released early. Hold R for the full gauge.');
          }
          return false;
        case 'mode':
          if (!state.powered || !state.armed || state.stopped) return result(false, 'Complete the reset before choosing a mode.');
          if (value !== 'normal' && value !== 'maintenance') return false;
          if (state.mode === value) return false;
          state.mode = value;
          return result(true, value === 'normal' ? 'Normal mode. Guest operations enabled.' : 'Maintenance mode. Guest operations paused.');
      }

      if (!state.powered || !state.armed || state.stopped || !state.mode) {
        return result(false, 'Controls interlocked. Power on, hold reset and choose a mode.');
      }
      if (action === 'toggle') return toggle(value);
      const found = locate();
      if (action === 'cancel') {
        if (!found.station.fill) return result(false, 'The selected waiting area is idle.');
        found.station.fill = null;
        return result(true, found.name + ' filling cancelled. Waiting guests retained.');
      }
      if (action === 'repair') {
        const { tower } = found;
        if (state.mode !== 'maintenance' || !tower?.fault || tower.repair) {
          return result(false, 'Select a faulted tower in Maintenance to service it.');
        }
        tower.repair = { remaining: timing.recovery };
        return result(true, 'Servicing Tower ' + tower.id + '.');
      }
      const blocked = readiness(found);
      if (blocked) return result(false, blocked);
      switch (action) {
        case 'fill': return fill(found);
        case 'enter': return enter(found);
        case 'move': return move(found, value);
        case 'test-door': {
          const { tower, station, name } = found;
          if (state.mode !== 'maintenance' || !tower || busy(station)) {
            return result(false, 'A maintenance test needs an enabled, empty lift bay.');
          }
          station.test = true;
          station.phase = 'loaded';
          return result(true, name + ' test door closed. Press Return to check the car.');
        }
        case 'fault':
          if (!found.tower) return result(false, 'Select a lift bay to simulate a tower fault.');
          found.tower.fault = true;
          state.faults++;
          state.score = Math.max(0, state.score - 5);
          return result(true, 'Tower ' + found.tower.id + ' fault latched. Service it in Maintenance.');
        default: return false;
      }
    }

    function tickFill(station, tower, name, elapsed) {
      if (!station.fill) return;
      station.fill.remaining -= elapsed;
      if (station.fill.remaining > 0) return;
      if (sourceCount(station, tower) > 0) {
        if (tower) state.queues[station.level]--;
        else state.entrance.guests--;
        station.waiting++;
      }
      if (station.waiting >= waitCapacity(tower) || sourceCount(station, tower) === 0) {
        station.fill = null;
        log(name + ' filling finished (' + station.waiting + ' waiting).');
      } else {
        station.fill.remaining += timing.fill;
      }
    }

    function tickStation(station, tower, name, elapsed) {
      if (state.mode === 'normal') tickFill(station, tower, name, elapsed);
      if (!station.job || station.test !== (state.mode === 'maintenance')) return;
      station.job.remaining -= elapsed;
      if (station.job.remaining > 0) return;
      station.job = null;
      switch (station.phase) {
        case 'loading':
          station.phase = 'loaded';
          if (!tower) station.credit = { remaining: timing.libraryCredit, points: station.guests * 8 };
          log(name + ' loaded.');
          break;
        case 'checking':
          station.phase = 'ready';
          log(name + ' car checked. Ready when the shaft is aligned.');
          break;
        case 'show': {
          const queue = station.exitLevel === 1 ? 'F' : 'G';
          state.queues[station.exitLevel] += station.guests;
          log(name + ' relit. ' + station.guests + (station.guests === 1 ? ' guest' : ' guests') + ' moved to queue ' + queue + '.');
          station.guests = 0;
          station.phase = 'empty';
          break;
        }
        case 'unloading':
          if (station.test) {
            state.tests++;
            log(name + ' test complete.');
          } else {
            state.riders += station.guests;
            state.cycles++;
            state.score += station.guests * 10;
            log(name + ' unloaded ' + station.guests + (station.guests === 1 ? ' rider.' : ' riders.'));
          }
          station.guests = 0;
          station.test = false;
          station.phase = 'empty';
          break;
      }
    }

    function tickTower(tower, elapsed) {
      if (tower.fault) {
        if (tower.repair && state.mode === 'maintenance') {
          tower.repair.remaining -= elapsed;
          if (tower.repair.remaining <= 0) {
            tower.repair = null;
            tower.fault = false;
            log('Tower ' + tower.id + ' serviced. Check mode to resume.');
          }
        }
        return;
      }
      if (tower.shaftJob) {
        tower.shaftJob.elapsed += elapsed;
        if (tower.shaftJob.elapsed >= timing.shaft) {
          tower.shaft = tower.shaftJob.to;
          tower.shaftJob = null;
          log('Tower ' + tower.id + ' shaft aligned ' + levelName(tower.shaft).toLowerCase() + '.');
        }
      }
      for (const station of tower.bays) tickStation(station, tower, tower.id + ' ' + levelName(station.level).toLowerCase(), elapsed);
      if (!tower.ride) return;
      const station = tower.bays[tower.ride.level];
      if (station.test !== (state.mode === 'maintenance')) return;
      tower.ride.elapsed += elapsed;
      if (tower.ride.elapsed >= timing.ride) {
        tower.ride = null;
        startJob(station, 'unloading', timing.unload);
        log('Tower ' + tower.id + ' returned. Unloading.');
      }
    }

    function tick(elapsed) {
      state.time += elapsed;
      if (state.resetHeld) {
        state.resetTime = Math.min(timing.reset, state.resetTime + elapsed);
        if (state.resetTime === timing.reset) {
          state.resetHeld = false;
          state.stopped = false;
          state.armed = true;
          log('Reset complete. Choose Normal or Maintenance.');
        }
        return;
      }
      if (!state.powered || !state.armed || state.stopped || !state.mode) return;
      if (state.entrance.enabled && state.mode === 'normal') {
        state.entrance.arrivalTime += elapsed;
        if (state.entrance.arrivalTime >= timing.arrival) {
          state.entrance.guests = Math.min(32, state.entrance.guests + 1);
          state.entrance.arrivalTime -= timing.arrival;
        }
      }
      for (const library of state.libraries) {
        // Credit runs independently of the show, based on the isolated delayed-load observation.
        if (library.credit && state.mode === 'normal') {
          library.credit.remaining -= elapsed;
          if (library.credit.remaining <= 0) {
            state.score += library.credit.points;
            library.credit = null;
          }
        }
        tickStation(library, null, library.name, elapsed);
      }
      for (const tower of state.towers) tickTower(tower, elapsed);
    }

    function advance(milliseconds) {
      if (!Number.isFinite(milliseconds) || milliseconds <= 0) return;
      // Small steps keep shared queue transfers ordered when multiple stations are filling.
      while (milliseconds > 0) {
        const elapsed = Math.min(milliseconds, 20);
        tick(elapsed);
        milliseconds -= elapsed;
      }
    }

    return { state, command, advance, locate };
  }

  const api = { createSimulation, timing, capacity, levelName };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.EmberSimulation = api;
})();

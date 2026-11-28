const routes = [
  {
    id: 'highlands', title: 'Northern highlands', motif: 'peaks',
    description: 'Follow the mountains from the Golden Triangle to the valley of Pai.',
    stops: [
      {
        code: 57, name: 'Chiang Rai',
        clue: 'At the Golden Triangle, Thailand meets Myanmar and Laos. Which province holds this river junction?',
        hint: 'Look at Thailand’s northern tip, northeast of Chiang Mai.',
        source: 'https://www.tourismthailand.org/Destinations/North/1',
      },
      {
        code: 50, name: 'Chiang Mai',
        clue: 'The summit of Doi Inthanon rises above the clouds here. Find the province with Thailand’s highest mountain.',
        hint: 'It borders both Myanmar and the province you just found.',
        source: 'https://www.tourismthailand.org/Articles/chiang-mai-s-lovely-mountains',
      },
      {
        code: 58, name: 'Mae Hong Son',
        clue: 'Narrow ridges overlook the valley at Pai Canyon. Find the mountainous province on the Myanmar frontier that contains Pai.',
        hint: 'Trace the northwestern border just west of Chiang Mai.',
        source: 'https://www.tourismthailand.org/Articles/4-natural-tourist-attractions-in-mae-hong-son',
      },
    ],
  },
  {
    id: 'kingdoms', title: 'Ancient kingdoms', motif: 'temple',
    description: 'Trace the sites of three early cities through the central plains.',
    stops: [
      {
        code: 14, name: 'Phra Nakhon Si Ayutthaya', aliases: ['Ayutthaya'],
        clue: 'North of Bangkok, an island of temple ruins marks the Siamese capital founded in 1350. Find its province.',
        hint: 'Follow the Chao Phraya north from Bangkok, past Pathum Thani.',
        source: 'https://whc.unesco.org/en/list/576/',
      },
      {
        code: 64, name: 'Sukhothai',
        clue: 'The ruins of Si Satchanalai share this province with the historic capital of a thirteenth-century kingdom.',
        hint: 'Look in the lower north, west of Phitsanulok.',
        source: 'https://whc.unesco.org/en/list/574/',
      },
      {
        code: 67, name: 'Phetchabun',
        clue: 'At Si Thep, earthen walls and the great mound of Khao Klang Nok survive from the Dvaravati period. Which province contains the site?',
        hint: 'Look east of Phitsanulok and north of Lop Buri.',
        source: 'https://whc.unesco.org/en/list/1662/',
      },
    ],
  },
  {
    id: 'andaman', title: 'Andaman passage', motif: 'sea',
    description: 'Chart island ports, offshore archipelagos and limestone bays.',
    stops: [
      {
        code: 83, name: 'Phuket',
        clue: 'An old tin-trading town with rows of Sino-European shophouses sits on this island province. Find it on the Andaman coast.',
        hint: 'Zoom in on the island immediately south of Phang Nga.',
        source: 'https://www.tourismthailand.org/Articles/stroll-the-historic-roads-in-phuket-old-town',
      },
      {
        code: 82, name: 'Phang Nga',
        clue: 'The Similan and Surin islands lie offshore from this mainland province. Find their stretch of the Andaman coast.',
        hint: 'The mainland at the north end of Sarasin Bridge belongs to this province.',
        source: 'https://www.tourismthailand.org/Destinations/Provinces/Phang%20Nga/348',
      },
      {
        code: 81, name: 'Krabi',
        clue: 'Limestone cliffs rise behind Railay Beach, while the Phi Phi islands lie offshore. Which province contains both?',
        hint: 'Look across the bay to the east of Phuket, north of Trang.',
        source: 'https://www.tourismthailand.org/Articles/year-round-trips-to-the-beautiful-seas-around-thailand',
      },
    ],
  },
];

const storageKey = 'siam-atlas-expeditions-v1';
const routeById = id => routes.find(route => route.id === id);
const validScore = value => Number.isInteger(value) && value >= 0 && value <= 300;
const normalize = value => String(value).normalize('NFKD').toLowerCase().replace(/[\s._-]/g, '').replace(/^th(?=\d)/, '');

function readJournal() {
  const journal = { trip: null, records: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return journal;
    for (const route of routes) {
      const record = saved.records?.[route.id];
      if (record && validScore(record.best) && Number.isSafeInteger(record.finishes) && record.finishes > 0) {
        journal.records[route.id] = { best: record.best, finishes: record.finishes };
      }
    }
    const trip = saved.trip;
    const route = routeById(trip?.route);
    if (route && Number.isInteger(trip.index) && trip.index >= 0 && trip.index <= route.stops.length &&
        validScore(trip.points) && Number.isInteger(trip.wrong) && trip.wrong >= 0 &&
        (trip.index < route.stops.length || journal.records[route.id])) {
      journal.trip = { route: route.id, index: trip.index, points: trip.points, wrong: Math.min(trip.wrong,77), hinted: trip.hinted === true };
    }
  } catch { /* The game remains playable when storage is unavailable. */ }
  return journal;
}

const motifPaths = {
  peaks: '<path d="m3 23 8-13 4 6 4-10 10 17H3Z"/><path d="m8.5 14 2.5 2 2.3-2m3-2.3 2.7 2.2 2.9-2.2"/><circle cx="7" cy="7" r="1.4"/>',
  temple: '<path d="M3 25h26M6 22h20M9 19h14M11 16h10M13 13h6l-2-4h-2l-2 4Zm3-9v5M6 22v-5l2-4 2 4v2m12 0v-2l2-4 2 4v5"/>',
  sea: '<path d="M2 22q3.5-3 7 0t7 0t7 0t7 0M3 26q3.5-3 7 0t7 0t7 0m-18-8L14 7l1.6 10.5m1.3.5 5.3-8 4 8.5"/><circle cx="22" cy="5.8" r="1.6"/>',
  compass: '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="9" stroke-dasharray="1 4"/><path d="m21.4 9.8-3.2 8.4-7.6 4 3.2-8.4Zm-7.6 4 4.4 4.4"/>',
};

const motif = name => '<svg class="exp-motif" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + motifPaths[name] + '</svg>';

export function createExpeditions({ onChange = () => {} } = {}) {
  const journal = readJournal();
  const dialog = document.createElement('dialog');
  dialog.className = 'exp-dialog';
  dialog.setAttribute('aria-labelledby', 'exp-title');
  document.body.append(dialog);
  let feedback = '';
  let previousFocus = null;

  function state() {
    const trip = journal.trip;
    const route = routeById(trip?.route);
    const stop = route?.stops[trip.index];
    return {
      active: !!stop, completed: !!route && !stop, routeTitle: route?.title || '',
      stop: route ? Math.min(trip.index + 1, route.stops.length) : 0,
      total: route?.stops.length || 0, clue: stop?.clue || '',
      hint: (trip?.hinted && stop?.hint) || '', feedback,
      points: trip?.points || 0, attempts: trip?.wrong || 0,
      charted: route ? route.stops.slice(0, trip.index).map(stop => String(stop.code)) : [],
    };
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(journal)); } catch { /* In-memory play continues. */ }
    onChange(state());
  }

  function header(title, eyebrow, icon) {
    return '<header class="exp-header"><div class="exp-emblem">' + motif(icon) + '</div><div><p class="exp-eyebrow">' + eyebrow +
      '</p><h2 id="exp-title" tabindex="-1">' + title + '</h2></div><button class="exp-close" type="button" data-exp="close" aria-label="Close expeditions"><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></header>';
  }

  function render(view) {
    const route = routeById(journal.trip?.route);
    const s = state();
    if (view === 'routes') {
      dialog.innerHTML = header('Choose an expedition', 'Field journal', 'compass') +
        '<div class="exp-content"><p class="exp-lead">Choose a route. Read each clue, then select the province on the map. Each first-try discovery earns 100 points.</p><div class="exp-routes">' +
        routes.map(item => {
          const record = journal.records[item.id];
          const score = record ? 'Best ' + record.best + ' / 300 · ' + record.finishes + (record.finishes === 1 ? ' finish' : ' finishes') : '3 stops';
          return '<button type="button" class="exp-route" data-exp="start" data-route="' + item.id + '"><span class="exp-route-icon">' + motif(item.motif) +
            '</span><span><strong>' + item.title + '</strong><span class="exp-desc">' + item.description +
            '</span><span class="exp-route-meta">' + score + '</span></span></button>';
        }).join('') + '</div></div>';
    } else if (view === 'briefing' && s.active) {
      dialog.innerHTML = header(route.title, 'Expedition in progress', route.motif) +
        '<div class="exp-content"><div class="exp-status"><span>Stop ' + s.stop + ' of ' + s.total + '</span><span>' + s.points + ' pts</span></div>' +
        '<div class="exp-progress" aria-hidden="true">' + route.stops.map((_, i) => '<i class="' + (i < s.stop - 1 ? 'charted' : i === s.stop - 1 ? 'current' : '') + '"></i>').join('') +
        '</div>' + (feedback ? '<p class="exp-feedback">' + feedback + '</p>' : '') + '<p class="exp-clue">' + s.clue + '</p>' +
        (s.hint ? '<p class="exp-hint"><b>Field hint</b> ' + s.hint + '</p>' : '') +
        '<div class="exp-actions"><button class="exp-primary" data-exp="close">Find on map</button>' +
        (s.hint ? '' : '<button class="exp-secondary" data-exp="hint">Reveal hint · −20 pts</button>') +
        '</div><div class="exp-foot"><span>Misses cost 20 pts. Each find earns at least 20.</span><button class="exp-text" data-exp="leave">Leave route</button></div></div>';
    } else if (view === 'result' && s.completed) {
      const record = journal.records[route.id];
      dialog.innerHTML = header('Expedition complete', route.title, route.motif) +
        '<div class="exp-content"><div class="exp-score"><strong>' + s.points + '<small> / 300 pts</small></strong><span>Personal best ' + record.best + '</span></div>' +
        '<p class="exp-lead">Your field journal contains all three stops. Open a province below to read about the landmark.</p><ol class="exp-log">' +
        route.stops.map(stop => '<li><a href="' + stop.source + '" target="_blank" rel="noopener noreferrer">' + stop.name + '</a></li>').join('') +
        '</ol><div class="exp-actions"><button class="exp-primary" data-exp="routes">Choose another route</button><button class="exp-secondary" data-exp="start" data-route="' + route.id + '">Play again</button></div></div>';
    } else if (view === 'leave' && s.active) {
      dialog.innerHTML = header('Leave this route?', route.title, route.motif) +
        '<div class="exp-content"><p class="exp-lead">Leaving discards this run. Your finished routes and personal bests stay in your field journal.</p>' +
        '<div class="exp-actions"><button class="exp-primary" data-exp="briefing">Keep playing</button><button class="exp-secondary" data-exp="abandon">Leave route</button></div></div>';
    }
    if (dialog.open) dialog.querySelector('#exp-title')?.focus();
  }

  function open(view) {
    const s = state();
    if (!dialog.open) previousFocus = document.activeElement;
    render(view || (s.active ? 'briefing' : s.completed ? 'result' : 'routes'));
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('#exp-title')?.focus();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  function start(id) {
    if (!routeById(id)) return;
    feedback = '';
    journal.trip = { route: id, index: 0, points: 0, wrong: 0, hinted: false };
    save();
    open('briefing');
  }

  function guess(value) {
    const trip = journal.trip;
    const route = routeById(trip?.route);
    const stop = route?.stops[trip.index];
    if (!stop || value === undefined || value === null) return false;
    const ids = (typeof value === 'object' ? [value.code, value.id, value.name] : [value]).filter(id => id !== undefined && id !== null).map(normalize);
    if (!ids.length) return false;
    const solutions = [stop.code, stop.name, ...(stop.aliases || [])].map(normalize);
    if (!ids.some(id => solutions.includes(id))) {
      trip.wrong = Math.min(77, trip.wrong + 1);
      feedback = 'Try another province. Reopen the clue for a field hint.';
      save();
      if (dialog.open) render('briefing');
      return true;
    }
    const earned = Math.max(20, 100 - 20 * (trip.wrong + Number(trip.hinted)));
    trip.points += earned;
    trip.index++;
    trip.wrong = 0;
    trip.hinted = false;
    feedback = stop.name + ' charted · +' + earned + ' pts';
    const finished = trip.index === route.stops.length;
    if (finished) {
      const prev = journal.records[route.id];
      journal.records[route.id] = { best: Math.max(trip.points, prev?.best || 0), finishes: (prev?.finishes || 0) + 1 };
    }
    save();
    open(finished ? 'result' : 'briefing');
    return true;
  }

  dialog.addEventListener('click', event => {
    const button = event.target.closest('button[data-exp]');
    if (!button) {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      }
      return;
    }
    const action = button.dataset.exp;
    if (action === 'close') close();
    else if (action === 'start') start(button.dataset.route);
    else if (action === 'hint' && state().active) {
      journal.trip.hinted = true;
      save();
      render('briefing');
    } else if (action === 'abandon') {
      feedback = '';
      journal.trip = null;
      save();
      render('routes');
    } else if (action === 'routes' && !state().active) {
      feedback = '';
      journal.trip = null;
      save();
      render('routes');
    } else if (action === 'leave' || action === 'briefing') render(action);
  });
  dialog.addEventListener('close', () => {
    if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
    previousFocus = null;
  });
  return { open: () => open(), close, state, guess, destroy: () => { close(); dialog.remove(); } };
}

/* NVC 4001 · enhanced study workspace; no AI or backend storage */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { units, observations } = window.NVC_DETAIL,
    { specs, annexDetail } = window.NVC_LABS;
  const { lessons, annexes } = window.NVC_DATA;
  const escape = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const safe = (v) => escape(v),
    cap = (s, n) => String(s ?? '').slice(0, n);
  const group = (u) => parseInt(u.ref, 10);
  const normalize = (v) =>
    String(v ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const R = window.NVC_RESOURCES;
  const storageKey = 'nvc4001_v2';
  let state = { visited: {}, passed: {}, notes: {}, drafts: {}, plans: [], readSize: 1, last: null };
  let saveFailed = false;
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (s && typeof s === 'object') state = { ...state, ...s };
  } catch (e) {
    saveFailed = true;
  }
  for (const k of ['visited', 'passed', 'notes', 'drafts'])
    if (!state[k] || typeof state[k] !== 'object' || Array.isArray(state[k])) state[k] = {};
  if (!Array.isArray(state.plans)) state.plans = [];
  const keys = new Set(units.map((u) => u.ref));
  if (![1, 1.12, 1.25].includes(state.readSize)) state.readSize = 1;
  if (state.last)
    state.last = keys.has(state.last.unit)
      ? {
          unit: state.last.unit,
          stage:
            Number.isInteger(state.last.stage) && state.last.stage >= 0 && state.last.stage < 7
              ? state.last.stage
              : 0,
        }
      : null;
  for (const u of units) {
    const stages = state.visited[u.ref];
    if (stages)
      state.visited[u.ref] = Array.isArray(stages)
        ? [...new Set(stages.filter((i) => Number.isInteger(i) && i >= 0 && i < 7))]
        : [];
    const key = 'quiz:' + u.ref;
    if (state.drafts[key] && (typeof state.drafts[key] !== 'object' || Array.isArray(state.drafts[key])))
      delete state.drafts[key];
  }
  // Never report a successful save until the value reads back unchanged.
  function store() {
    try {
      const data = JSON.stringify(state);
      localStorage.setItem(storageKey, data);
      if (localStorage.getItem(storageKey) !== data) throw new Error('Verificación fallida');
      saveFailed = false;
    } catch {
      saveFailed = true;
    }
    showSaveStatus(true);
    return !saveFailed;
  }
  function showSaveStatus(attempt = false) {
    $('save-error').hidden = !saveFailed;
    $('partial-backup').hidden = !currentLab;
    const el = $('save-status');
    if (el)
      el.textContent = saveFailed
        ? 'No se pudo guardar en este navegador. Descarga el borrador antes de salir.'
        : attempt && currentLab
          ? 'Borrador local guardado.'
          : '';
  }
  // Export the current form even if incomplete, without unrelated notes or records.
  function partialBackup() {
    if (!currentLab) return;
    const rows = [
      [R.status.label, 'Borrador de ' + labTitles[currentLab] + ' · sin validar'],
      ['Campo', 'Valor'],
    ];
    $('practice')
      .querySelectorAll('[data-draft]')
      .forEach((e) => {
        const prefix = e.id.startsWith('initial-')
          ? 'Inicial · '
          : e.id.startsWith('residual-')
            ? 'Prevista · '
            : e.id.startsWith('qual-')
              ? 'C.5 · '
              : e.closest('fieldset[data-hours]')
                ? 'Registro ' + (Number(e.closest('fieldset').dataset.hours) + 1) + ' · '
                : e.closest('details')
                  ? e.closest('details').querySelector('summary').textContent + ' · '
                  : '';
        const label = e.labels?.[0]?.firstChild?.textContent?.trim() || e.id;
        const data =
          e.type === 'checkbox'
            ? e.checked
              ? 'Sí'
              : 'No'
            : e.tagName === 'SELECT'
              ? e.value
                ? e.selectedOptions[0].textContent
                : ''
              : e.value;
        rows.push([prefix + label, data]);
      });
    csv('NVC4001_' + currentLab + '_borrador.csv', rows);
  }
  function backup() {
    if (currentLab) state.drafts[currentLab] = getDraft();
    downloadFile(
      'NVC4001_borradores.json',
      JSON.stringify({ proyecto: R.status.label, version: 2, datos: state }, null, 2),
      'application/json',
    );
  }
  window.addEventListener('beforeunload', (e) => {
    if (saveFailed) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  let route = { tab: 'home' },
    currentLab = null,
    restoring = false;
  const sections = ['home', 'study', 'annex', 'practice', 'progress'];
  const validLabs = [
    'context',
    'roles',
    'policy',
    'diagnosis',
    'iperc',
    'hierarchy',
    'plan',
    'training',
    'change',
    'indicators',
    'audit',
    'corrective',
    'manual',
  ];
  const labTitles = {
    context: 'Contexto',
    roles: 'Roles',
    policy: 'Política',
    diagnosis: 'Diagnóstico',
    iperc: 'IPERC',
    hierarchy: 'Jerarquía',
    plan: 'Plan anual',
    training: 'Capacitación',
    change: 'Gestión del cambio',
    indicators: 'Indicadores',
    audit: 'Auditoría',
    corrective: 'Acciones correctivas',
    manual: 'Manual',
  };
  const stageNames = [
    'Concepto',
    'Requisito',
    'Visualiza',
    'Implementa',
    'Caso',
    'Evidencias',
    'Aplica',
  ];
  const chapterPublicUrls = {
      1: '/capitulos/1-objeto/',
      2: '/capitulos/2-alcance/',
      3: '/capitulos/3-referencias-normativas/',
      4: '/capitulos/4-terminos-y-definiciones/',
      5: '/capitulos/5-contexto-de-la-organizacion/',
      6: '/capitulos/6-roles-responsabilidades-y-liderazgo/',
      7: '/capitulos/7-participacion-de-trabajadores-y-otras-partes/',
      8: '/capitulos/8-politica-de-sst/',
      9: '/capitulos/9-planificacion/',
      10: '/capitulos/10-apoyo/',
      11: '/capitulos/11-operacion/',
      12: '/capitulos/12-evaluacion-del-sgsst/',
      13: '/capitulos/13-mejora-continua/',
    },
    annexPublicUrls = {
      A: '/anexos/a-politica-de-sst/',
      B: '/anexos/b-diagnostico-inicial/',
      C: '/anexos/c-iperc/',
      D: '/anexos/d-planificacion-anual/',
      E: '/anexos/e-manual-del-sgsst/',
    };
  const sceneNames = [
    'Planificación colaborativa',
    'Evaluación de exposición',
    'Inspección de controles',
    'Revisión y mejora',
  ];
  const sceneAlt = [
    'Profesionales y trabajadores analizan un plan preventivo',
    'Profesional de higiene evalúa ruido junto a maquinaria',
    'Personal verifica una protección de máquina',
    'Equipo revisa indicadores y oportunidades de mejora',
  ];
  function scene(i, cls = '') {
    return (
      '<div class="scene ' +
      cls +
      '"><img src="assets/sst-scenes-hd.png" alt="" loading="lazy" aria-hidden="true" class="scene-image scene-' +
      i +
      '"><span class="scene-caption">' +
      sceneNames[i] +
      '</span><span class="sr-only">' +
      sceneAlt[i] +
      '</span></div>'
    );
  }
  const sceneFor = (u) => (group(u) <= 8 ? 0 : group(u) === 9 ? 1 : group(u) <= 11 ? 2 : 3);
  function routeTo(r, replace = false) {
    persistDraft();
    route = r;
    const path = r.workshop
      ? '#study/taller'
      : '#' +
        r.tab +
        (r.unit
          ? '/' + encodeURIComponent(r.unit) + '/' + (r.stage ?? 0)
          : r.chapter
            ? '/cap-' + r.chapter
            : r.letter
              ? '/' + r.letter
              : r.lab
                ? '/' + r.lab
                : r.critical
                  ? '/observaciones'
                  : r.glossary
                    ? '/glosario'
                    : '');
    if (location.hash !== path) {
      if (replace) history.replaceState(null, '', path);
      else history.pushState(null, '', path);
    }
    draw(true);
  }
  function parseRoute() {
    const [path, params] = location.hash.slice(1).split('?');
    const p = path.split('/');
    if (path === 'study' && params) {
      const qs = new URLSearchParams(params);
      return { tab: 'study', q: cap(qs.get('q'), 120), phase: qs.get('fase') || '' };
    }
    if (path === 'study/taller') return { tab: 'study', workshop: true };
    const tab = sections.includes(p[0]) ? p[0] : 'home';
    if (tab === 'study' && p[1] === 'glosario') return { tab, glossary: true };
    if (tab === 'study' && p[1]?.startsWith('cap-')) return { tab, chapter: Number(p[1].slice(4)) };
    if (tab === 'study' && p[1]) {
      let u;
      try {
        u = decodeURIComponent(p[1]);
      } catch (e) {}
      if (keys.has(u))
        return { tab, unit: u, stage: Math.max(0, Math.min(6, Math.trunc(Number(p[2])) || 0)) };
    }
    if (tab === 'progress' && p[1] === 'observaciones') return { tab, critical: true };
    if (tab === 'annex' && Object.hasOwn(annexDetail, p[1])) return { tab, letter: p[1] };
    if (tab === 'practice' && validLabs.includes(p[1])) return { tab, lab: p[1] };
    return { tab };
  }
  function nextUnit() {
    return units.find((u) => !state.passed[u.ref]) || units[0];
  }
  function unitVisited(u) {
    return (state.visited[u.ref] || []).length;
  }
  function progressCount() {
    return units.filter((u) => state.passed[u.ref]).length;
  }
  function draw(focus = false) {
    sections.forEach((id) => ($(id).hidden = id !== route.tab));
    document.querySelectorAll('[data-nav]').forEach((b) => {
      const on = b.dataset.nav === route.tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    currentLab = null;
    switch (route.tab) {
      case 'home':
        renderHome();
        break;
      case 'study':
        if (route.workshop) renderWorkshop();
        else if (route.glossary) renderGlossary();
        else if (route.unit) renderUnit();
        else if (route.chapter) renderChapter(route.chapter);
        else renderStudy();
        break;
      case 'annex':
        renderAnnex();
        break;
      case 'practice':
        renderPractice(route.lab);
        break;
      case 'progress':
        if (route.critical) renderCritical();
        else renderProgress();
        break;
    }
    document.documentElement.style.setProperty('--read-scale', state.readSize || 1);
    showSaveStatus();
    if (focus) {
      window.scrollTo(0, 0);
      const h = document.querySelector('.view:not([hidden]) :is(h1,h2):not([hidden] *)');
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    }
  }
  function community() {
    const icons = {
      whatsapp:
        '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-4.6A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8 7.5c-1.7 2.6 1.5 6.4 4.5 7.5 1.9.7 3.3-.6 3.5-1.7l-2.5-1.2-1 1c-1.5-.7-2.5-1.8-3.1-3.1l.9-1L9.2 7Z" fill="currentColor" stroke="none"/>',
      instagram:
        '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
      linkedin:
        '<path d="M5 9v11M10 20V9m0 4c0-5 8-5 8 0v7"/><circle cx="5" cy="5" r="1.5" fill="currentColor" stroke="none"/>',
      home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3Z"/>',
      register: '<circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m3-14v8m-4-4h8"/>',
    };
    const icon = (k) =>
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      icons[k] +
      '</svg>';
    return (
      '<section class="card community-card" aria-labelledby="community-title"><p class="eyebrow">Aprendizaje colaborativo · La Movida de SST+</p><h2 id="community-title">Estudia y crece con la comunidad</h2><p>Comparte criterios técnicos, participa en el estudio de normativa y accede a nuestras herramientas y recursos de SST.</p><a class="register-cta" href="https://registro.movidasst.com/">' +
      icon('register') +
      '<span><b>Únete a la comunidad</b><small>Registro gratuito de profesionales</small></span><span aria-hidden="true">›</span></a><div class="social-grid"><a class="social whatsapp" href="https://whatsapp.com/channel/0029Va0mlH5Jf05mrcCz8r3e" target="_blank" rel="noopener noreferrer">' +
      icon('whatsapp') +
      '<b>WhatsApp</b><small>Canal oficial</small></a><a class="social instagram" href="https://www.instagram.com/movidasst/" target="_blank" rel="noopener noreferrer">' +
      icon('instagram') +
      '<b>Instagram</b><small>@movidasst</small></a><a class="social linkedin" href="https://www.linkedin.com/company/movidasst/" target="_blank" rel="noopener noreferrer">' +
      icon('linkedin') +
      '<b>LinkedIn</b><small>La Movida de SST+</small></a></div><a class="main-site" href="https://www.movidasst.com/">' +
      icon('home') +
      '<span>Ir a la página principal</span><span aria-hidden="true">›</span></a></section>'
    );
  }
  function renderHome() {
    const p = Math.round((progressCount() / units.length) * 100);
    $('home').innerHTML =
      '<div class="hero v2-hero"><div><p class="eyebrow">Guía de estudio · Venezuela</p><h1>NVC COVENIN<br>4001:2026</h1><p>Estudia el proyecto de gestión de seguridad y salud en el trabajo. Explora sus 35 unidades y pon a prueba tus decisiones en Taller Horizonte.</p><div class="actions"><button class="button" data-v2="resume">Continuar estudio</button><button class="button secondary" data-v2="critical">Lectura crítica</button></div><button class="text-action" data-v2="study">Explorar capítulos y numerales →</button></div>' +
      scene(0, 'hero-scene') +
      '</div>' +
      '<div class="stats"><div class="stat"><b>35</b><span>Unidades</span></div><div class="stat"><b>13 + 5</b><span>Capítulos y anexos</span></div><div class="stat"><b>' +
      p +
      '%</b><span>Superadas</span></div></div>' +
      '<section class="card workshop-teaser"><p class="eyebrow">Caso para el grupo · Taller Horizonte</p><h2>¿El taller puede demostrar que cumple?</h2><p>En la línea de corte hay diez resguardos. ¿Cómo comprobarías que protegen a quienes trabajan en el último turno?</p><button class="button" data-v2="workshop">Abrir actividad para WhatsApp</button></section>' +
      '<section class="card"><p class="eyebrow">Mapa del SGSST</p><h2>Explora el sistema por capítulos</h2><p class="muted">Agrupación didáctica según el ciclo de mejora continua.</p><div class="system-map"><button data-chapter="5">Contexto · 5</button><div class="map-arrow" aria-hidden="true">↓</div><div class="map-row"><button data-chapter="6">Liderazgo · 6</button><button data-chapter="7">Participación · 7</button><button data-chapter="8">Política · 8</button></div><div class="map-arrow" aria-hidden="true">↓</div><div class="map-cycle"><button data-chapter="9">Planificar · 9</button><div class="map-do"><button data-chapter="10">Hacer · 10<br>Apoyo</button><button data-chapter="11">Hacer · 11<br>Operación</button></div><button data-chapter="13">Actuar · 13</button><button data-chapter="12">Verificar · 12</button></div></div></section>' +
      '<div class="grid two"><section class="card">' +
      scene(1) +
      '<h2>Practica con controles y mediciones</h2><p>Ensaya el diagnóstico, el cálculo IPERC y la evaluación de indicadores.</p><button class="button" data-v2="practice">Abrir laboratorios</button></section><section class="card">' +
      scene(3) +
      '<h2>Retoma tus apuntes</h2><p>Consulta las etapas visitadas y descarga tus notas personales.</p><button class="button secondary" data-v2="progress">Mi avance y notas</button></section></div>' +
      community();
  }
  const invitation =
    'En Taller Horizonte, los operadores cuentan que al final del turno tienen menos tiempo para resolver los atascos de la línea. La empresa presenta una matriz IPERC, un plan y un manual. ¿Cómo comprobarías si el PSST atiende lo que pasa en ese turno? Cita un numeral del proyecto y una referencia venezolana.';
  function renderWorkshop() {
    $('study-list').hidden = false;
    $('study-detail').hidden = true;
    const message =
      'Taller Horizonte · Caso ficticio de La Movida de SST+\n\n' +
      invitation +
      '\n\nhttps://nvc4001.movidasst.com/#study/taller';
    $('study-list').innerHTML =
      '<button class="button secondary" data-v2="study">← Estudiar</button><section class="card workshop"><p class="eyebrow">Taller Horizonte · Discusión en grupo</p><h2>¿El taller puede demostrar que cumple?</h2><p>En este taller ficticio de fabricación metálica trabajan 32 personas.</p>' +
      '<h3>Antes de debatir</h3><p>Un proceso peligroso puede surgir de la interacción de las personas con los materiales, los equipos y la organización del trabajo. La evaluación orienta los controles. El Programa de Seguridad y Salud en el Trabajo (PSST) organiza acciones y seguimiento con la participación de los trabajadores.</p>' +
      '<h3>Pregunta para WhatsApp</h3><blockquote id="group-text">' +
      safe(invitation) +
      '</blockquote><div class="actions"><button data-v2="copy-case" class="button">Copiar mensaje</button><a class="button secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' +
      encodeURIComponent(message) +
      '">Abrir WhatsApp</a></div><p id="copy-feedback" role="status"></p>' +
      '<details class="annex-fold"><summary>Pauta para quien modera</summary><h3>1. Reconstruye la actividad</h3><p>Compara los ritmos de producción y el tiempo disponible en cada turno con los operadores. Pide evidencia del aporte de los delegados y de la validación de la información en asamblea general.</p>' +
      '<h3>2. Sigue una medida del PSST</h3><p>Desde el diagnóstico hasta la verificación, identifica responsable, recursos, frecuencia, evidencia y criterio de eficacia. Comprueba las actas de aprobación y el trámite ante INPSASEL. Incluye el seguimiento de la jornada, los descansos y el uso del tiempo libre.</p>' +
      '<h3>3. Lee dos indicadores juntos</h3><p>Se verificaron ocho de los diez resguardos al cierre del plazo y seis de los ocho superaron la prueba funcional. ¿Qué mide cada porcentaje?</p><div class="paired"><div><strong>8 de 10 = 80 %</strong>Verificados en plazo · cumplimiento del plan</div><div><strong>6 de 8 = 75 %</strong>Superaron la prueba · eficacia entre los verificados</div></div>' +
      '<p>¿Qué harías con los dos que fallaron y con los dos pendientes? Separa los fallos conocidos de la falta de evidencia. Corrige y vuelve a comprobar los primeros. Verifica los pendientes sin presumir su eficacia. Evita la exposición mientras falte protección eficaz.</p><p class="hint">La lectura en pares es una propuesta didáctica de La Movida de SST+.</p></details>' +
      '<h3>Fuentes para el debate</h3><p>Proyecto 9.2.3, 9.3.1.5, 11.2 y 12.1.3. ' +
      R.cite('nt', 'arts. 11, 14, 17 y 18') +
      ' · ' +
      R.cite('reg', 'arts. 81 y 82') +
      '.</p><div class="actions">' +
      ['diagnosis', 'plan', 'indicators']
        .map(
          (k) =>
            '<button class="button secondary" data-lab-open="' + k + '">' + labTitles[k] + '</button>',
        )
        .join('') +
      '</div></section>';
    $('group-text').dataset.message = message;
  }
  async function copyCase() {
    const el = $('group-text'),
      feedback = $('copy-feedback');
    try {
      await navigator.clipboard.writeText(el.dataset.message);
      feedback.textContent = 'Mensaje y enlace copiados.';
    } catch {
      el.textContent = el.dataset.message;
      window.getSelection().selectAllChildren(el);
      feedback.textContent = 'Texto seleccionado. Usa la opción Copiar del dispositivo.';
    }
  }
  function unitCount(n) {
    return n === 1 ? '1 unidad' : n + ' unidades';
  }
  function chapterCard(l) {
    const u = units.filter((x) => group(x) === Number(l[0])),
      done = u.filter((x) => state.passed[x.ref]).length;
    return (
      '<button class="chapter" data-chapter="' +
      l[0] +
      '"><span class="num">' +
      l[0] +
      '</span><span><b>' +
      safe(l[1]) +
      '</b><small>' +
      safe(l[2]) +
      ' · ' +
      unitCount(u.length) +
      '</small><span class="tiny-progress">Avance · ' +
      done +
      ' / ' +
      u.length +
      '</span></span></button>'
    );
  }
  function unitCard(u) {
    return (
      '<button class="chapter unit-card" data-unit="' +
      safe(u.ref) +
      '"><span class="num">' +
      safe(u.ref) +
      '</span><span><b>' +
      safe(u.title) +
      '</b><small>p. ' +
      safe(u.page) +
      ' · ' +
      unitVisited(u) +
      '/7 etapas visitadas</small>' +
      (state.passed[u.ref] ? '<span class="done">✓ Actividad superada</span>' : '') +
      '</span></button>'
    );
  }
  const glossaryTerms = [
    [
      'Procesos peligrosos',
      'NT-04-2023 · arts. 11 y 14',
      'Surgen de la interacción entre la actividad, los objetos y medios de trabajo, el entorno y la organización. Identifícalos con quienes realizan el trabajo.',
    ],
    [
      'Incidente en la NT-04-2023',
      'Art. 11',
      'Suceso vinculado al trabajo que interrumpe el curso de la actividad sin daño a la salud. Si hay lesión, revisa la LOPCYMAT y las obligaciones aplicables.',
    ],
    [
      'SGSST',
      '4.8 · remite a ISO 45001',
      'Sistema de gestión que integra responsabilidades, procesos, recursos y mejora para alcanzar resultados preventivos.',
    ],
    [
      'SSST',
      '4.9',
      'Estructura propia o mancomunada de promoción, prevención y vigilancia epidemiológica. No equivale a todo el sistema ni sustituye al empleador.',
    ],
    [
      'CSSL',
      '6.3 / 7',
      'Espacio de participación y cooperación en la gestión; el proyecto asigna comunicación de acuerdos y colaboración con SSST.',
    ],
    [
      'PSST',
      '3 / 9.3',
      'Programa de Seguridad y Salud en el Trabajo. Referencia legal citada en el proyecto; el programa se articula con la planificación del sistema, pero no agota todo el SGSST.',
    ],
    [
      'Peligro',
      '4.4 · remite a ISO 45001',
      'Fuente o situación con potencial de causar daño. Ejemplo: partes móviles accesibles.',
    ],
    [
      'Exposición',
      'Anexo C, C.4',
      'Interacción con un peligro durante una tarea; caracteriza frecuencia, duración y condiciones.',
    ],
    [
      'Riesgo para la SST',
      '4.7 · remite a ISO 45001',
      'Enfoque didáctico: combinación de posibilidad de evento o exposición peligrosa y gravedad del daño relacionado.',
    ],
    [
      'Consecuencia',
      'Anexo C, C.3',
      'Daño previsible si ocurre el evento o exposición; no es el peligro ni la actividad.',
    ],
    [
      'Incidente',
      '4.3 · remite a ISO 45001:2018, 3.35',
      'Evento relacionado con el trabajo que puede ocasionar o ha ocasionado lesión o deterioro de la salud.',
    ],
    [
      'Evaluación de riesgos',
      '4.2 / 9.5',
      'Analiza probabilidad y consecuencias para orientar decisiones de control.',
    ],
    [
      'IPERC',
      '9.5.1 / anexo C',
      'Identificación de peligros, evaluación de riesgos y determinación de controles. El anexo C es una metodología informativa posible.',
    ],
    [
      'Control operacional',
      '11.2',
      'Aplicación y mantenimiento de procesos y medidas de prevención y control en el trabajo real.',
    ],
    [
      'Competencia',
      '10.2',
      'Capacidad demostrada para aplicar conocimientos y habilidades; no basta asistir a una capacitación.',
    ],
    [
      'Corrección',
      '13.2.1',
      'Acción para controlar y corregir la no conformidad y sus consecuencias inmediatas.',
    ],
    [
      'Acción correctiva',
      '13.2.2–3',
      'Acción sobre causas para evitar recurrencia, con verificación de eficacia.',
    ],
    [
      'Indicador',
      '12.1',
      'Medida definida para seguimiento y análisis del cumplimiento o resultado del sistema.',
    ],
    [
      'Evidencia objetiva',
      '10.4.7 / 12.2.3',
      'Información verificable que permite sustentar un hallazgo o demostrar aplicación; no garantiza por sí sola eficacia.',
    ],
  ];
  function renderGlossary() {
    $('study-list').hidden = false;
    $('study-detail').hidden = true;
    $('study-list').innerHTML =
      '<button class="button secondary" data-v2="study">← Estudiar</button><div class="card" style="margin-top:14px"><p class="eyebrow">Capítulos 3 y 4</p><h2>Glosario y mapa normativo</h2><p>Explicaciones pedagógicas, no transcripciones ni definiciones oficiales. Para los términos remitidos a ISO 45001 consulta esa norma.</p><label for="glossary-search">Buscar término</label><input class="input" type="search" id="glossary-search" placeholder="Ej. riesgo, SSST, PSST"><div id="glossary-results"></div></div><div class="card" style="margin-top:14px"><h3>Relación de referencias</h3><div class="system-map"><div class="map-row"><button data-chapter="3">LOPCYMAT y LOTTT<br>Marco legal citado</button><button data-chapter="3">NT SSST y PSST<br>Exigencias específicas citadas</button><button data-chapter="3">ISO 45001<br>Referencia técnica y términos</button></div><div class="map-arrow">↓</div><button data-chapter="5">Proyecto NVC 4001:2026<br>Requisitos del SGSST</button><div class="map-arrow">↓</div><button data-chapter="9">Aplicación según contexto y requisitos pertinentes</button></div><p class="hint">OIT, OPS y SUNAFIL también se citan en el capítulo 3. El mapa no establece una jerarquía legal ni sustituye la revisión de vigencia.</p></div>';
    filterGlossary();
  }
  function filterGlossary() {
    const q = normalize($('glossary-search')?.value || '');
    $('glossary-results').innerHTML =
      glossaryTerms
        .filter((x) => normalize(x.join(' ')).includes(q))
        .map(
          ([t, r, v]) =>
            '<details class="annex-fold"><summary>' +
            safe(t) +
            '</summary><span class="tag">' +
            safe(r) +
            '</span><p>' +
            safe(v) +
            '</p></details>',
        )
        .join('') || '<p>Sin coincidencias.</p>';
  }
  function renderStudy() {
    $('study-list').hidden = false;
    $('study-detail').hidden = true;
    $('study-list').innerHTML =
      '<p class="eyebrow">Ruta de estudio</p><h2>Capítulos y numerales</h2><p>Selecciona un capítulo o busca un término, numeral o concepto.</p><div class="actions"><button class="button secondary" data-v2="glossary">Glosario y mapa normativo</button></div><div class="filterbar"><input id="v2-search" class="input" type="search" maxlength="120" placeholder="Ej. 8.3.2.6, procesos peligrosos" aria-label="Buscar en la guía"><select id="v2-phase" aria-label="Filtrar fase"><option value="">Todas las fases</option>' +
      ['Fundamentos', 'Planificar', 'Hacer', 'Verificar', 'Actuar']
        .map((x) => '<option>' + x + '</option>')
        .join('') +
      '</select></div><p id="search-count" role="status" class="hint"></p><div class="chapter-grid" id="v2-search-results"></div>';
    $('v2-search').value = route.q || '';
    $('v2-phase').value = route.phase || '';
    search(false);
  }
  function search(remember = true) {
    const input = $('v2-search').value,
      phase = $('v2-phase').value;
    const q = normalize(input)
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/^(?:numeral|apartado|capitulo)\s+/, '')
      .replace(/\.$/, '');
    if (remember) {
      const params = new URLSearchParams();
      if (input) params.set('q', input);
      if (phase) params.set('fase', phase);
      history.replaceState(null, '', '#study' + (params.size ? '?' + params : ''));
    }
    const chapters = lessons.filter((l) => !phase || l[3] === phase);
    const results = $('v2-search-results');
    const count = $('search-count');
    if (!q) {
      results.innerHTML = chapters.map(chapterCard).join('');
      count.textContent = '';
      return;
    }
    const numeric = /^\d+(\.\d+)*$/.test(q);
    const us = units.filter((u) => {
      if (!chapters.some((l) => Number(l[0]) === group(u))) return false;
      if (numeric)
        return (
          q === String(group(u)) || u.numbers.includes(q) || u.numbers.some((n) => n.startsWith(q + '.'))
        );
      const [key, task, tags] = R.links[u.ref];
      const all = normalize(
        [
          u.ref,
          u.title,
          u.definition,
          u.concept,
          u.requirement,
          u.steps.join(' '),
          u.example,
          u.evidence,
          u.question,
          task,
          tags,
          R.legal[key][0],
        ].join(' '),
      );
      return all.includes(q) || q.split(' ').every((word) => all.includes(word));
    });
    const aa =
      numeric || phase
        ? []
        : annexes.filter((a) =>
            normalize('anexo ' + a.join(' ') + ' ' + JSON.stringify(annexDetail[a[0]])).includes(q),
          );
    count.textContent = [
      us.length ? unitCount(us.length) : '',
      aa.length ? (aa.length === 1 ? '1 anexo' : aa.length + ' anexos') : '',
    ].filter(Boolean).join(' y ') || 'Sin resultados';
    results.innerHTML =
      us.map((u) => unitCard(u).replace('data-unit=', 'data-found="1" data-unit=')).join('') +
        aa
          .map(
            (a) =>
              '<button class="chapter" data-annex="' +
              a[0] +
              '"><span class="num">' +
              a[0] +
              '</span><span><b>' +
              safe(a[1]) +
              '</b><small>Anexo · ' +
              safe(a[2]) +
              '</small></span></button>',
          )
          .join('') || '<p>No hay coincidencias. Prueba otro término.</p>';
  }
  function renderChapter(n) {
    const l = lessons.find((x) => Number(x[0]) === n);
    if (!l) {
      renderStudy();
      return;
    }
    $('study-list').hidden = false;
    $('study-detail').hidden = true;
    $('study-list').innerHTML =
      '<button class="button secondary" data-v2="study">← Todos los capítulos</button><div class="lesson-title"><div><p class="eyebrow">Capítulo ' +
      n +
      '</p><h2>' +
      safe(l[1]) +
      '</h2><p>' +
      safe(l[4]) +
      '</p><span class="tag">' +
      safe(l[2]) +
      '</span></div>' +
      scene(sceneFor({ ref: String(n) })) +
      '</div><div class="actions"><a class="button secondary" href="' +
      chapterPublicUrls[n] +
      '">Consultar y compartir capítulo</a></div><div class="chapter-grid">' +
      units
        .filter((u) => group(u) === n)
        .map(unitCard)
        .join('') +
      '</div>';
  }
  function diagram(u) {
    const g = group(u);
    if (g === 6)
      return '<div class="system-map"><button data-unit="6.1–6.2">Empleador y alta dirección<br>Autoridad, recursos y responsabilidad</button><div class="map-arrow">↓</div><div class="map-row"><button data-unit="6.4">SSST<br>Coordinación técnica</button><button data-unit="6.3">CSSL<br>Cooperación y acuerdos</button><button data-unit="7.1–7.5">Trabajadores<br>Consulta y participación</button></div><p class="hint">Representación de relaciones funcionales; no supone dependencia jerárquica del CSSL.</p></div>';
    if (g === 3 || g === 4)
      return '<p>Explora las referencias y términos en una pantalla independiente.</p><button class="button secondary" data-v2="glossary">Glosario y mapa normativo</button>';
    return (
      '<div class="process-diagram">' +
      u.steps
        .map(
          (x, i) =>
            '<div><span class="process-num">' +
            (i + 1) +
            '</span><b>' +
            safe(x) +
            '</b></div>' +
            (i < u.steps.length - 1 ? '<span class="map-arrow">↓</span>' : ''),
        )
        .join('') +
      '</div>'
    );
  }
  function shuffled() {
    const a = [0, 1, 2];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function attempt(u) {
    const key = 'quiz:' + u.ref;
    const a = state.drafts[key] || {};
    // Persist semantic answer IDs, not visual positions. Legacy answers stay valid.
    if (
      !['order1', 'order2'].every(
        (k) => Array.isArray(a[k]) && a[k].length === 3 && [0, 1, 2].every((i) => a[k].includes(i)),
      )
    ) {
      a.order1 = shuffled();
      a.order2 = shuffled();
      state.drafts[key] = a;
    }
    return a;
  }
  function questions(u) {
    const a = attempt(u),
      idx = units.indexOf(u);
    const origins = [u, units[(idx + 8) % units.length], units[(idx + 19) % units.length]];
    const evidence = origins.map((t) => t.evidence);
    const reasons = origins.map((t, i) =>
      i
        ? 'Esa evidencia corresponde a «' +
          t.title +
          '» (' +
          t.ref +
          '). En «' +
          u.title +
          '» debes comprobar otro aspecto. ' +
          u.requirement
        : 'Esta evidencia permite comprobar el numeral ' + u.ref + '. ' + u.requirement,
    );
    function part(key, order, question, choices, why) {
      const selected = a[key],
        answered = order.includes(selected);
      return (
        '<h3 id="prompt-' +
        key +
        '">' +
        safe(question) +
        '</h3><div role="group" aria-labelledby="prompt-' +
        key +
        '" class="question">' +
        order
          .map(
            (i) =>
              '<button data-q="' +
              key +
              '" data-choice="' +
              i +
              '" aria-pressed="' +
              (selected === i) +
              '" aria-describedby="answer-' +
              key +
              '" class="' +
              (selected === i ? (i === 0 ? 'correct' : 'incorrect') : '') +
              '">' +
              safe(choices[i]) +
              '</button>',
          )
          .join('') +
        '</div><div class="feedback" role="status" id="answer-' +
        key +
        '">' +
        (answered
          ? (selected === 0 ? 'Correcto. ' : 'Revisa tu elección. ') + safe(why[selected])
          : 'Selecciona una respuesta.') +
        '</div>' +
        (selected === 0
          ? '<details class="annex-fold"><summary>Explicación de las tres alternativas</summary>' +
            order
              .map((i) => '<p><strong>' + safe(choices[i]) + '</strong><br>' + safe(why[i]) + '</p>')
              .join('') +
            '</details>'
          : '')
      );
    }
    return (
      part('q1', a.order1, u.question, u.options, u.why) +
      part(
        'q2',
        a.order2,
        '¿Qué evidencia se relaciona más directamente con este numeral?',
        evidence,
        reasons,
      ) +
      '<p class="hint">Visita las siete etapas y responde ambas preguntas correctamente. ' +
      (state.passed[u.ref] ? 'Unidad ya superada.' : '') +
      '</p><button class="text-action" data-v2="retry">Nuevo intento</button>'
    );
  }
  function renderUnit() {
    const u = units.find((x) => x.ref === route.unit);
    if (!u) {
      renderStudy();
      return;
    }
    const st = route.stage || 0;
    const visited = new Set(state.visited[u.ref] || []);
    visited.add(st);
    state.visited[u.ref] = [...visited];
    state.last = { unit: u.ref, stage: st };
    if (st === 6) attempt(u);
    store();
    $('study-list').hidden = true;
    $('study-detail').hidden = false;
    $('study-detail').innerHTML =
      '<button class="button secondary" data-chapter="' +
      group(u) +
      '">← Capítulo ' +
      group(u) +
      '</button><div class="lesson-title"><div><p class="eyebrow">Numeral ' +
      safe(u.ref) +
      '</p><h2>' +
      safe(u.title) +
      '</h2><span class="tag">Proyecto · p. ' +
      safe(u.page) +
      '</span></div>' +
      scene(sceneFor(u)) +
      '</div><div class="progress"><i style="width:' +
      Math.round((visited.size / 7) * 100) +
      '%"></i></div><p class="muted">Etapa ' +
      (st + 1) +
      ' de 7 · ' +
      visited.size +
      ' visitadas</p><div class="step-tabs v2-steps" aria-label="Etapas">' +
      stageNames
        .map(
          (x, i) =>
            '<button data-stage="' +
            i +
            '" class="' +
            (i === st ? 'active' : '') +
            '" aria-current="' +
            (i === st ? 'step' : 'false') +
            '">' +
            (i + 1) +
            '. ' +
            x +
            '</button>',
        )
        .join('') +
      '</div><div class="card content-card" id="v2-lesson-body"></div><div class="actions lesson-actions"><button class="button secondary" data-stage="' +
      (st - 1) +
      '" ' +
      (st === 0 ? 'disabled' : '') +
      '>← Anterior</button>' +
      (st < 6
        ? '<button class="button" data-stage="' + (st + 1) + '">Siguiente →</button>'
        : '<button class="button" data-v2="finish-unit" id="finish-unit">Completar unidad ✓</button>') +
      '<button class="button secondary" data-v2="print">Imprimir etapa</button></div>';
    let h = '<p class="eyebrow">' + stageNames[st] + '</p>';
    if (st === 0) h += '<h3>' + safe(u.concept) + '</h3><p>' + safe(u.definition) + '</p>';
    if (st === 1)
      h +=
        '<h3>¿Qué plantea el proyecto?</h3><p>' +
        safe(u.requirement) +
        '</p><div class="notice-lite">Síntesis didáctica del numeral ' +
        safe(u.ref) +
        ', p. ' +
        safe(u.page) +
        '. Consulta el texto del proyecto para verificar su redacción exacta.</div>' +
        R.contrast(u.ref);
    if (st === 2)
      h +=
        '<h3>Relaciones y secuencia</h3>' +
        diagram(u) +
        '<p class="hint">Diagrama orientativo de implementación, no un requisito de formato.</p>';
    if (st === 3)
      h +=
        '<h3>Método paso a paso</h3><ol class="method-list">' +
        u.steps.map((x) => '<li>' + safe(x) + '</li>').join('') +
        '</ol>';
    if (st === 4)
      h +=
        scene(sceneFor(u)) +
        '<h3>Caso Taller Horizonte</h3><p>' +
        safe(u.example) +
        '</p><label for="unit-note">Reflexión: ¿cómo lo aplicarías a tu organización?</label><textarea id="unit-note" maxlength="5000" placeholder="Anota decisiones, responsables y criterios de verificación.">' +
        safe(state.notes[u.ref] || '') +
        '</textarea><p class="hint">Nota local. No incluyas datos personales ni de salud.</p>';
    if (st === 5)
      h +=
        '<h3>Evidencias de implementación</h3><p>' +
        safe(u.evidence) +
        '</p><div class="callout"><b>Distingue evidencia de eficacia</b><p>Comprueba si la medida fue aplicada y produjo el resultado esperado. Una evidencia documental no demuestra por sí sola un control eficaz.</p></div>';
    if (st === 6) h += questions(u);
    $('v2-lesson-body').innerHTML = h;
    if (st === 6) {
      const a = state.drafts['quiz:' + u.ref] || {};
      $('finish-unit').disabled = visited.size < 7 || a.q1 !== 0 || a.q2 !== 0;
    }
  }
  function renderAnnex() {
    $('annex-list').hidden = Boolean(route.letter);
    $('annex-detail').hidden = !route.letter;
    if (!route.letter) {
      $('annex-list').innerHTML =
        '<p class="eyebrow">Herramientas informativas</p><h2>Anexos A–E</h2><p>Estudia propósito, estructura y aplicación de cada anexo.</p><div class="chapter-grid">' +
        annexes
          .map(
            (a) =>
              '<button class="chapter" data-annex="' +
              a[0] +
              '"><span class="num">' +
              a[0] +
              '</span><span><b>' +
              safe(a[1]) +
              '</b><small>' +
              safe(a[2]) +
              '</small></span></button>',
          )
          .join('') +
        '</div>';
      return;
    }
    const a = annexes.find((x) => x[0] === route.letter),
      target = { A: 'policy', B: 'diagnosis', C: 'iperc', D: 'plan', E: 'manual' }[a[0]];
    $('annex-detail').innerHTML =
      '<button class="button secondary" data-v2="annex">← Todos los anexos</button><div class="lesson-title"><div><p class="eyebrow">Anexo ' +
      a[0] +
      ' · Informativo</p><h2>' +
      safe(a[1]) +
      '</h2><span class="tag">' +
      safe(a[2]) +
      '</span></div>' +
      scene(a[0] === 'C' ? 1 : 0) +
      '</div><div class="actions"><a class="button secondary" href="' +
      annexPublicUrls[a[0]] +
      '">Consultar y compartir anexo</a></div><div class="card"><p>' +
      safe(a[3]) +
      '</p>' +
      annexDetail[a[0]]
        .map(
          ([t, v]) =>
            '<details class="annex-fold"><summary>' +
            safe(t) +
            '</summary><p>' +
            safe(v) +
            '</p></details>',
        )
        .join('') +
      R.annexHelp(a[0]) +
      '<div class="callout"><h3>Aplica lo aprendido</h3><p>' +
      safe(a[5]) +
      '</p><button class="button" data-lab-open="' +
      target +
      '">Abrir laboratorio</button></div></div>';
  }
  function field(id, label, type = 'text', placeholder = '') {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      safe(label) +
      '</label>' +
      (type === 'textarea'
        ? '<textarea id="' + id + '" data-draft placeholder="' + safe(placeholder) + '"></textarea>'
        : '<input id="' +
          id +
          '" data-draft class="input" type="' +
          type +
          '" placeholder="' +
          safe(placeholder) +
          '">') +
      '</div>'
    );
  }
  function labTop(title, ref, desc) {
    return (
      '<p class="eyebrow">' +
      safe(ref) +
      ' · Ejercicio didáctico</p><h2>' +
      safe(title) +
      '</h2><p>' +
      safe(desc) +
      '</p><p class="hint">Usa datos ficticios; no registres nombres, datos de salud ni información confidencial. El guardado es local. Descarga una copia antes de cerrar si aparece un aviso de error.</p>'
    );
  }
  function actionLab(extra = '') {
    return (
      '<div class="actions"><button class="button secondary" data-v2="print">Imprimir ejercicio</button><button class="button secondary" data-example>Ejemplo ficticio</button>' +
      extra +
      '<button class="button" data-download>Descargar CSV</button><button class="button secondary" data-clear>Limpiar ejercicio</button></div><p class="hint" id="save-status" role="status"></p>'
    );
  }
  const levels = [
    ['Trivial', 4, 4, '#dceecb', 'No se necesita acción adicional según C.4.'],
    ['Tolerable', 5, 8, '#c6e3ad', 'Mantener eficacia y considerar mejoras.'],
    [
      'Moderado',
      9,
      16,
      '#fff0b8',
      'Reducir en plazo; precisar probabilidad si el daño es extremadamente grave.',
    ],
    [
      'Importante',
      17,
      24,
      '#ffcc9a',
      'No iniciar hasta reducir; si está en ejecución, remediar con prioridad.',
    ],
    [
      'Intolerable',
      25,
      36,
      '#f4b4af',
      'No iniciar ni continuar hasta reducir; prohibir si no es posible reducir.',
    ],
  ];
  const factorLabels = {
    B: ['Suficientes y satisfactorios', 'Parciales o insuficientes', 'Inexistentes'],
    C: [
      'Entrenado, conoce y previene',
      'Parcialmente entrenado; no aplica controles',
      'No entrenado, no conoce ni aplica controles',
    ],
    D: ['Esporádica · al menos anual', 'Eventual · al menos mensual', 'Permanente · al menos diaria'],
    S: [
      'Sin incapacidad / molestias',
      'Temporal / daño reversible',
      'Permanente / irreversible o fatal',
    ],
  };
  const diag = [
    'Compromiso y participación',
    'Política SST',
    'Planificación',
    'Ejecución',
    'Requisitos legales',
    'Verificación y auditorías',
    'Información y documentos',
    'Revisión de dirección',
    'Mejora continua',
  ];
  const hierarchy = [
    [
      'Eliminar',
      'Retirar la fuente de peligro.',
      'Suprimir una operación que requiere contacto con una parte peligrosa.',
    ],
    [
      'Sustituir',
      'Reemplazar por alternativa menos peligrosa.',
      'Seleccionar producto menos peligroso tras evaluación.',
    ],
    ['Ingeniería', 'Control en fuente o medio.', 'Aislar ruido en origen y verificar su eficacia.'],
    [
      'Administrativo',
      'Organización, procedimientos y exposición.',
      'Definir acceso, formación y métodos seguros.',
    ],
    [
      'EPP',
      'Protección complementaria o última medida.',
      'Seleccionar protección adecuada al riesgo residual.',
    ],
  ];
  function riskField(prefix) {
    return (
      '<div class="factor-grid">' +
      field(prefix + '-n', 'Personas expuestas', 'number', 'Ej. 8') +
      '<div class="factor-key" id="' +
      prefix +
      '-key" aria-live="polite"></div>' +
      field(prefix + '-freq', 'Frecuencia de exposición', 'text', 'Ej. 3 veces por turno') +
      field(prefix + '-duration', 'Duración por exposición', 'text', 'Ej. 40 minutos') +
      Object.entries(factorLabels)
        .map(
          ([k, v]) =>
            '<div class="field"><label for="' +
            prefix +
            '-' +
            k +
            '">' +
            k +
            ' · ' +
            { B: 'Procedimientos', C: 'Capacitación', D: 'Exposición', S: 'Severidad' }[k] +
            '</label><select data-draft id="' +
            prefix +
            '-' +
            k +
            '"><option value="">Seleccionar</option>' +
            v
              .map(
                (x, i) => '<option value="' + (i + 1) + '">' + (i + 1) + ' · ' + safe(x) + '</option>',
              )
              .join('') +
            '</select></div>',
        )
        .join('') +
      '</div>'
    );
  }
  const hourLabels = {
    code: 'Código ficticio',
    year: 'Año',
    quarter: 'Trimestre',
    planned: 'Horas programadas',
    done: 'Horas realizadas',
    learning: 'Resultado de aprendizaje',
    application: 'Verificación en el puesto',
  };
  const quarterKeys = Object.keys(hourLabels);
  function rowIds(d) {
    const ids = Object.keys(d)
      .filter((k) => /^hours-\d+-code$/.test(k))
      .map((k) => Number(k.split('-')[1]));
    return ids.length ? ids : [0];
  }
  function hoursRow(id) {
    const start = 'hours-' + id + '-';
    return (
      '<fieldset class="hours-group" data-hours="' +
      id +
      '"><legend>Trabajador y trimestre</legend><div class="factor-grid">' +
      quarterKeys
        .map((k) => {
          const key = start + k;
          if (k === 'quarter')
            return (
              '<div class="field"><label for="' +
              key +
              '">Trimestre</label><select data-draft id="' +
              key +
              '"><option value="">Selecciona</option>' +
              [1, 2, 3, 4].map((x) => '<option>T' + x + '</option>').join('') +
              '</select></div>'
            );
          const numeric = ['planned', 'done', 'year'].includes(k);
          const limits = k === 'year' ? 'min="1900" max="2200" step="1"' : 'min="0" step="any"';
          const input = field(
            key,
            hourLabels[k],
            numeric ? 'number' : 'text',
            k === 'code' ? 'Ej. OP-01' : '',
          );
          return numeric ? input.replace('type="number"', 'type="number" ' + limits) : input;
        })
        .join('') +
      '</div><p class="notice-lite" id="' +
      start +
      'result" role="status"></p><button class="text-action" data-drop-hours="' +
      id +
      '">Quitar registro</button></fieldset>'
    );
  }
  function training() {
    return (
      '<h3>Control trimestral por trabajador</h3><p>' +
      R.legal.training[0] +
      ' ' +
      R.legal.training[1] +
      '.</p><p class="hint">Usa un código ficticio por persona. Anota el total del trimestre en una sola fila. Las horas programadas y las realizadas se comparan por separado. Alcanzar el mínimo horario no demuestra competencia.</p><div id="training-rows">' +
      rowIds(state.drafts.training || {})
        .map(hoursRow)
        .join('') +
      '</div><button class="button secondary" data-add-hours>Agregar trabajador o trimestre</button>'
    );
  }
  function trainingResults() {
    const list = Array.from($('training-rows').querySelectorAll('[data-hours]'), (el) => {
      const id = el.dataset.hours,
        values = quarterKeys.map((k) => val('hours-' + id + '-' + k));
      const [code, year, quarter] = values;
      const tag =
        code && quarter && year ? JSON.stringify([normalize(code), Number(year), quarter]) : '';
      return { id, tag, values };
    });
    const tags = new Map();
    for (const x of list) tags.set(x.tag, (tags.get(x.tag) || 0) + 1);
    for (const row of list) {
      const [, year, , planned, done, learning, application] = row.values;
      const hours = [planned, done];
      const complete = row.tag && Number.isInteger(+year) && +year >= 1900 && +year <= 2200;
      const valid = hours.every((v) => v !== '' && Number.isFinite(+v) && +v >= 0);
      const shortfall = (h) => Math.max(0, 16 - Number(h));
      const gap = (h) =>
        shortfall(h) ? 'faltan ' + Number(shortfall(h).toFixed(6)) + ' h' : 'mínimo horario alcanzado';
      row.text = !complete
        ? 'Completa el código ficticio, un año válido y el trimestre.'
        : tags.get(row.tag) > 1
          ? 'Registro duplicado. Consolida las horas de esta persona en un solo registro por trimestre.'
          : !valid
            ? 'Indica las dos cantidades de horas con valores iguales o mayores que cero.'
            : 'Programadas · ' +
              gap(planned) +
              '. Realizadas · ' +
              gap(done) +
              '. ' +
              (!learning || !application
                ? 'Falta documentar aprendizaje o aplicación.'
                : 'Revisa la evidencia del aprendizaje y su aplicación.');
      const out = $('hours-' + row.id + '-result');
      if (out.textContent !== row.text) out.textContent = row.text;
    }
    return list;
  }
  function changeHours(drop) {
    const host = $('training-rows');
    if (drop === undefined) {
      const id = Math.max(...rowIds(getDraft())) + 1;
      host.insertAdjacentHTML('beforeend', hoursRow(id));
      $('hours-' + id + '-code').focus();
    } else {
      if (!confirm('¿Quitar este registro trimestral?')) return;
      host.querySelector('[data-hours="' + drop + '"]').remove();
      if (!host.children.length) host.innerHTML = hoursRow(0);
      host.querySelector('input').focus();
    }
    persistDraft();
    refreshLab();
  }
  function renderPractice(id) {
    const host = $('practice');
    if (!id) {
      host.innerHTML =
        '<p class="eyebrow">Laboratorio de aprendizaje</p><h2>Elige una herramienta</h2><p>12 laboratorios y un constructor adicional de manual. Cada práctica abre una pantalla propia.</p><div class="chapter-grid">' +
        validLabs
          .map(
            (x, i) =>
              '<button class="chapter" data-lab-open="' +
              x +
              '"><span class="num">' +
              (i + 1) +
              '</span><span><b>' +
              labTitles[x] +
              '</b><small>' +
              safe(
                specs.find((a) => a[0] === x)?.[2] ||
                  {
                    iperc: 'Anexo C',
                    hierarchy: '9.5.3 / 11.2.3',
                    diagnosis: 'Anexo B',
                    plan: 'Anexo D',
                  }[x] ||
                  '',
              ) +
              '</small></span></button>',
          )
          .join('') +
        '</div>';
      return;
    }
    currentLab = id;
    editPlan = -1;
    const base =
      '<button class="button secondary" data-v2="practice">← Todos los laboratorios</button><div class="card lab-card" style="margin-top:14px">';
    let h = '';
    if (id === 'iperc')
      h =
        labTop(
          'IPERC · Anexo C',
          'C.1–C.7',
          'Compara dos situaciones con el método por índices. Fundamenta cada cambio previsto y contrasta por separado la tabla cualitativa C.5.',
        ) +
        scene(1) +
        field('risk-task', 'Puesto y tarea', 'text') +
        field('risk-hazard', 'Peligro y exposición', 'textarea') +
        field('risk-event', 'Evento y consecuencia', 'textarea') +
        '<p class="notice-lite">' +
        R.measurement +
        '</p><h3>Valoración inicial · C.6–C.7</h3><p>El apartado C.2 trata la probabilidad. Consulta el apartado C.3, tabla C.2, para las consecuencias y el apartado C.4, tabla C.3, para valorar frecuencia y duración.</p>' +
        riskField('initial') +
        '<div id="initial-result" class="result" aria-live="polite"></div><h3>Control y valoración residual prevista</h3>' +
        field('risk-control', 'Medida, responsable y criterio de eficacia', 'textarea') +
        riskField('residual') +
        field('risk-justify', 'Fundamento de cada índice que cambia', 'textarea') +
        '<div id="residual-result" class="result" aria-live="polite"></div><div id="risk-comparison" class="notice-lite"></div><details class="annex-fold"><summary>C.5 · Valoración cualitativa independiente</summary><div class="factor-grid"><label>Probabilidad<select id="qual-p" data-draft><option value="">Selecciona</option><option value="0">Baja</option><option value="1">Media</option><option value="2">Alta</option></select></label><label>Consecuencia<select id="qual-c" data-draft><option value="">Selecciona</option><option value="0">Ligeramente dañino</option><option value="1">Dañino</option><option value="2">Extremadamente dañino</option></select></label></div><div id="qual-result" class="result" role="status"></div><p>' +
        R.methodWarning +
        '</p></details><p class="notice-lite">Cada valoración es un ejercicio. Una reducción prevista no acredita eficacia ni autoriza el trabajo.</p>' +
        actionLab(
          '<a class="button secondary" href="https://iperc.movidasst.com/">Abrir IPERC profesional</a>',
        );
    else if (id === 'diagnosis')
      h =
        labTop(
          'Diagnóstico inicial',
          '9.2 / Anexo B',
          'Evalúa los nueve ámbitos con indicador, juicio, evidencia y observación; añade requisitos, IPERC y vigilancia de salud.',
        ) +
        diag
          .map(
            (x, i) =>
              '<details class="annex-fold"><summary>' +
              String(i + 1) +
              '. ' +
              safe(x) +
              '</summary>' +
              field('diag-ind-' + i, 'Indicador / criterio', 'text') +
              '<label for="diag-jud-' +
              i +
              '">Conformidad</label><select id="diag-jud-' +
              i +
              '" data-draft><option value="">Sin evaluar</option><option>Conforme</option><option>No conforme</option><option>Parcial (práctica)</option><option>No aplica · justificar</option></select>' +
              field('diag-ev-' + i, 'Evidencia', 'textarea') +
              field('diag-obs-' + i, 'Observación y acción', 'textarea') +
              '</details>',
          )
          .join('') +
        field('diag-legal', 'Requisitos aplicables y brechas', 'textarea') +
        field('diag-risk', 'Peligros, riesgos y controles', 'textarea') +
        field(
          'diag-health',
          'Resultados agregados de vigilancia de salud (sin datos personales)',
          'textarea',
        ) +
        '<div id="diag-result" class="result"></div>' +
        actionLab();
    else if (id === 'plan')
      h =
        labTop(
          'Planificador anual',
          '9.3–9.4 / Anexo D',
          'Construye varios objetivos y actividades; marca meses y seguimiento. El Gantt relaciona las actividades con el año.',
        ) +
        [
          'Organización',
          'Número de trabajadores',
          'Año',
          'Objetivo general',
          'Objetivo específico',
          'Meta',
          'Indicador y fórmula',
          'Presupuesto',
          'Recursos',
          'Actividad',
          'Responsable',
          'Área',
          'Fecha de verificación',
          'Observaciones',
        ]
          .map((x, i) =>
            field('plan-' + i, x, i === 12 ? 'date' : i === 1 || i === 2 ? 'number' : 'text'),
          )
          .join('') +
        '<label>Meses de ejecución</label><div class="months">' +
        ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
          .map(
            (m, i) => '<label><input type="checkbox" data-draft id="month-' + i + '">' + m + '</label>',
          )
          .join('') +
        '</div><label for="plan-state">Estado</label><select id="plan-state" data-draft><option>Pendiente</option><option>En proceso</option><option>Realizado</option></select>' +
        '<p class="notice-lite">' +
        R.legal.program[0] +
        '</p>' +
        actionLab('<button class="button" data-add-plan>Agregar actividad al plan</button>') +
        '<div id="plan-list"></div>';
    else if (id === 'hierarchy')
      h =
        labTop(
          'Jerarquía de controles',
          '9.5.3 / 11.2.3',
          'Compara opciones antes de elegir una medida. Explora cada nivel y explica la selección.',
        ) +
        hierarchy
          .map(
            (x, i) =>
              '<details class="annex-fold hierarchy-level" style="border-left:5px solid ' +
              ['#4b913c', '#78b564', '#007B85', '#d6a323', '#bb7058'][i] +
              '"><summary>' +
              String(i + 1) +
              '. ' +
              safe(x[0]) +
              '</summary><p>' +
              safe(x[1]) +
              '</p><p><b>Ejemplo:</b> ' +
              safe(x[2]) +
              '</p></details>',
          )
          .join('') +
        field('hier-scenario', 'Peligro / escenario', 'textarea') +
        field('hier-choice', 'Medida seleccionada y nivel', 'textarea') +
        field(
          'hier-reason',
          'Por qué priorizas ese control y cómo comprobarías su eficacia',
          'textarea',
        ) +
        actionLab();
    else {
      const spec = specs.find((x) => x[0] === id);
      h =
        labTop(spec[1], spec[2], spec[3]) +
        (id === 'manual' || id === 'policy' || id === 'roles'
          ? '<p class="notice-lite">' +
            R.legal[{ manual: 'program', policy: 'policy', roles: 'service' }[id]][0] +
            '</p>'
          : '') +
        scene(
          id === 'indicators' || id === 'audit' || id === 'corrective' ? 3 : id === 'change' ? 2 : 0,
        ) +
        spec[5]
          .map((x, i) =>
            field('f-' + i, x, id === 'indicators' && [1, 2].includes(i) ? 'number' : 'textarea'),
          )
          .join('') +
        (id === 'training' ? training() : '') +
        (id === 'indicators'
          ? '<div id="indicator-result" class="result"></div><button class="text-action" data-v2="workshop">Comparar cumplimiento y eficacia en Taller Horizonte →</button>'
          : id === 'policy' || id === 'roles' || id === 'manual'
            ? '<div id="lab-preview" class="result" aria-live="polite"></div>'
            : '') +
        actionLab();
    }
    if (['diagnosis', 'plan'].includes(id))
      h +=
        '<button class="text-action" data-v2="workshop">Debatir el caso de Taller Horizonte →</button>';
    host.innerHTML = base + h + '</div>';
    restoreDraft();
    refreshLab();
  }
  function getDraft() {
    const box = $('practice');
    const o = {};
    box
      .querySelectorAll('[data-draft]')
      .forEach((e) => (o[e.id] = e.type === 'checkbox' ? e.checked : e.value));
    return o;
  }
  function persistDraft() {
    if (currentLab && route.tab === 'practice') {
      state.drafts[currentLab] = getDraft();
      return store();
    }
  }
  function restoreDraft() {
    const d = state.drafts[currentLab] || {};
    restoring = true;
    for (const [k, v] of Object.entries(d)) {
      const e = $(k);
      if (e && e.hasAttribute('data-draft')) {
        if (e.type === 'checkbox') e.checked = Boolean(v);
        else e.value = String(v ?? '');
      }
    }
    restoring = false;
  }
  function val(k) {
    return $(k)?.value?.trim() || '';
  }
  function resultRisk(prefix) {
    const n = Number(val(prefix + '-n')),
      vs = ['B', 'C', 'D', 'S'].map((k) => Number(val(prefix + '-' + k)));
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > 999999 ||
      vs.some((x) => !Number.isInteger(x) || x < 1 || x > 3)
    )
      return null;
    const a = n <= 3 ? 1 : n <= 12 ? 2 : 3,
      ip = a + vs[0] + vs[1] + vs[2],
      nr = ip * vs[3],
      level = levels.find((x) => nr >= x[1] && nr <= x[2]);
    return { n, a, ip, nr, level, vs };
  }
  function qualitative() {
    const p = val('qual-p'),
      c = val('qual-c');
    if (!p || !c) return null;
    return levels[Number(p) + Number(c)];
  }
  function qualText(x) {
    if (!x) return 'Pendiente de valoración independiente';
    return x[0] + ' · ' + (x[1] === x[2] ? x[1] : x[1] + '–' + x[2]) + ' puntos de referencia';
  }
  function significance(x) {
    return x.level === levels[1]
      ? R.indexWarning
      : 'Significativo según la tabla C.4 · ' + (x.nr === 4 ? 'No' : 'Sí');
  }
  function riskChanges(a, b) {
    return a.n !== b.n || a.vs.some((v, j) => v !== b.vs[j]);
  }
  function refreshRisk() {
    const i = resultRisk('initial'),
      r = resultRisk('residual');
    for (const [p, x] of [
      ['initial', i],
      ['residual', r],
    ]) {
      const n = Number(val(p + '-n'));
      const key =
        Number.isInteger(n) && n > 0 && n <= 999999
          ? n + ' ' + (n === 1 ? 'persona' : 'personas') + ' → A = ' + (n < 4 ? 1 : n <= 12 ? 2 : 3)
          : 'Introduce una cantidad entera de 1 a 999999';
      $(p + '-key').textContent = key + ' · C.6';
      const host = $(p + '-result');
      if (!x) {
        host.textContent = 'Completa personas e índices B, C, D y S.';
        continue;
      }
      host.innerHTML =
        '<strong>' +
        key +
        '</strong><p>IP = ' +
        x.a +
        ' + ' +
        x.vs.slice(0, 3).join(' + ') +
        ' = ' +
        x.ip +
        '</p><b>NR = ' +
        x.ip +
        ' × ' +
        x.vs[3] +
        ' = ' +
        x.nr +
        ' · ' +
        x.level[0] +
        '</b><div class="risk-scale">' +
        levels
          .map(
            (z) =>
              '<div style="background:' +
              z[3] +
              '" class="' +
              (x.level === z ? 'selected' : '') +
              '">' +
              z[0] +
              '<br>' +
              z[1] +
              (z[2] === z[1] ? '' : '–' + z[2]) +
              '</div>',
          )
          .join('') +
        '</div><p>' +
        x.level[4] +
        '</p><p class="' +
        (x.level === levels[1] ? 'risk-caution' : 'hint') +
        '">' +
        significance(x) +
        '</p>' +
        (x.ip === 5 ? '<p class="risk-caution">' + R.methodWarning + '</p>' : '') +
        (!val(p + '-freq') || !val(p + '-duration')
          ? '<p>Falta documentar la frecuencia y la duración de la exposición.</p>'
          : '');
    }
    $('risk-comparison').textContent =
      i && r
        ? 'Inicial ' +
          i.nr +
          ' → prevista ' +
          r.nr +
          '. ' +
          (riskChanges(i, r) && (!val('risk-control') || !val('risk-justify'))
            ? 'Describe el control y justifica los cambios. '
            : '') +
          (r.nr >= 17
            ? 'El riesgo previsto sigue siendo ' +
              r.level[0].toLowerCase() +
              '. No iniciar hasta reducir el riesgo. '
            : '') +
          'Comprueba la eficacia real. Este cálculo no autoriza la tarea.'
        : 'Completa ambas valoraciones para comparar.';
    const q = qualitative();
    $('qual-result').textContent =
      qualText(q) +
      '. ' +
      (q === levels[1] ? R.indexWarning : 'Sin conversión automática al índice IP.');
  }
  function refreshLab() {
    if (currentLab === 'iperc') refreshRisk();
    if (currentLab === 'training') trainingResults();
    if (currentLab === 'diagnosis') {
      const n = diag.filter((_, i) => val('diag-jud-' + i)).length,
        k = diag.filter(
          (_, i) => val('diag-ind-' + i) && val('diag-jud-' + i) && val('diag-ev-' + i),
        ).length;
      $('diag-result').textContent =
        n +
        '/9 ámbitos con juicio · ' +
        k +
        ' con criterio y evidencia. No es porcentaje de cumplimiento legal.';
    }
    if (currentLab === 'indicators') {
      const a = val('f-1'),
        b = val('f-2');
      $('indicator-result').textContent =
        a !== '' && b !== '' && Number(b) > 0 && Number(a) >= 0 && Number(a) <= Number(b)
          ? 'Si se trata de porcentaje de cumplimiento: ' +
            ((100 * Number(a)) / Number(b)).toFixed(1) +
            ' %. Interpreta frente a meta y fuente.'
          : 'Para porcentaje de cumplimiento, introduce numerador válido y denominador positivo (numerador ≤ denominador).';
    }
    if (['policy', 'roles', 'manual'].includes(currentLab)) {
      const spec = specs.find((x) => x[0] === currentLab),
        preview = $('lab-preview');
      if (preview)
        preview.innerHTML =
          '<h3>Vista previa del ejercicio</h3>' +
          spec[5]
            .map(
              (label, i) =>
                '<p><b>' +
                safe(label) +
                '</b><br>' +
                safe(val('f-' + i) || 'Pendiente de completar') +
                '</p>',
            )
            .join('');
    }
    if (currentLab === 'plan') renderPlan();
  }
  function renderPlan() {
    const list = $('plan-list');
    if (!list) return;
    list.innerHTML =
      '<h3 style="margin-top:18px">Actividades registradas · ' +
      state.plans.length +
      '</h3>' +
      (!state.plans.length
        ? '<p class="hint">Aún no agregas actividades.</p>'
        : state.plans
            .map(
              (p, i) =>
                '<div class="card plan-row"><b>' +
                safe(p.fields[9]) +
                '</b><p class="muted">' +
                safe(p.fields[2]) +
                ' · ' +
                safe(p.fields[3]) +
                ' · ' +
                safe(p.fields[10]) +
                ' · ' +
                safe(p.status) +
                '</p><div class="gantt">' +
                ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
                  .map(
                    (m, j) =>
                      '<span class="' + (p.months.includes(j) ? 'on' : '') + '">' + m + '</span>',
                  )
                  .join('') +
                '</div><div class="actions"><button class="button secondary" data-plan-edit="' +
                i +
                '">Editar</button><button class="button secondary" data-plan-remove="' +
                i +
                '">Eliminar</button></div></div>',
            )
            .join(''));
  }
  let editPlan = -1;
  function fillExample() {
    const id = currentLab,
      d = {};
    if (
      Object.values(getDraft()).some((v) => v !== '' && v !== false) &&
      !confirm('¿Sustituir el borrador actual por un ejemplo ficticio?')
    )
      return;
    $('practice')
      .querySelectorAll('[data-draft]')
      .forEach((e) => {
        if (e.type === 'checkbox') e.checked = false;
        else e.value = '';
      });
    editPlan = -1;
    if (id === 'iperc') {
      Object.assign(d, {
        'risk-task': 'Operador · corte de perfiles',
        'qual-p': '2',
        'qual-c': '2',
        'initial-freq': 'Varias veces por turno',
        'initial-duration': '40 min',
        'residual-freq': 'Varias veces por turno',
        'residual-duration': '40 min',
        'risk-hazard': 'Contacto con partes móviles durante manipulación',
        'risk-event': 'Contacto / atrapamiento con lesión grave',
        'risk-control': 'Resguardo y método seguro; mantenimiento verifica funcionamiento',
        'risk-justify':
          'B: procedimiento verificado; C: formación demostrada. No disminuir severidad sin fundamento.',
      });
      for (const [p, v] of [
        ['initial', [8, 2, 2, 3, 3]],
        ['residual', [8, 1, 1, 3, 3]],
      ]) {
        d[p + '-n'] = v[0];
        ['B', 'C', 'D', 'S'].forEach((x, i) => (d[p + '-' + x] = v[i + 1]));
      }
    } else if (id === 'diagnosis') {
      diag.forEach((x, i) => {
        d['diag-ind-' + i] = 'Comprobar evidencia de ' + x;
        d['diag-jud-' + i] = i % 3 === 0 ? 'No conforme' : 'Parcial (práctica)';
        d['diag-ev-' + i] = 'Caso ficticio: revisar registros y entrevistar responsables';
        d['diag-obs-' + i] = 'Definir brecha y responsable';
      });
      d['diag-legal'] = 'Revisar requisitos aplicables';
      d['diag-risk'] = 'Guardas y ruido';
      d['diag-health'] = 'Revisar resultados agregados sin información identificable';
    } else if (id === 'plan') {
      [
        'Taller Horizonte',
        '32',
        '2027',
        'Prevenir daños',
        'Controlar ruido',
        'Verificar 100% controles planificados',
        'Controles verificados / planificados × 100',
        'Según cotización',
        'Mantenimiento y especialista',
        'Evaluar aislamiento acústico',
        'Jefatura mantenimiento',
        'Taller',
        '2027-03-31',
        'Verificar eficacia según medición',
      ].forEach((x, i) => (d['plan-' + i] = x));
      d['month-0'] = true;
      d['month-1'] = true;
      d['month-2'] = true;
      d['plan-state'] = 'Pendiente';
    } else if (id === 'hierarchy') {
      Object.assign(d, {
        'hier-scenario': 'Ruido de esmerilado',
        'hier-choice': 'Ingeniería: control en origen según evaluación',
        'hier-reason': 'Evaluar sustitución y aislamiento; verificar exposición con método competente.',
      });
    } else specs.find((x) => x[0] === id)[6].forEach((x, i) => (d['f-' + i] = x));
    if (id === 'training') {
      [
        ['OP-01', 2027, 'T1', 16, 12, 'Resolvió el caso', 'Observación pendiente'],
        ['OP-02', 2027, 'T1', 18, 16, 'Demostración satisfactoria', 'Método verificado en el turno'],
      ].forEach((row, i) => quarterKeys.forEach((k, j) => (d['hours-' + i + '-' + k] = row[j])));
      $('training-rows').innerHTML = rowIds(d).map(hoursRow).join('');
    }
    state.drafts[id] = d;
    restoreDraft();
    persistDraft();
    refreshLab();
  }
  function csv(name, rows) {
    const s =
      '\uFEFF' +
      rows
        .map((r) =>
          r
            .map(
              (v) =>
                '"' +
                String(v ?? '')
                  .replace(/^(?:[\t\r\n]|\s*[=+@\-])/, (m) => "'" + m)
                  .replace(/"/g, '""') +
                '"',
            )
            .join(';'),
        )
        .join('\r\n');
    downloadFile(name, s, 'text/csv;charset=utf-8');
  }
  function downloadFile(name, s, type) {
    const url = URL.createObjectURL(new Blob([s], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function downloadLab() {
    persistDraft();
    const d = getDraft();
    if (currentLab === 'plan') {
      if (!state.plans.length) {
        alert('Agrega al menos una actividad al plan.');
        return;
      }
      csv('NVC4001_plan_anual.csv', [
        [
          'Organización',
          'N trabajadores',
          'Año',
          'Objetivo general',
          'Objetivo específico',
          'Meta',
          'Indicador',
          'Presupuesto',
          'Recursos',
          'Actividad',
          'Responsable',
          'Área',
          'Verificación',
          'Observaciones',
          'Meses',
          'Estado',
          'Fuente de estudio',
        ],
        ...state.plans.map((p) => [
          ...p.fields,
          p.months.map((m) => m + 1).join(', '),
          p.status,
          R.status.label,
        ]),
      ]);
      return;
    }
    if (currentLab === 'iperc') {
      const i = resultRisk('initial'),
        r = resultRisk('residual');
      if (!i || !r || !val('risk-task') || !val('risk-hazard') || !val('risk-event')) {
        alert('Completa escenario y valoraciones antes de descargar.');
        return;
      }
      if (riskChanges(i, r) && (!val('risk-control') || !val('risk-justify'))) {
        alert('Describe control y fundamento de cada cambio.');
        return;
      }
      const q = qualitative();
      const label = (id) => (val(id) ? $(id).selectedOptions[0].textContent : 'Sin seleccionar');
      const scenario = (p, x) => [
        x.n,
        x.a,
        ...['B', 'C', 'D', 'S'].map((k) => label(p + '-' + k)),
        val(p + '-freq') || 'Por documentar',
        val(p + '-duration') || 'Por documentar',
        x.ip,
        x.nr,
        x.level[0],
        significance(x),
        x.level[4],
        x.ip === 5 ? R.methodWarning : '',
      ];
      const left = scenario('initial', i),
        right = scenario('residual', r);
      const names = [
        'Personas expuestas',
        'A · Índice de personas expuestas',
        'B · Procedimientos',
        'C · Capacitación',
        'D · Exposición',
        'S · Severidad',
        'Frecuencia',
        'Duración por exposición',
        'IP = A + B + C + D',
        'NR = IP × S',
        'Nivel según C.4',
        'Significatividad',
        'Criterio de acción C.4',
        'Equivalencia con C.5',
      ];
      csv('NVC4001_iperc_practica.csv', [
        [R.status.label, 'Práctica IPERC', 'Anexo C informativo'],
        ['Puesto y tarea', val('risk-task'), ''],
        ['Peligro y exposición', val('risk-hazard'), ''],
        ['Evento y consecuencia', val('risk-event'), ''],
        ['Medida, responsable y eficacia', val('risk-control'), ''],
        ['Fundamento del cambio', val('risk-justify'), ''],
        ['Método por índices', 'Situación inicial', 'Situación prevista'],
        ...names.map((n, j) => [n, left[j], right[j]]),
        ['Comparación', $('risk-comparison').textContent, ''],
        ['Tabla C.5', 'Valoración cualitativa independiente', 'Sin conversión automática a IP'],
        ['Probabilidad cualitativa', label('qual-p'), ''],
        ['Consecuencia cualitativa', label('qual-c'), ''],
        ['Resultado C.5', qualText(q), q === levels[1] ? R.indexWarning : ''],
        ['Mediciones', R.measurement, ''],
      ]);
      return;
    }
    if (currentLab === 'training') {
      csv('NVC4001_training_practica.csv', [
        [R.status.label, 'Capacitación · NT-04-2023, art. 18, punto 1.1 · 16 h por persona y trimestre'],
        ...specs.find((v) => v[0] === 'training')[5].map((name, i) => [name, val('f-' + i)]),
        [...Object.values(hourLabels), 'Comparación con el mínimo trimestral'],
        ...trainingResults().map((row) => [...row.values, row.text]),
      ]);
      return;
    }
    const labels = {};
    $('practice')
      .querySelectorAll('label[for]')
      .forEach((l) => (labels[l.htmlFor] = l.textContent.trim()));
    csv('NVC4001_' + currentLab + '_practica.csv', [
      [R.status.label, 'Ejercicio didáctico'],
      ['Campo', 'Registro'],
      ...Object.entries(d).map(([k, v]) => [
        k.startsWith('diag-') && /\d+$/.test(k)
          ? diag[Number(k.split('-').pop())] + ' · ' + labels[k]
          : labels[k] || k,
        v,
      ]),
    ]);
  }
  function renderCritical() {
    $('progress').innerHTML =
      '<button class="button secondary" data-v2="progress">← Mi avance</button><section class="card critical"><p class="eyebrow">Lectura crítica · 6 notas técnicas</p><h2>Observaciones al proyecto</h2><p>Contrasta el texto con las tablas, los ejemplos y la legislación venezolana. Estas notas son aportes didácticos independientes.</p>' +
      observations
        .map(
          ([ref, title, text, href, label]) =>
            '<details class="annex-fold"><summary>' +
            safe(ref) +
            ' · ' +
            safe(title) +
            '</summary><p>' +
            safe(text) +
            '</p><a href="' +
            safe(href) +
            '">' +
            safe(label) +
            ' →</a></details>',
        )
        .join('') +
      '<h3>¿Qué exige cada fuente?</h3><p>En la etapa Requisito de cada unidad encontrarás la propuesta, la referencia venezolana y una actividad.</p><div class="actions"><button class="button" data-v2="workshop">Debatir el caso del taller</button><a class="button secondary" href="/observaciones/">Versión para compartir</a></div></section>' +
      R.archive;
  }
  function renderProgress() {
    const n = progressCount(),
      st = units.reduce((sum, u) => sum + unitVisited(u), 0);
    $('progress').innerHTML =
      '<p class="eyebrow">Tu recorrido</p><h2>Mi avance</h2><div class="stats"><div class="stat"><b>' +
      n +
      '/35</b><span>Unidades superadas</span></div><div class="stat"><b>' +
      st +
      '/245</b><span>Etapas visitadas</span></div><div class="stat"><b>' +
      Object.keys(state.notes).filter((k) => state.notes[k]).length +
      '</b><span>Notas personales</span></div></div><div class="card"><h3>Continúa donde quedaste</h3><div class="progress"><i style="width:' +
      Math.round((n / 35) * 100) +
      '%"></i></div><p>Progreso local, no constancia de competencia profesional. Los capítulos marcados en la versión anterior no se equiparan automáticamente a unidades superadas.</p><div class="actions"><button class="button" data-v2="resume">Continuar</button><button class="button secondary" data-v2="export-notes">Descargar notas</button><button class="button secondary" data-v2="reset">Reiniciar avance</button></div><label for="read-size">Tamaño de lectura</label><select id="read-size"><option value="1">Normal</option><option value="1.12">Grande</option><option value="1.25">Muy grande</option></select></div><div class="sectionhead"><h3>Capítulos</h3></div><div class="chapter-grid">' +
      lessons.map(chapterCard).join('') +
      '</div><div class="card" style="margin-top:16px"><h3>Lectura crítica del proyecto</h3><p>Revisa observaciones y discrepancias técnicas.</p><button class="button secondary" data-v2="critical">Abrir observaciones</button></div><div class="card" style="margin-top:16px"><h3>Herramientas de La Movida</h3><div class="actions"><a class="button secondary" href="https://iperc.movidasst.com/">IPERC</a><a class="button secondary" href="https://mac.movidasst.com/">MAC</a><a class="button secondary" href="https://controlbanding.movidasst.com/">Control Banding</a><a class="button secondary" href="https://psst.movidasst.com/">Constructor PSST</a><a class="button secondary" href="https://directorio.movidasst.com/">Directorio</a></div></div>';
    $('read-size').value = String(state.readSize);
  }
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      let handled = true;
      if (d.nav) routeTo({ tab: d.nav });
      else if (d.chapter) routeTo({ tab: 'study', chapter: Number(d.chapter) });
      else if (d.unit) routeTo({ tab: 'study', unit: d.unit, stage: d.found ? 1 : 0 });
      else if (d.annex) routeTo({ tab: 'annex', letter: d.annex });
      else if (d.labOpen) routeTo({ tab: 'practice', lab: d.labOpen });
      else if (d.stage !== undefined && route.unit) {
        const stage = Number(d.stage);
        if (stage >= 0 && stage <= 6) {
          routeTo({ ...route, stage });
          const row = document.querySelector('#study-detail .step-tabs');
          row.scrollIntoView({ block: 'start' });
          row.querySelector('[aria-current="step"]').focus({ preventScroll: true });
        }
      } else if (d.q && route.unit) {
        const key = 'quiz:' + route.unit;
        state.drafts[key] = { ...(state.drafts[key] || {}), [d.q]: Number(d.choice) };
        renderUnit();
        const btn = document.querySelector('[data-q="' + d.q + '"][data-choice="' + d.choice + '"]');
        btn?.focus({ preventScroll: true });
      } else if (d.addHours !== undefined) changeHours();
      else if (d.dropHours !== undefined) changeHours(d.dropHours);
      else if (d.example !== undefined) fillExample();
      else if (d.download !== undefined) downloadLab();
      else if (d.clear !== undefined) {
        if (
          confirm(
            '¿Limpiar los campos del ejercicio actual? Las actividades del plan ya agregadas se conservan.',
          )
        ) {
          state.drafts[currentLab] = {};
          store();
          renderPractice(currentLab);
        }
      } else if (d.addPlan !== undefined) {
        const fields = Array.from({ length: 14 }, (_, i) => val('plan-' + i)),
          months = Array.from({ length: 12 }, (_, i) => i).filter((i) => $('month-' + i).checked);
        if (
          fields.slice(0, 13).some((v) => !v) ||
          !months.length ||
          !Number.isInteger(Number(fields[1])) ||
          Number(fields[1]) < 1 ||
          !Number.isInteger(Number(fields[2])) ||
          Number(fields[2]) < 1900 ||
          Number(fields[2]) > 2200
        ) {
          alert('Completa datos, año, trabajadores y meses de ejecución.');
        } else {
          const item = { fields, months, status: val('plan-state') };
          if (editPlan >= 0 && editPlan < state.plans.length) state.plans[editPlan] = item;
          else state.plans.push(item);
          editPlan = -1;
          store();
          renderPlan();
        }
      } else if (d.planRemove !== undefined) {
        if (confirm('¿Eliminar esta actividad?')) {
          state.plans.splice(Number(d.planRemove), 1);
          editPlan = -1;
          store();
          renderPlan();
        }
      } else if (d.planEdit !== undefined) {
        editPlan = Number(d.planEdit);
        const p = state.plans[editPlan];
        if (p) {
          p.fields.forEach((v, i) => ($('plan-' + i).value = v));
          for (let i = 0; i < 12; i++) $('month-' + i).checked = p.months.includes(i);
          $('plan-state').value = p.status;
          persistDraft();
          $('plan-0').focus();
        }
      } else if (d.v2) {
        switch (d.v2) {
          case 'workshop':
            routeTo({ tab: 'study', workshop: true });
            break;
          case 'copy-case':
            copyCase();
            break;
          case 'retry':
            delete state.drafts['quiz:' + route.unit];
            renderUnit();
            break;
          case 'backup':
            backup();
            break;
          case 'partial':
            partialBackup();
            break;
          case 'resave':
            if (currentLab) persistDraft();
            else store();
            break;
          case 'glossary':
            routeTo({ tab: 'study', glossary: true });
            break;
          case 'print':
            window.print();
            break;
          case 'resume': {
            const u =
              state.last && keys.has(state.last.unit) && !state.passed[state.last.unit]
                ? state.last
                : { unit: nextUnit().ref, stage: 0 };
            routeTo({ tab: 'study', ...u });
            break;
          }
          case 'finish-unit': {
            const q = state.drafts['quiz:' + route.unit] || {};
            if (unitVisited({ ref: route.unit }) === 7 && q.q1 === 0 && q.q2 === 0) {
              state.passed[route.unit] = true;
              store();
              const ix = units.findIndex((x) => x.ref === route.unit);
              if (ix < units.length - 1) routeTo({ tab: 'study', unit: units[ix + 1].ref, stage: 0 });
              else routeTo({ tab: 'progress' });
            }
            break;
          }
          case 'critical':
            routeTo({ tab: 'progress', critical: true });
            break;
          case 'export-notes':
            csv('NVC4001_notas.csv', [
              [R.status.label, 'Notas personales'],
              ['Numeral', 'Nota'],
              ...Object.entries(state.notes),
            ]);
            break;
          case 'reset':
            if (
              confirm('¿Reiniciar lectura, resultados y notas? Los ejercicios y el plan se conservan.')
            ) {
              state.visited = {};
              state.passed = {};
              state.notes = {};
              state.last = null;
              for (const k of Object.keys(state.drafts))
                if (k.startsWith('quiz:')) delete state.drafts[k];
              store();
              draw();
            }
            break;
          default:
            if (sections.includes(d.v2)) routeTo({ tab: d.v2 });
            break;
        }
      } else handled = false;
      if (handled) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  document.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'glossary-search') filterGlossary();
      else if (e.target.id === 'v2-search') search();
      else if (e.target.id === 'unit-note' && route.unit) {
        state.notes[route.unit] = cap(e.target.value, 5000);
        store();
      } else if (currentLab && e.target.hasAttribute('data-draft') && !restoring) {
        persistDraft();
        refreshLab();
      }
    },
    true,
  );
  document.addEventListener(
    'change',
    (e) => {
      if (e.target.id === 'v2-phase') search();
      else if (e.target.id === 'read-size') {
        state.readSize = Number(e.target.value);
        store();
        document.documentElement.style.setProperty('--read-scale', state.readSize);
      } else if (currentLab && e.target.hasAttribute('data-draft')) {
        persistDraft();
        refreshLab();
      }
    },
    true,
  );
  window.addEventListener('popstate', () => {
    persistDraft();
    route = parseRoute();
    draw(true);
  });
  window.addEventListener('hashchange', () => {
    const r = parseRoute();
    if (JSON.stringify(r) !== JSON.stringify(route)) {
      persistDraft();
      route = r;
      draw(true);
    }
  });
  document.querySelector('.study-skip').addEventListener('click', (e) => {
    e.preventDefault();
    $('main-content').focus();
  });
  route = parseRoute();
  if (location.hash === '#home')
    window.addEventListener('load', () => window.scrollTo(0, 0), { once: true });
  draw();
})();

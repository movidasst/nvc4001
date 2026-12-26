// node _tools/sync.mjs [--check] · Sin dependencias. Genera HTML legible sin JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
globalThis.window = globalThis;
const scripts = ['content.js', 'detail.js', 'labs.js', 'study-resources.js'];
for (const f of scripts) await import('../' + f);
const R = window.NVC_RESOURCES,
  { units, observations } = window.NVC_DETAIL;
const { lessons, annexes } = window.NVC_DATA,
  { specs, annexDetail } = window.NVC_LABS;
const read = (f) => readFileSync(f, 'utf8');
const version = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10);
const pages = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]));
const check = process.argv.includes('--check');
const esc = (t) =>
  String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const urls = new Set();
const perPage = {
  '/': [
    'Guía de estudio y análisis del ' + R.status.title + ' | La Movida de SST+',
    'Estudia el ' +
      R.status.title.toLowerCase().replace('covenin', 'COVENIN') +
      ', ' +
      R.status.edition +
      '. Explora 35 unidades, 13 capítulos, los anexos A–E y el laboratorio IPERC.',
  ],
  '/estudiar/': [
    '13 capítulos del ' + R.status.title,
    'Estudia el SGSST en 35 unidades con preguntas de análisis, evidencias y referencias a la legislación venezolana.',
  ],
  '/practicas/': [
    '13 prácticas del ' + R.status.title,
    'Practica IPERC, planificación, capacitación por trimestre, auditoría y gestión del cambio con ejercicios y descargas.',
  ],
  '/anexos/': [
    'Anexos A–E del ' + R.status.title,
    'Explora los cinco anexos informativos del proyecto. Analiza la política, el diagnóstico, la matriz IPERC, el plan anual y el manual del SGSST.',
  ],
  '/observaciones/': [
    'Lectura crítica del ' + R.status.title,
    'Seis notas técnicas para contrastar las tablas del anexo C, las firmas de la política, la elección de métodos y el acceso a registros.',
  ],
};
const preview = 'https://nvc4001.movidasst.com/assets/nvc4001-estudio.jpg';
assert.equal(pages.length, 23);
assert.equal(units.length, 35);
assert.equal(new Set(units.map((u) => u.analysis)).size, 35);
for (const u of units) assert.ok(u.analysis?.endsWith('?') && u.guide?.trim(), u.ref);
assert.equal(observations.length, 6);
let changed = 0,
  published = 0;
for (const page of pages) {
  const path = page.pathname,
    file = path.slice(1) + 'index.html',
    home = path === '/';
  const old = read(file);
  let text = old;
  const chapter = path.match(/^\/capitulos\/(\d+)-/)?.[1];
  const letter = path.match(/^\/anexos\/([a-e])-/)?.[1]?.toUpperCase();
  let heading, desc;
  if (chapter) {
    const l = lessons.find((x) => x[0] === chapter);
    heading = chapter + '. ' + l[1] + ' | ' + R.status.title;
    desc =
      'Capítulo ' +
      chapter +
      '. ' +
      l[4] +
      ' Analiza los numerales, las referencias venezolanas y las evidencias de implementación.';
  } else if (letter) {
    const a = annexes.find((x) => x[0] === letter);
    heading = 'Anexo ' + letter + '. ' + a[1] + ' | ' + R.status.title;
    desc = 'Guía del anexo informativo ' + letter + '. ' + a[3];
  } else [heading, desc] = perPage[path];
  urls.add(page.href);
  text = text
    .replace(/<title>.*?<\/title>/, '<title>' + esc(heading) + '</title>')
    .replace(
      /(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*"/g,
      '$1' + esc(heading) + '"',
    )
    .replace(
      /(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"/g,
      '$1' + esc(desc) + '"',
    )
    .replace(
      /(<meta (?:name|property)="(?:og:image|og:image:secure_url|twitter:image)" content=")[^"]*"/g,
      '$1' + preview + '"',
    )
    .replace(
      /(<meta (?:name|property)="(?:og:image:alt|twitter:image:alt)" content=")[^"]*"/g,
      '$1Guía de estudio del ' + R.status.label + ' · La Movida de SST+"',
    )
    .replace(
      /<meta property="og:image:type" [^>]*>/,
      '<meta property="og:image:type" content="image/jpeg">',
    )
    .replace(/<meta property="og:image:width" [^>]*>/, '<meta property="og:image:width" content="1200">')
    .replace(
      /<meta property="og:image:height" [^>]*>/,
      '<meta property="og:image:height" content="630">',
    )
    .replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (all, str) => {
      const data = JSON.parse(str);
      const obj = data['@graph'].find(
        (x) =>
          x.url === page.href &&
          ['Article', 'WebPage', 'CollectionPage', 'LearningResource'].includes(x['@type']),
      );
      assert.ok(obj, file);
      Object.assign(obj, { name: heading, description: desc, image: [preview] });
      if (obj.headline) obj.headline = heading;
      return (
        '<script type="application/ld+json">' +
        JSON.stringify(data).replaceAll('<', '\\u003c') +
        '</script>'
      );
    })
    .replace(/(<span class="(?:badge|status)">).*?<\/span>/, '$1' + R.status.badge + '</span>')
    .replace(/(<div class="notice"[^>]*>)[\s\S]*?<\/div>/, '$1' + R.notice + '</div>')
    .replace(
      /<br>Fuente[^<]*?(?:<br>[^<]*)?<\/footer>/,
      '<br>Fuente de estudio · ' + R.status.label + ', pp. 1–33.<br>' + R.disclaimer + '</footer>',
    )
    .replace(/<link rel="stylesheet" href="\/assets\/study.css[^"]*">/g, '')
    .replace(
      '</head>',
      '<link rel="stylesheet" href="/assets/study.css?v=' + version('assets/study.css') + '"></head>',
    );
  if (home) {
    text = text
      .replace(
        /<section id="home"[\s\S]*?(?=<section id="study")/,
        '<section id="home" class="view"><div class="hero"><div><p class="eyebrow">Guía de estudio y análisis · Venezuela</p><h1>' +
          R.status.title +
          '</h1><p>' +
          desc +
          '</p><div class="actions"><a class="button" href="/estudiar/">Estudiar capítulos</a><a class="button secondary" href="/observaciones/">Lectura crítica</a><a class="button secondary" href="/practicas/">Prácticas</a></div></div></div></section>\n',
      )
      .replace(
        /<script src="content\.js[^>]+><\/script>[\s\S]*?<\/body>/,
        [...scripts, 'guide-v2.js']
          .map((f) => '<script src="' + f + '?v=' + version(f) + '"></script>')
          .join('\n') + '</body>',
      );
  } else {
    text = text.replace(
      /<article><div class="hero"><p class="eyebrow">.*?<\/p>(<h1>.*?<\/h1>)<p>.*?<\/p>/,
      '<article><div class="hero"><p class="eyebrow">' +
        R.status.label +
        '</p>$1<p>' +
        esc(desc) +
        '</p>',
    );
    if (chapter) {
      let ix = 0;
      const list = units.filter((u) => String(parseInt(u.ref, 10)) === chapter);
      text = text
        .replace(/<section class="card unit" id="([^"]+)">[\s\S]*?<\/section>/g, (block, id) => {
          const u = list[ix++];
          published++;
          assert.equal(id, 'numeral-' + u.ref.replace(/[.–]/g, '-'));
          return (
            '<section class="card unit" id="' +
            id +
            '"><p class="eyebrow">Numeral ' +
            u.ref +
            ' · p. ' +
            u.page +
            '</p><h2>' +
            esc(u.title) +
            '</h2><p>' +
            esc(u.definition) +
            '</p><h3>¿Qué plantea el proyecto?</h3><p>' +
            esc(u.requirement) +
            '</p>' +
            R.contrast(u.ref) +
            '<h3>Cómo implementarlo</h3><ol>' +
            u.steps.map((t) => '<li>' + esc(t) + '</li>').join('') +
            '</ol><div class="callout"><h3>Pregunta de análisis</h3><p>' +
            esc(u.analysis) +
            '</p><p>' +
            esc(u.guide) +
            '</p></div><h3>Evidencias de implementación</h3><p>' +
            esc(u.evidence) +
            '</p><div class="actions"><a class="button secondary" href="/#study/' +
            encodeURIComponent(u.ref) +
            '/0">Estudiar numeral ' +
            u.ref +
            ' de forma interactiva</a></div></section>'
          );
        })
        .replace(
          'Síntesis pedagógica del proyecto en consulta pública.',
          'Síntesis pedagógica del proyecto.',
        );
      assert.equal(ix, list.length);
    }
    if (path === '/anexos/') {
      text = text.replace(
        /(<li><a href="\/anexos\/[^"]+">Anexo ([A-E])\. [^<]*<\/a>)<p>.*?<\/p>/g,
        (_, start, key) => start + '<p>' + esc(annexes.find((a) => a[0] === key)[3]) + '</p>',
      );
      for (const a of annexes) assert.ok(text.includes(esc(a[3])), file);
    }
    if (letter) {
      const a = annexes.find((x) => x[0] === letter);
      text = text.replace(
        /<section class="card"><h2>Finalidad y alcance<\/h2>[\s\S]*?(?=<section class="card"><h2>(?:Ejercicio práctico|Pregunta de análisis))/,
        '<section class="card"><h2>Finalidad y alcance</h2><p>' +
          esc(a[3]) +
          '</p><p>' +
          esc(a[4]) +
          '</p><p class="muted">Referencia · ' +
          a[2] +
          '.</p></section><section class="card"><h2>Cómo interpretar el anexo ' +
          letter +
          '</h2>' +
          annexDetail[letter].map(([t, v]) => '<h3>' + esc(t) + '</h3><p>' + esc(v) + '</p>').join('') +
          R.annexHelp(letter) +
          '</section>',
      );
      text = text.replace(
        /<h2>(?:Ejercicio práctico|Pregunta de análisis)<\/h2><p>.*?<\/p>/,
        '<h2>Pregunta de análisis</h2><p>' + esc(a[5]) + '</p>',
      );
      assert.ok(text.includes(esc(a[5])) && text.includes('class="contrast"'), file);
    }
    if (path === '/observaciones/') {
      text = text.replace(
        /<\/div><\/div><section class="card(?: public-consultation)?"[\s\S]*?<\/article>/,
        '</div></div><section class="card"><h2>Seis notas para el análisis técnico</h2>' +
          observations
            .map(
              ([r, t, x, url, lab]) =>
                '<h3>' +
                esc(r) +
                ' · ' +
                esc(t) +
                '</h3><p>' +
                esc(x) +
                '</p><p><a href="' +
                url +
                '">' +
                esc(lab) +
                ' →</a></p>',
            )
            .join('') +
          '<p class="muted">Estas observaciones son aportes didácticos de La Movida de SST+.</p></section><section class="card"><h2>Referencias de estudio</h2><p><a href="/anexos/c-iperc/">Anexo C · IPERC</a> · <a href="/capitulos/9-planificacion/">Capítulo 9 · Planificación</a> · <a href="/#study">Estudiar por numeral</a></p></section>' +
          R.archive +
          '</article>',
      );
    }
    if (path === '/practicas/') {
      text = text.replace(
        /(<div class="unit"><h3>([^<]+)<\/h3><p class="muted">[^<]*<\/p>)<p>.*?<\/p>/g,
        (all, start, title) => {
          const spec = specs.find((v) => v[1] === title);
          return spec ? start + '<p>' + esc(spec[3]) + '</p>' : all;
        },
      );
    }
  }
  assert.ok(text.includes(R.notice) && text.includes(R.disclaimer), file);
  assert.ok(
    !/en consulta pública|mailto:consultas|participa en la consulta|acciones disciplinarias justificadas|A es cantidad de personas/i.test(
      text,
    ),
    file,
  );
  if (text !== old) {
    changed++;
    if (check) console.error('Desactualizada', file);
    else writeFileSync(file, text);
  }
}
assert.equal(published, 35);
assert.equal(urls.size, 23);
if (check) assert.equal(changed, 0);
console.log('23 páginas · 35 unidades · ' + changed + ' actualizadas');

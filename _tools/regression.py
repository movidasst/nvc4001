"""Pruebas locales con datos ficticios. Ver README.md."""
import csv
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def download(t, selector):
    with t.expect_download() as event:
        t.locator(selector).click()
    item = event.value
    assert not item.failure()
    if item.suggested_filename.endswith('.json'):
        return json.loads(item.path().read_text())
    with item.path().open(encoding='utf-8-sig', newline='') as f:
        rows = list(csv.reader(f, delimiter=';'))
    assert 'consulta pública' not in str(rows).lower()
    assert 'Proyecto COVENIN 4001:2026' in str(rows)
    return rows


def public(t, url):
    pages = [urlsplit(v.text).path for v in ET.parse(ROOT / 'sitemap.xml').iterfind('.//{*}loc')]
    assert len(set(pages)) == 23
    for path in pages:
        response = t.goto(url + path)
        assert response.status == 200
        assert t.locator('link[rel=canonical]').get_attribute('href') == 'https://nvc4001.movidasst.com' + path
        assert t.locator('.notice time').get_attribute('datetime') == '2026-12-24'
        assert t.locator('.notice a').get_attribute('href').startswith('https://www.sencamer.gob.ve/')
        assert not t.locator('a[href^="mailto:"]').count()
        source = t.content().lower()
        assert 'en consulta pública' not in source
        assert not any(x in source for x in ('horizonte', '#study/taller', 'caso ficticio', 'data-example'))
        if path.startswith('/capitulos/'):
            assert t.locator('.unit .callout h3').all_text_contents() == ['Pregunta de análisis'] * t.locator('.card.unit').count()
        if path=='/':
            assert 'Guía de estudio y análisis' in t.text_content('#home')
        assert t.evaluate('document.documentElement.scrollWidth <= innerWidth')
        t.evaluate('''() => {
          const assert=(ok,d)=>{if(!ok)throw Error(d)};
          const meta=name=>document.querySelector('meta[property="'+name+'"],meta[name="'+name+'"]').content;
          const schema=JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
          const doc=schema['@graph'].find(x=>x['@id'].endsWith('#page'));
          for(const k of ['og:','twitter:']){
            assert(meta(k+'title')===document.title&&doc.name===document.title,k+'title');
            assert(meta(k+'description')===meta('description')&&doc.description===meta('description'),k+'desc');
            assert(meta(k+'image')===doc.image[0]&&doc.image[0].endsWith('nvc4001-estudio.jpg'),k+'img');
          }
        }''')
        for href in t.locator('a[href^="/"]').evaluate_all('a=>a.map(x=>x.getAttribute("href"))'):
            assert urlsplit(href).path in pages, (path, href)
    assert (ROOT/'assets/nvc4001-estudio.jpg').stat().st_size > 10000
    print('23 páginas, enlaces locales, metadatos y datos estructurados')


def storage(t, url):
    t.goto(url + '/#practice/training')
    t.fill('#f-0', 'Anterior')
    t.evaluate('''() => {
      window.actualSet = Storage.prototype.setItem;
      Storage.prototype.setItem = ()=>{throw new DOMException('Cuota','QuotaExceededError')};
    }''')
    t.fill('#f-0', 'Texto que debe conservarse')
    t.fill('#hours-0-code', 'PR-01')
    assert t.is_visible('#save-error') and 'No se pudo' in t.inner_text('#save-status')
    assert 'guardado.' not in t.inner_text('#save-status')
    assert t.input_value('#f-0') == 'Texto que debe conservarse'
    partial = download(t,'#partial-backup')
    assert 'Texto que debe conservarse' in str(partial)
    copy = download(t, '[data-v2="backup"]')
    assert copy['datos']['drafts']['training']['f-0'] == 'Texto que debe conservarse'
    assert t.evaluate('JSON.parse(localStorage.nvc4001_v2).drafts.training["f-0"]') == 'Anterior'
    t.click('[data-nav="home"]')
    assert t.is_visible('#save-error')
    t.goto(url+'/#practice/training')
    assert t.input_value('#f-0') == 'Texto que debe conservarse'
    t.evaluate('()=>{Storage.prototype.setItem=()=>{}}')
    t.click('[data-v2="resave"]')
    assert t.is_visible('#save-error')
    t.evaluate('()=>{Storage.prototype.setItem=window.actualSet}')
    t.click('[data-v2="resave"]')
    assert t.is_hidden('#save-error') and 'guardado.' in t.inner_text('#save-status')
    t.reload()
    assert t.input_value('#f-0') == 'Texto que debe conservarse'
    assert t.input_value('#hours-0-code') == 'PR-01'
    t.evaluate('''()=>{
        const old=JSON.parse(localStorage.nvc4001_v2);
        old.visited={'8.3–8.4':[0,1,4]};
        old.last={unit:'8.3–8.4',stage:4};
        old.passed={'2':true};
        old.notes={'8.3–8.4':'Mi apunte'};
        old.drafts['quiz:8.3–8.4']={q1:0,q2:1};
        old.drafts.iperc={'initial-n':'8','risk-task':'Borrador anterior'};
        localStorage.setItem('nvc4001_v2',JSON.stringify(old));
    }''')
    t.goto(url+'/')
    t.reload()
    t.click('#home [data-v2="resume"]')
    assert t.input_value('#unit-note') == 'Mi apunte'
    assert t.inner_text('.v2-steps [aria-current=step]') == '5. Análisis'
    t.click('#study-detail [data-stage="6"]')
    assert t.locator('.question .correct').count()==1 and t.locator('.question .incorrect').count()==1
    t.goto(url+'/#practice/iperc')
    assert t.input_value('#risk-task')=='Borrador anterior' and t.input_value('#initial-n')=='8'
    assert t.evaluate('JSON.parse(localStorage.nvc4001_v2).passed["2"]')
    print('Compatibilidad con notas, avance, respuestas y borradores anteriores')
    print('Fallo por cuota, escritura silenciosa, copia de emergencia y recuperación tras recargar')


def searches(t, url):
    for text, ref in [('8.3.2.6','8.3–8.4'),('9.5.2.3','9.5.1–9.5.2'),
                      ('12.2.2.4','12.2–12.3'),('procesos peligrosos','9.1–9.2'),
                      ('formacion','10.2'), ('10.4.8','10.4')]:
        t.goto(url+'/#study')
        t.fill('#v2-search',text)
        if text=='8.3.2.6':
            assert t.inner_text('#search-count')=='1 unidad'
        t.click('#v2-search-results [data-unit="'+ref+'"]')
        assert t.is_visible('#v2-lesson-body .contrast')
        t.go_back()
        t.wait_for_selector('#v2-search')
        assert t.input_value('#v2-search') == text
    t.select_option('#v2-phase','Hacer')
    t.fill('#v2-search','10.2')
    t.reload()
    assert t.input_value('#v2-phase')=='Hacer' and t.input_value('#v2-search')=='10.2'
    t.select_option('#v2-phase','')
    t.fill('#v2-search','C.7')
    assert t.inner_text('#search-count')=='1 anexo'
    t.fill('#v2-search','999.999')
    assert t.inner_text('#search-count')=='Sin resultados'
    count=t.evaluate('''()=>{
        const field=document.getElementById('v2-search');let count=0;
        for(const u of NVC_DETAIL.units)for(const n of u.numbers){
          field.value=n;field.dispatchEvent(new Event('input',{bubbles:true}));
          const results=document.querySelectorAll('#v2-search-results [data-unit]');
          if(!Array.from(results).some(e=>e.dataset.unit===u.ref))throw Error(n);
          count++;
        }return count;
    }''')
    assert count==369
    print(count,'referencias, términos, filtros y navegación Atrás')


def lessons(t,url):
    t.goto(url+'/#study/1/0')
    q=t.evaluate('''()=>{
      const click=selector=>{const b=document.querySelector(selector);if(!b||b.disabled)throw Error(selector);b.click()};
      const order=()=>[...document.querySelectorAll('#study-detail [data-q]')].map(x=>x.dataset.choice).join('');
      let n=0,pat=new Set(),reverse=0;
      for (const u of NVC_DETAIL.units) {
        const saved=()=>JSON.parse(localStorage.nvc4001_v2);
        if(saved().last.unit!==u.ref)throw Error('ruta '+u.ref);
        for(let s=0;s<7;s++){
          click('#study-detail [data-stage="'+s+'"]');
          if(saved().last.stage!==s)throw Error('etapa '+u.ref+' '+s);
          if(s===1&&!document.querySelector('#v2-lesson-body .contrast'))throw Error('contraste '+u.ref);
          if(s===4){
            const body=document.getElementById('v2-lesson-body');
            if(body.querySelector('h3').textContent!==u.analysis || !body.textContent.includes(u.guide)
              || !body.querySelector('#unit-note') || u.example)throw Error('análisis '+u.ref);
          }
          n++;
        }
        const before=order();
        const a=before.slice(0,3), b=before.slice(3);
        pat.add(before);
        if(a.split('').reverse().join('')===b)reverse++;
        for(const key of ['q1','q2']){
          const answers=new Set();
          for(const i of [1,2,0]){
            click('#study-detail [data-q="'+key+'"][data-choice="'+i+'"]');
            const fb=document.getElementById('answer-'+key).textContent;
            if(!fb.startsWith(i===0?'Correcto':'Revisa')||order()!==before)throw Error('retroalimentación '+u.ref);
            answers.add(fb);
            if(i!==0&&!document.getElementById('finish-unit').disabled)throw Error('aprobación prematura');
          }
          if(answers.size!==3)throw Error('explicaciones '+u.ref);
        }
        click('#finish-unit');
        if(!saved().passed[u.ref])throw Error('avance '+u.ref);
      }
      return [n,pat.size,reverse];
    }''')
    assert q[0]==245 and q[1]>1 and q[2]<35
    t.reload()
    assert '35/35' in t.inner_text('#progress') and '245/245' in t.inner_text('#progress')
    t.goto(url+'/#study/1/6')
    t.click('#study-detail [data-v2="retry"]')
    assert not t.locator('[data-q][aria-pressed="true"]').count()
    t.click('#study-detail [data-q="q1"][data-choice="2"]')
    selector='#study-detail [data-q]'
    order=t.locator(selector).evaluate_all('a=>a.map(x=>x.dataset.choice)')
    t.reload()
    assert order==t.locator(selector).evaluate_all('a=>a.map(x=>x.dataset.choice)')
    assert t.locator('[data-q="q1"][aria-pressed="true"]').get_attribute('data-choice')=='2'
    print('35 preguntas de análisis · 245 etapas · 70 preguntas · 210 alternativas. Orden estable y avance conservado')


def fixture(t, lab):
    # Datos exclusivos de la prueba. El sitio no incluye ejercicios resueltos.
    t.evaluate('''lab=>{
      const set=(k,v)=>{
        const el=document.getElementById(k);
        if(!el)throw Error(k);
        if(el.type==='checkbox')el.checked=!!v;
        else el.value=v;
        el.dispatchEvent(new Event('input',{bubbles:true}));
      };
      if(lab==='training')document.querySelector('[data-add-hours]').click();
      for(const el of document.querySelectorAll('#practice [data-draft]')){
        if(el.type==='checkbox')set(el.id,el.id==='month-0');
        else if(el.type==='date')set(el.id,'2027-01-01');
        else if(el.type==='number')set(el.id,el.id==='plan-2'?2027:4);
        else if(el.tagName==='SELECT')set(el.id,el.options[1].value);
        else set(el.id,'Prueba '+el.id);
      }
      if(lab==='training'){
        for (const i of [0,1]){
          const row={code:'OP-0'+(i+1),year:2027,quarter:'T1',planned:16,done:i?16:12};
          for(const [k,v] of Object.entries(row))set('hours-'+i+'-'+k,v);
        }
      }
      if(lab==='iperc'){
        set('qual-p','2');
        set('qual-c','2');
        for(const prefix of ['initial','residual']){
          const n=prefix==='initial'?2:1;
          for(const [k,v] of Object.entries({n:8,B:n,C:n,D:3,S:3}))set(prefix+'-'+k,v);
        }
      }
    }''',lab)


def lab_tests(t,url):
    t.goto(url+'/#practice')
    ids=t.locator('#practice [data-lab-open]').evaluate_all('a=>a.map(b=>b.dataset.labOpen)')
    assert len(set(ids))==13
    for lab in ids:
        t.goto(url+'/#practice/'+lab)
        assert t.locator('[data-example]').count()==0
        assert t.evaluate('''()=> Array.from(document.querySelectorAll(
          '#practice textarea[data-draft],#practice input[data-draft][type=text]')).every(x=>!x.value)'''),lab
        fixture(t,lab)
        if lab=='plan':t.click('[data-add-plan]')
        if lab=='training':
            assert 'faltan 4 h' in t.inner_text('#hours-0-result')
            assert 'Realizadas · mínimo horario alcanzado' in t.inner_text('#hours-1-result')
            t.fill('#hours-1-code','OP-01')
            assert 'duplicado' in t.inner_text('#hours-0-result')
            t.select_option('#hours-1-quarter','T2')
            assert 'duplicado' not in t.inner_text('#hours-0-result')
            t.click('[data-add-hours]')
            t.fill('#hours-2-code','OP-03')
            t.reload()
            assert t.input_value('#hours-2-code')=='OP-03'
            t.click('[data-drop-hours="2"]')
            assert t.locator('[data-hours]').count()==2
        if lab=='iperc':
            assert '27 · Intolerable' in t.inner_text('#initial-result')
            assert '21 · Importante' in t.inner_text('#residual-result')
            assert 'No iniciar' in t.inner_text('#risk-comparison')
        rows=download(t,'[data-download]')
        assert len(rows)>=2
        if lab=='iperc':
            assert len(rows)==len(set(r[0] for r in rows))
            assert ['Personas expuestas','8','8'] in rows and ['A · Índice de personas expuestas','2','2'] in rows
            assert ['NR = IP × S','27','21'] in rows
            assert 'qual-' not in str(rows) and 'Alta' in str(rows) and 'Extremadamente dañino' in str(rows)
            assert next(r for r in rows if r[0]=='Resultado C.5')[1].startswith('Intolerable')
        if lab=='training':
            assert 'faltan 4 h' in str(rows) and 'Horas realizadas' in str(rows)
    t.goto(url+'/#study/10.2/4')
    note=' =2+2 <ejemplo> "Prueba";\nsegunda línea'
    t.fill('#unit-note',note)
    t.reload()
    assert t.input_value('#unit-note')==note
    t.goto(url+'/#progress')
    rows=download(t,'[data-v2="export-notes"]')
    assert ["10.2","'"+note] in rows
    print('13 herramientas y sus CSV, control trimestral, duplicados, notas y protección de celdas')


def risk_tests(t,url):
    t.goto(url+'/#practice/iperc')
    count=t.evaluate('''()=>{
      const el=k=>document.getElementById(k);
      function update(){el("initial-S").dispatchEvent(new Event("input",{bubbles:true}))}
      const names=['Trivial','Tolerable','Moderado','Importante','Intolerable'];
      let count=0;
      for(const [n,a] of [[1,1],[3,1],[4,2],[8,2],[12,2],[13,3],[999999,3]]){
        el('initial-n').value=n;
        for(let b=1;b<=3;b++)for(let c=1;c<=3;c++)for(let d=1;d<=3;d++)for(let s=1;s<=3;s++){
          const ip=a+b+c+d,nr=ip*s;
          const level=names[[4,8,16,24,36].findIndex(v=>nr<=v)];
          ['B','C','D','S'].forEach((x,i)=>el('initial-'+x).value=[b,c,d,s][i]);update();
          const text=el('initial-result').textContent;
          if(!text.includes('A = '+a)||!text.includes('NR = '+ip+' × '+s+' = '+nr+' · '+level))throw Error([n,b,c,d,s,text]);
          if(nr>=5&&nr<=8&&(!text.includes('C.7')||!text.includes('C.4')||!text.includes('color')))throw Error('Tolerable');
          if(ip===5&&!text.includes('5, 10 y 15'))throw Error('IP = 5');
          count++;
        }
      }
      for(const n of ['',0,-1,1.5,1000000]){
        el('initial-n').value=n;update();if(el('initial-result').textContent.includes('NR ='))throw Error('inválido '+n);
      }
      const matrix=[['Trivial','Tolerable','Moderado'],['Tolerable','Moderado','Importante'],['Moderado','Importante','Intolerable']];
      for(let p=0;p<3;p++)for(let c=0;c<3;c++){
        el('qual-p').value=p;el('qual-c').value=c;update();
        if(!el('qual-result').textContent.startsWith(matrix[p][c]))throw Error('C.5 '+p+c);
      }
      return count;
    }''')
    assert count==567
    print('567 combinaciones C.4, 9 celdas C.5 y 5 cantidades inválidas')


def navigation(t,url):
    for n in (10,11):
        t.click('[data-nav="home"]')
        t.click('#home [data-chapter="%d"]'%n)
        assert t.url.endswith('/cap-'+str(n)) and t.is_visible('#study-list [data-unit="'+str(n)+'.1"]')
    t.click('[data-nav="home"]')
    t.click('#home [data-v2="critical"]')
    assert t.locator('.critical details').count()==6 and not t.locator('.historical').evaluate('e=>e.open')
    t.click('.critical [data-v2="study"]')
    assert t.is_visible('#v2-search')
    t.goto(url+'/#study/taller')
    t.wait_for_url(url+'/#study')
    assert t.is_visible('#v2-search') and not t.locator('[data-v2="workshop"]').count()
    assert not t.locator('a[href^="https://wa.me/?text="]').count()
    t.goto(url+'/#annex/C')
    assert 'A = 2' in t.inner_text('#annex-detail')
    print('Mapa del sistema, observaciones, anexo C y redirección de enlaces antiguos')


def main():
    handler=functools.partial(Local,directory=str(ROOT))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as p:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url='http://127.0.0.1:'+str(server.server_port)
        b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        t=b.new_page(viewport={'width':360,'height':800},reduced_motion='reduce')
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        t.on('dialog',lambda d: d.accept() if d.type=='confirm' else (errors.append(d.message),d.dismiss()))
        t.set_default_timeout(4500)
        print('Chromium',b.version)
        public(t,url)
        storage(t,url)
        searches(t,url)
        lessons(t,url)
        t.evaluate('localStorage.clear()')
        t.reload()
        lab_tests(t,url)
        risk_tests(t,url)
        navigation(t,url)
        assert not errors,errors
        b.close()
        server.shutdown()


if __name__=='__main__':
    main()

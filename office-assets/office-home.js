/* One floor, one iframe, on every route. An open dossier is not a camera mode. */
(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const en = document.documentElement.lang === 'en', t = (es,eng) => en ? eng : es;
  const ids = ['payment','stock','delivery','sales','review','report'];
  const screen = $('#screen'), start = $('#live-start'), off = $('#view-toggle'), status = $('#live-status'), poster = $('#still');
  const media = matchMedia('(prefers-reduced-motion: reduce)'), dataSaver = !!navigator.connection?.saveData;
  const routeId = () => {const id = new URL(location.href).searchParams.get('case'); return ids.includes(id) ? id : null};
  const covers = {
    sales:['case-sales.webp',t('Forge entrega dos fichas comerciales a Synapse.','Forge hands two sales records to Synapse.')],
    review:['case-review.webp',t('Pulse entrega la reseña a Aura.','Pulse hands the review to Aura.')],
    report:['case-report.webp',t('Ledger entrega el extracto a Oracle.','Ledger hands the statement to Oracle.')],
    payment:['cases-ledger.webp',t('Ledger en el puesto de cobros.','Ledger at the receivables desk.')],
    map:['entry-office.webp',t('Las dos plantas de la oficina de NOVAIX.','Both floors of the NOVAIX office.')]
  };
  let frame = null, pending = false, focusOnReady = false, timer = null, problem = '', unavailable = false, lastOpened = false;
  let activeCase = routeId();
  document.body.classList.add('office-home');
  const activeTitle = $('#caseName').textContent.trim();
  $('#whole-office-link').href=location.pathname+'#team';
  function paint() {
    // When the map is live, selecting a dossier must not even reload a background image.
    if (!frame) {
      const [asset,alt] = covers[activeCase] || covers.map;
      const src = '/office-assets/'+asset;
      if (poster.getAttribute('src')!==src) poster.src=src;
      poster.alt=alt;
    }
    const ready = !!frame && !pending;
    poster.hidden = ready; start.hidden = !!frame || unavailable; off.hidden = !ready;
    start.textContent = problem ? t('Volver a intentar','Try again') : media.matches ? t('Abrir la oficina en pausa','Open the paused office') : t('Abrir la oficina en 3D','Open the 3D office');
    status.textContent = problem || (pending ? t('Abriendo las dos plantas…','Opening both floors…') : ready ?
      t('Arrastra el plano para girarlo. Usa + y − para ajustar el zoom.','Drag the map to rotate it. Use + and − to zoom.') :
      media.matches ? t('Movimiento reducido · la oficina se abre en pausa.','Reduced motion · the office opens paused.') :
      t('Vista ligera · el 3D es opcional.','Lightweight view · 3D is optional.'));
    screen.dataset.live=String(ready);screen.setAttribute('aria-busy',String(pending));document.body.classList.toggle('office-running',ready);
  }
  function stop(message='') {
    clearTimeout(timer);pending=false;frame?.remove();frame=null;focusOnReady=false;problem=message;
    document.body.classList.remove('live-wide');paint();
  }
  function open(explicit=false) {
    if (frame || unavailable) return;
    let gl;try { gl=document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
    if (!gl) {
      unavailable=true;stop(t('Este navegador no puede mostrar el 3D. Puedes explorar los seis casos en la vista ligera.','This browser cannot display 3D. You can explore all six cases in the lightweight view.'));return;
    }
    pending=true;problem='';focusOnReady=explicit;lastOpened=true;
    const candidate=document.createElement('iframe');frame=candidate;candidate.dataset.starting='true';
    candidate.title=t('Oficina en directo · seleccionar un robot para seguirlo','Live office · select a robot to follow it');
    candidate.setAttribute('allowfullscreen','');candidate.referrerPolicy='same-origin';
    candidate.src='/office-assets/scene.html?embed=1&view=live&lang='+(en?'en':'es');
    candidate.addEventListener('error',()=>{if(frame===candidate)stop(t('No se pudo abrir la oficina.','The office could not open.'));},{once:true});
    screen.append(candidate);
    timer=setTimeout(()=>{if(frame===candidate&&pending)stop(t('La escena no respondió. Puedes continuar con el expediente.','The scene did not respond. You can continue with the case file.'));},60000);
    paint();
  }
  window.addEventListener('message',e=>{
    if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow)return;
    const type=e.data?.type;
    if(type==='novaix:ready' && pending) {
      clearTimeout(timer);pending=false;
      frame.contentWindow.postMessage({type:'novaix:live',lang:en?'en':'es'},location.origin);
      delete frame.dataset.starting;paint();
      if(focusOnReady)frame.focus({preventScroll:true});focusOnReady=false;
    }else if(type==='novaix:error'||type==='novaix:unavailable'){
      stop(t('La escena no está disponible. Conservas todo el expediente.','The scene is unavailable. You keep the full case file.'));
    }else if(type==='novaix:expand'){
      document.body.classList.toggle('live-wide');screen.scrollIntoView({block:'nearest'});
    }
  });
  const snapshots = new Map(); let currentState = null;
  function showChrome(){
    document.body.classList.toggle('has-case',!!activeCase);
    $('.docket').hidden=!activeCase;$('#whole-office-link').hidden=!activeCase;
    if(!activeCase)$('#caseName').textContent=activeTitle;
    const dest=new URL($('#language').href);dest.search=activeCase?'?case='+activeCase:'';dest.hash=activeCase?'':'team';$('#language').href=dest.pathname+dest.search+dest.hash;
    document.querySelector('.skip').textContent=activeCase?t('Saltar al expediente','Skip to the case file'):t('Saltar a la oficina','Skip to the office');
    document.querySelector('.skip').setAttribute('href',activeCase?'#heading':'#team');
    paint();
  }
  function choose(id,{push=true,focus=true}={}) {
    if(id!==null&&!ids.includes(id))return;
    if(activeCase&&currentState)snapshots.set(activeCase,currentState);
    const previous=activeCase;activeCase=id;currentState=null;
    if(push){
      const u=new URL(location.href);id?u.searchParams.set('case',id):u.searchParams.delete('case');u.hash=id?'':'team';
      if(u.href!==location.href)history.pushState(null,'',u);
    }
    showChrome();
    document.dispatchEvent(new CustomEvent('office:dossier',{detail:{id,state:snapshots.get(id),focus}}));
    if(!id){document.title=activeTitle+' · NOVAIX Ops Hub';if(focus){$('#caseName').focus({preventScroll:true});$('#team').scrollIntoView({block:'start'});}
      if(previous&&!lastOpened&&!media.matches&&!dataSaver&&!frame&&!unavailable)open(false);}
  }
  document.addEventListener('office:decision',e=>{if(activeCase&&e.detail?.id===activeCase)currentState=e.detail;});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-case-select]');
    if(b){choose(b.dataset.caseSelect);return;}
    const link=e.target.closest('a');
    if(link&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0))return;
    if(link?.id==='whole-office-link'){e.preventDefault();choose(null);return;}
    if(link?.id==='live-case-link'){e.preventDefault();const title=$('#library-title');title.focus({preventScroll:true});title.scrollIntoView({block:'start'});}
  });
  window.addEventListener('popstate',()=>{if(routeId()!==activeCase)choose(routeId(),{push:false,focus:false});});
  start.addEventListener('click',()=>open(true));
  off.addEventListener('click',()=>{stop();start.focus({preventScroll:true});});
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open]'))return;
    // The case heading/button can own DOM focus even while a robot is selected.
    // Forward Escape to the same close control used by pointer and keyboard in
    // our own same-origin scene, without rebuilding the frame or touching time.
    const label=frame?.contentDocument?.querySelector('#liveLabel:not([hidden])');
    if(label){e.preventDefault();label.querySelector('#liveLabelClose')?.click();return;}
    document.body.classList.remove('live-wide');
  });
  media.addEventListener('change',()=>{if(media.matches && frame)stop();else paint();});
  showChrome();
  if((!activeCase||location.hash==='#team')&&!media.matches&&!dataSaver)open(false);
})();

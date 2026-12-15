// Never run vendor code in the document that owns the contact form and chat.
(() => {
  const meter = new URL('isolated-metrics.html', document.currentScript.src);
  let frame;

  function calendar() {
    document.querySelectorAll('.calendly-inline-widget').forEach(widget => {
      if (widget.querySelector('iframe')) return;
      const url = new URL(widget.dataset.url);
      if (url.origin !== 'https://calendly.com' || url.pathname !== '/novaix-assist/30min') return;
      url.searchParams.set('embed_domain', location.hostname);
      url.searchParams.set('embed_type', 'Inline');
      const view = document.createElement('iframe');
      view.title = document.documentElement.lang === 'en' ? 'Schedule a call' : 'Reservar una cita';
      view.referrerPolicy = 'no-referrer';
      view.sandbox = 'allow-scripts allow-forms allow-popups allow-same-origin';
      view.style.cssText = 'border:0;width:100%;height:100%;min-height:320px;display:block';
      view.src = url.href;
      widget.replaceChildren(view);
    });
  }

  function analytics(campaign = false) {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Analytics';
    frame.referrerPolicy = 'no-referrer';
    frame.sandbox = 'allow-scripts'; // opaque origin, no storage or parent DOM
    meter.hash = campaign ? 'campaign' : 'site';
    frame.src = meter.href;
    document.body.appendChild(frame);
  }

  // The opaque frame gets a fixed event name, never form/chat data or URLs.
  function lead() {
    frame?.contentWindow?.postMessage('schedule', '*');
  }
  window.NovaixFrames = Object.freeze({ calendar, analytics, lead });
})();

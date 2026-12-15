    const CALENDLY_CONSENT_KEY = 'novaix_calendly_consent';
    const loadCalendlyScript = window.NovaixFrames.calendar;
    const loadGtmScript = window.NovaixFrames.analytics;

    function setCalendlyConsent(accepted) {
      localStorage.setItem(CALENDLY_CONSENT_KEY, accepted ? 'accepted' : 'declined');
      if (accepted) {
        loadGtmScript();
      }
    }

    const cookieBanner = document.getElementById('cookie-banner');
    const cookieAccept = document.getElementById('cookie-accept');
    const cookieDecline = document.getElementById('cookie-decline');
    const existingConsent = localStorage.getItem(CALENDLY_CONSENT_KEY);
    if (existingConsent === 'accepted') {
      loadGtmScript();
    } else if (!existingConsent) {
      cookieBanner?.classList.add('show');
    }
    cookieAccept?.addEventListener('click', () => {
      setCalendlyConsent(true);
      cookieBanner?.classList.remove('show');
    });
    cookieDecline?.addEventListener('click', () => {
      setCalendlyConsent(false);
      cookieBanner?.classList.remove('show');
    });

/*!
 * GA4 Lead & Funnel Telemetry for kamranali1010.github.io (G-Z6JHFXY58P)
 * Fires Google-recommended `generate_lead` Key Events on high-intent contact & hire CTAs
 * with strict PII redaction, 3-second debounce, and beacon transport.
 */
(function () {
  'use strict';

  var DEBOUNCE_MS = 3000;
  var lastSent = Object.create(null);

  function sendEvent(name, params) {
    if (typeof window.gtag !== 'function') return;
    var payload = Object.assign({ transport_type: 'beacon' }, params);
    try {
      window.gtag('event', name, payload);
    } catch (e) {}
  }

  function shouldDebounce(key) {
    var now = Date.now();
    if (lastSent[key] && now - lastSent[key] < DEBOUNCE_MS) return true;
    lastSent[key] = now;
    return false;
  }

  function detectLocation(el) {
    if (!el || typeof el.closest !== 'function') return 'content_body';
    if (el.closest('.navbar, .site-header, nav[aria-label="Primary navigation"]')) return 'navbar';
    if (el.closest('.price-card')) return 'pricing_card';
    if (el.closest('.mid-cta')) return 'mid_cta';
    if (el.closest('.cta-banner, .cta-box')) return 'cta_banner';
    if (el.closest('header.hero, section.hero, .hero')) return 'hero';
    if (el.closest('#flagshipGrid')) return 'flagship_grid';
    if (el.closest('#citationGrid')) return 'citation_grid';
    if (el.closest('#faq, .faq-list')) return 'faq';
    if (el.closest('footer')) return 'footer';
    return 'content_body';
  }

  function sanitizeLabel(el, fallback) {
    var raw = (el.getAttribute('aria-label') || el.textContent || fallback || '').replace(/\s+/g, ' ').trim();
    if (!raw || raw === 'Copied ✓' || raw === 'Copied') raw = fallback || 'cta';
    // Redact any email pattern so zero PII ever enters GA4
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(raw)) {
      raw = 'direct_email_link';
    }
    return raw.slice(0, 80);
  }

  function extractOffer(el, href) {
    var urlStr = String(href || '');
    var utmMatch = urlStr.match(/[?&]utm_content=tier_([a-z]+)_(\d+)/i);
    if (utmMatch) {
      return { tier: utmMatch[1].toLowerCase() + '_' + utmMatch[2], value: Number(utmMatch[2]) || 0 };
    }

    var card = el && typeof el.closest === 'function' ? el.closest('.price-card') : null;
    if (card) {
      var priceEl = card.querySelector('.price-tag');
      var priceTxt = priceEl ? priceEl.textContent : '';
      var m = priceTxt.match(/\$\s*(\d+)/);
      if (m) {
        var amount = Number(m[1]) || 0;
        var prefix = amount >= 500 ? 'full_' : amount >= 300 ? 'sprint_' : amount === 95 ? 'audit_or_premium_' : 'tier_';
        return { tier: prefix + amount, value: amount };
      }
    }

    var inlineMatch = (el.textContent || '').match(/\$\s*(\d+)/);
    if (inlineMatch) {
      var v = Number(inlineMatch[1]) || 0;
      return { tier: 'inline_' + v, value: v };
    }

    return { tier: 'general', value: 0 };
  }

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || typeof target.closest !== 'function') return;

    var pagePath = window.location.pathname || '/';

    // 1. Copy buttons ([data-copy])
    var copyBtn = target.closest('[data-copy]');
    if (copyBtn) {
      var copiedVal = (copyBtn.getAttribute('data-copy') || '').trim();
      var loc = detectLocation(copyBtn);
      if (copiedVal.indexOf('@') > 0) {
        // Real email copy (e.g., kamrank247@gmail.com) -> High-intent Key Event
        if (shouldDebounce('email_copy:' + loc)) return;
        var emailParams = {
          lead_method: 'email_copy',
          lead_source: 'kamranali1010.github.io',
          cta_location: loc,
          cta_text: 'Copy Email',
          offer_tier: 'general',
          currency: 'USD',
          value: 0,
          page_path: pagePath
        };
        sendEvent('generate_lead', emailParams);
        sendEvent('contact_email_click', emailParams);
      } else if (copiedVal.indexOf('@') === 0) {
        // Handle copy (@kamranali1010) -> Non-key micro-interaction
        if (shouldDebounce('copy_handle:' + loc)) return;
        sendEvent('copy_handle', {
          cta_location: loc,
          cta_text: 'Copy Handle',
          page_path: pagePath
        });
      }
      return;
    }

    // 2. Anchor links (<a href="...">)
    var link = target.closest('a[href]');
    if (!link) return;

    var rawHref = (link.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.charAt(0) === '#' || rawHref.indexOf('javascript:') === 0) return;

    var ctaLoc = detectLocation(link);

    // 2A. Direct mailto: link -> High-intent Key Event
    if (rawHref.toLowerCase().indexOf('mailto:') === 0) {
      if (shouldDebounce('email_mailto:' + ctaLoc)) return;
      var mailParams = {
        lead_method: 'email_mailto',
        lead_source: 'kamranali1010.github.io',
        cta_location: ctaLoc,
        cta_text: sanitizeLabel(link, 'Direct Email'),
        offer_tier: 'general',
        currency: 'USD',
        value: 0,
        page_path: pagePath
      };
      sendEvent('generate_lead', mailParams);
      sendEvent('contact_email_click', mailParams);
      return;
    }

    // Resolve URL safely
    var parsed;
    try {
      parsed = new URL(rawHref, window.location.origin);
    } catch (err) {
      return;
    }

    var host = (parsed.hostname || '').toLowerCase().replace(/^www\./, '');
    var fullLower = parsed.href.toLowerCase();

    // 2B. Direct WhatsApp Business CTA -> High-intent Key Event (zero phone PII sent)
    if (host === 'wa.me' || host === 'api.whatsapp.com') {
      if (shouldDebounce('whatsapp_click:' + ctaLoc)) return;
      var waParams = {
        lead_method: 'whatsapp_click',
        lead_source: 'kamranali1010.github.io',
        cta_location: ctaLoc,
        cta_text: sanitizeLabel(link, 'Chat on WhatsApp'),
        offer_tier: 'direct_whatsapp',
        currency: 'USD',
        value: 0,
        page_path: pagePath
      };
      sendEvent('generate_lead', waParams);
      sendEvent('contact_whatsapp_click', waParams);
      return;
    }

    // 2C. Commercial Hiring Platforms (Contra, Fiverr, Upwork) -> High-intent Key Event
    var leadMethod = null;
    if (host === 'contra.com' && fullLower.indexOf('kamranalikhan') !== -1) {
      leadMethod = 'contra_hire';
    } else if (host === 'fiverr.com' && fullLower.indexOf('kamrank247') !== -1) {
      leadMethod = 'fiverr_gig';
    } else if (host === 'upwork.com' && fullLower.indexOf('/freelancers/') !== -1) {
      leadMethod = 'upwork_hire';
    }

    if (leadMethod) {
      var offer = extractOffer(link, parsed.href);
      if (shouldDebounce(leadMethod + ':' + ctaLoc + ':' + offer.tier)) return;
      var hireParams = {
        lead_method: leadMethod,
        lead_source: 'kamranali1010.github.io',
        cta_location: ctaLoc,
        cta_text: sanitizeLabel(link, leadMethod),
        offer_tier: offer.tier,
        currency: 'USD',
        value: offer.value,
        page_path: pagePath
      };
      sendEvent('generate_lead', hireParams);
      sendEvent('hire_cta_click', hireParams);
      return;
    }

    // 2C. Internal Funnel Clicks to /services/.../ Money Pages -> Non-key funnel event
    if (host === 'kamranali1010.github.io' || parsed.origin === window.location.origin) {
      if (parsed.pathname.indexOf('/services/') === 0 && parsed.pathname !== pagePath) {
        if (shouldDebounce('service_funnel:' + parsed.pathname + ':' + ctaLoc)) return;
        sendEvent('service_funnel_click', {
          cta_location: ctaLoc,
          cta_text: sanitizeLabel(link, parsed.pathname),
          offer_tier: parsed.pathname.replace(/^\/services\/|\/$/g, ''),
          page_path: pagePath
        });
      }
      return;
    }

    // 2D. Non-Hire External Profile / Citation Links -> Non-key engagement event
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      if (shouldDebounce('citation:' + host + ':' + ctaLoc)) return;
      sendEvent('profile_citation_click', {
        cta_location: ctaLoc,
        cta_text: sanitizeLabel(link, host),
        lead_method: 'profile_' + host.replace(/[^a-z0-9]+/g, '_').slice(0, 28),
        page_path: pagePath
      });
    }
  }, true);
})();

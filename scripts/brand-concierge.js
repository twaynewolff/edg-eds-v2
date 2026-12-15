// scripts/brand-concierge.js
const DATASTREAM_ID = '5e642fb8-941f-4eee-b325-6eb0a03be067';
const IMS_ORG_ID = '02CE03155D22E5ED0A495FCA@AdobeOrg';

// Per-site overrides, chosen by the first path segment (/ohca, /health).
// /okdhs has no entry, so it uses Adobe's style file as-is.
// "placement" mounts the chat inside an existing page section instead of
// at the bottom of the page, then hides the content it replaces.
const SITE_OVERRIDES = {
  ohca: {
    brandName: 'Oklahoma Health Care Authority',
    heading: 'Welcome to the Oklahoma Health Care Authority',
    subheading: "Oklahoma's Medicaid Agency",
    placeholder: 'Ask about SoonerCare or SoonerSelect',
    disclaimer: 'Oklahoma Health Care Authority is committed to protecting your privacy and ensuring the security of your information.',
    placement: {
      host: 'main > div:nth-child(2)',
      hide: ['main > div:nth-child(1)'],
    },
    cards: [
      {
        text: 'How do I apply for SoonerCare?',
        systemPrompt: 'Using Oklahoma Health Care Authority (OHCA) content, explain how to apply for SoonerCare and what applicants should know.',
        backgroundColor: '#1e4d8c',
      },
      {
        text: "I'm a SoonerCare member. What can I do online?",
        systemPrompt: 'Using OHCA content, explain what SoonerCare members can do through MySoonerCare and where to find member resources.',
        backgroundColor: '#2b6cb0',
      },
      {
        text: 'What is SoonerSelect?',
        systemPrompt: 'Using OHCA content, explain what SoonerSelect is and what it means for members.',
        backgroundColor: '#2f855a',
      },
      {
        text: "I'm a health care provider. How do I work with OHCA?",
        systemPrompt: 'Using OHCA content, explain where health care providers can find information about working with OHCA.',
        backgroundColor: '#c05621',
      },
    ],
  },
  health: {
    brandName: 'Oklahoma State Department of Health',
    heading: 'Welcome to the Oklahoma State Department of Health',
    subheading: 'Ask about records, county health departments, licensing, and more.',
    placeholder: 'Ask about birth certificates or county health services',
    disclaimer: 'The Oklahoma State Department of Health is committed to protecting your privacy and ensuring the security of your information.',
    cards: [
      {
        text: 'How do I get a birth or death certificate?',
        systemPrompt: 'Using Oklahoma State Department of Health content, explain how to request a birth or death certificate.',
        backgroundColor: '#004e9a',
      },
      {
        text: 'How do I find my county health department?',
        systemPrompt: 'Using Oklahoma State Department of Health content, explain how to find a county health department and what services it offers.',
        backgroundColor: '#2669a9',
      },
      {
        text: 'How does licensing for facilities work?',
        systemPrompt: 'Using Oklahoma State Department of Health content, explain licensing for health-related facilities and where to find details.',
        backgroundColor: '#4d83b8',
      },
      {
        text: 'Where can I find health data and reports?',
        systemPrompt: 'Using Oklahoma State Department of Health content, explain where to find Oklahoma health data and reports.',
        backgroundColor: '#739ec7',
      },
    ],
  },
};

function currentSite() {
  return SITE_OVERRIDES[window.location.pathname.split('/')[1]];
}

function buildStyles() {
  const base = window.styleConfiguration || window.styleConfigurations || {};
  const cfg = structuredClone(base);
  const site = currentSite();
  if (!site) return cfg;

  cfg.metadata = { ...cfg.metadata, brandName: site.brandName };
  cfg.text = {
    ...cfg.text,
    'welcome.heading': site.heading,
    'welcome.subheading': site.subheading,
    'input.placeholder': site.placeholder,
  };
  cfg.arrays = { ...cfg.arrays, 'welcome.examples': site.cards };
  cfg.disclaimer = { text: site.disclaimer };
  if (site.placement) {
    // every variable here was confirmed to be read by the client's CSS
    cfg.theme = {
      ...cfg.theme,
      '--chat-interface-max-width': '100%',
      '--welcome-heading-size-desktop': '2.75rem',
      '--welcome-subheading-size-desktop': '1.75rem',
      '--card-text-font-size': '1.5rem',
      '--input-height': '72px',
      '--input-font-size': '1.375rem',
    };
  }
  return cfg;
}

// Hide the original page content once the chat has rendered successfully.
function hideOriginals(host, wrap, selectors, title) {
  [...host.children].forEach((child) => {
    if (child !== wrap) child.style.display = 'none';
  });
  selectors.forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) el.style.display = 'none';
  });
  // the overlap with the hidden band is no longer needed
  wrap.classList.add('bc-flat');
  // Adobe's own heading disappears once a conversation starts, so the page
  // shows its own title above the chat at all times
  wrap.prepend(title);
}

export default function initBrandConcierge() {
  if (!window.alloy || !window.adobe || !window.adobe.concierge) {
    // eslint-disable-next-line no-console
    console.warn('Brand Concierge scripts did not load.');
    return;
  }
  if (document.getElementById('brand-concierge-mount')) return;

  const site = currentSite();
  const placement = site && site.placement;
  const host = placement ? document.querySelector(placement.host) : null;

  const mount = document.createElement('div');
  mount.id = 'brand-concierge-mount';
  mount.style.width = '100%';

  let wrap = null;
  let title = null;
  if (host) {
    title = document.createElement('div');
    title.className = 'bc-title';
    const h = document.createElement('h2');
    h.textContent = site.heading;
    const sub = document.createElement('p');
    sub.textContent = site.subheading;
    title.append(h, sub);

    if (!document.getElementById('bc-inline-style')) {
      const style = document.createElement('style');
      style.id = 'bc-inline-style';
      style.textContent = `
        main > .section > .bc-inline {
          position: relative;
          z-index: 2;
          margin-top: -40px;
          text-align: left;
        }
        @media (width >= 1025px) {
          main > .section > .bc-inline { margin-top: -95px; }
        }
        /* band is hidden: no overlap, and extra space below the menu */
        main > .section > .bc-inline.bc-flat {
          margin-top: 0;
          padding-top: 72px;
        }

        /* Adobe's client caps these at 800px; let them fill the full width */
        #brand-concierge-mount .header-section,
        #brand-concierge-mount .cards-section,
        #brand-concierge-mount .input-section,
        #brand-concierge-mount .input-container,
        #brand-concierge-mount .disclaimer-message {
          max-width: 100% !important;
        }

        /* remove the side inset so card and input edges meet the banner's corners */
        #brand-concierge-mount .chat-interface,
        #brand-concierge-mount .chat-history,
        #brand-concierge-mount .header-section,
        #brand-concierge-mount .cards-section,
        #brand-concierge-mount .bc-card-grid,
        #brand-concierge-mount .input-section {
          padding-left: 0 !important;
          padding-right: 0 !important;
          margin-left: 0 !important;
          margin-right: 0 !important;
        }

        /* persistent page-owned title; Adobe's own heading is hidden */
        #brand-concierge-mount .header-section {
          display: none !important;
        }
        main > .section > .bc-inline .bc-title {
          margin: 0 0 32px;
          text-align: center;
        }
        main > .section > .bc-inline .bc-title h2 {
          margin: 0;
          color: #000;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 2.75rem;
          font-weight: 700;
          line-height: 1.25;
        }
        main > .section > .bc-inline .bc-title p {
          margin: 12px 0 0;
          color: #000;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 1.75rem;
          line-height: 1.4;
        }

        /* Adobe's chat history has 80px of top padding; tighten it so the
           conversation sits close to the page title */
        #brand-concierge-mount .chat-history {
          padding-top: 16px !important;
        }

        /* no privacy line under the input on pages that use this placement */
        #brand-concierge-mount .disclaimer-message {
          display: none !important;
        }
      `;
      document.head.append(style);
    }
    wrap = document.createElement('div');
    wrap.className = 'bc-inline';
    wrap.append(mount);
    host.append(wrap);
  } else {
    document.body.append(mount);
  }

  window.alloy('configure', {
    defaultConsent: 'in',
    edgeDomain: 'edge.adobedc.net',
    edgeBasePath: 'ee',
    datastreamId: DATASTREAM_ID,
    orgId: IMS_ORG_ID,
    debugEnabled: true, // change to false after testing
    idMigrationEnabled: false,
    thirdPartyCookiesEnabled: false,
    prehidingStyle: '.personalization-container { opacity: 0 !important }',
    conversation: { region: 'va7' },
  });
  window.alloy('sendEvent', {});

  window.adobe.concierge.bootstrap({
    instanceName: 'alloy',
    stylingConfigurations: buildStyles(),
    selector: '#brand-concierge-mount',
    stickySession: false,
    onEvent: (event) => {
      if (event.eventType === 'webclient:initialized' && host) {
        hideOriginals(host, wrap, placement.hide, title);
      }
    },
  });
}

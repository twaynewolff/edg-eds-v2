// scripts/brand-concierge.js
const DATASTREAM_ID = '5e642fb8-941f-4eee-b325-6eb0a03be067';
const IMS_ORG_ID = '02CE03155D22E5ED0A495FCA@AdobeOrg';

// Per-site overrides, chosen by the first path segment (/ohca, /health).
// /okdhs has no entry, so it uses Adobe's style file as-is.
// "placement" mounts the chat inside an existing page section instead of
// at the bottom of the page.
const SITE_OVERRIDES = {
  ohca: {
    brandName: 'Oklahoma Health Care Authority',
    heading: 'Welcome to the Oklahoma Health Care Authority',
    subheading: 'Ask about SoonerCare, SoonerSelect, and more.',
    placeholder: 'Ask about SoonerCare or SoonerSelect',
    disclaimer: 'Oklahoma Health Care Authority is committed to protecting your privacy and ensuring the security of your information.',
    placement: {
      host: 'main > div:nth-child(2)',
      hideText: ['Which best describes you', 'Not sure where to start'],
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
    // let the chat fill the width of the page wrapper it is mounted in
    cfg.theme = { ...cfg.theme, '--chat-interface-max-width': '100%' };
  }
  return cfg;
}

// Hide the original page content once the chat has rendered successfully.
function hideOriginals(host, wrap, hideText) {
  [...host.children].forEach((child) => {
    if (child !== wrap) child.style.display = 'none';
  });
  const first = document.querySelector('main > div:nth-child(1)');
  if (first) {
    first.querySelectorAll('h1, h2, h3, h4, h5, h6, p').forEach((el) => {
      const t = el.textContent.trim();
      if (hideText.some((s) => t.startsWith(s))) el.style.display = 'none';
    });
  }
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
  if (host) {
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
        hideOriginals(host, wrap, placement.hideText);
      }
    },
  });
}

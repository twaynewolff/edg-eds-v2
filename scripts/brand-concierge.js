// scripts/brand-concierge.js (version 9: health cards reworded)
const DATASTREAM_ID = '5e642fb8-941f-4eee-b325-6eb0a03be067';
const IMS_ORG_ID = '02CE03155D22E5ED0A495FCA@AdobeOrg';

// Per-site overrides, chosen by the first path segment (/okdhs, /ohca, /health).
// Anything left out of a site keeps Adobe's value from the style file.
//   brandName, heading, subheading, placeholder, disclaimer, cards: optional
//   placement: mounts the chat inside an existing page section instead of at
//   the bottom of the page, then hides the content it replaces once the chat
//   has loaded.
//     host        selector of the section to mount in (its other content is hidden)
//     hide        extra selectors to hide
//     hideText    paragraphs in <main> starting with these strings are hidden
//     overlap     true = pull up over the band above until the chat loads
//     spaceAbove  px of white space above the title
//     spaceBelow  px of white space below the chat
//     hideDisclaimer  true = hide Adobe's privacy line under the input
//     chatPaddingBottom  px; replaces Adobe's 74px of padding under the input (optional)
//     greySection selector of a page section that gets a light grey background
//                 once the chat has loaded (optional)
//   cardImagesFrom: selector of a page section whose photos the chat cards reuse
//   cards[].imageLabel: text under the photo in that section; the photo's address
//                 is read from the page when the script runs
const SITE_OVERRIDES = {
  okdhs: {
    heading: 'Welcome to Oklahoma Human Services',
    subheading: 'We help more than one million Oklahomans each year',
    placement: {
      host: 'main > div:nth-child(2)',
      hide: ['main > div:nth-child(3)'],
      hideText: ['Many services can be completed online'],
      overlap: false,
      spaceAbove: 72,
      spaceBelow: 0,
      hideDisclaimer: true,
    },
  },
  ohca: {
    brandName: 'Oklahoma Health Care Authority',
    heading: 'Welcome to the Oklahoma Health Care Authority',
    subheading: "Oklahoma's Medicaid Agency",
    placeholder: 'Ask about SoonerCare or SoonerSelect',
    disclaimer: 'Oklahoma Health Care Authority is committed to protecting your privacy and ensuring the security of your information.',
    placement: {
      host: 'main > div:nth-child(2)',
      hide: ['main > div:nth-child(1)'],
      hideText: [],
      overlap: true,
      spaceAbove: 72,
      spaceBelow: 0,
      hideDisclaimer: true,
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
    placement: {
      host: 'main > div:nth-child(2)',
      // 1 = hero and search, 4 = the "I am a..." band (its photos become the cards)
      hide: ['main > div:nth-child(1)', 'main > div:nth-child(4)'],
      hideText: [],
      overlap: false,
      spaceAbove: 72,
      spaceBelow: 0,
      hideDisclaimer: true,
      greySection: 'main > div:nth-child(3)',
    },
    cardImagesFrom: 'main > div:nth-child(4)',
    cards: [
      {
        text: "How do I find a clinic for my child's well-child checkup?",
        systemPrompt: 'Using Oklahoma State Department of Health content, explain how families can find a clinic for a well-child checkup and what the agency publishes about well-child visits.',
        backgroundColor: '#004e9a',
        imageLabel: 'Well Child Visits',
      },
      {
        text: 'How do I keep my child safe at home and in the car?',
        systemPrompt: 'Using Oklahoma State Department of Health content, explain how to keep children safe at home and in the car, including car seats and injury prevention.',
        backgroundColor: '#2669a9',
        imageLabel: 'Safety',
      },
      {
        text: 'Where can my child get dental care?',
        systemPrompt: 'Using Oklahoma State Department of Health content, explain where children can get dental care in Oklahoma and what the agency publishes about child dental health.',
        backgroundColor: '#4d83b8',
        imageLabel: 'Dental Health',
      },
      {
        text: 'What is the childhood immunization schedule?',
        systemPrompt: 'Using Oklahoma State Department of Health content, describe the childhood immunization schedule and where to get immunizations in Oklahoma.',
        backgroundColor: '#739ec7',
        imageLabel: 'Immunizations',
      },
    ],
  },
};

function currentSite() {
  return SITE_OVERRIDES[window.location.pathname.split('/')[1]];
}

// Find the photo shown above a card label in a page section (document order,
// so the first match for each label is the one on the default tab).
function findCardImage(root, label) {
  if (!root) return '';
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const imgs = [...root.querySelectorAll('img')];
  for (let i = 0; i < imgs.length; i += 1) {
    let el = imgs[i];
    for (let n = 0; n < 6 && el; n += 1) {
      el = el.parentElement;
      if (el && norm(el.textContent) === label) return imgs[i].src;
    }
  }
  return '';
}

function resolveCards(site) {
  const root = site.cardImagesFrom ? document.querySelector(site.cardImagesFrom) : null;
  return site.cards.map(({ imageLabel, ...card }) => {
    const image = imageLabel ? findCardImage(root, imageLabel) : '';
    return image ? { ...card, image } : card;
  });
}

function buildStyles() {
  const base = window.styleConfiguration || window.styleConfigurations || {};
  const cfg = structuredClone(base);
  const site = currentSite();
  if (!site) return cfg;

  if (site.brandName) cfg.metadata = { ...cfg.metadata, brandName: site.brandName };
  const text = { ...cfg.text };
  if (site.heading) text['welcome.heading'] = site.heading;
  if (site.subheading) text['welcome.subheading'] = site.subheading;
  if (site.placeholder) text['input.placeholder'] = site.placeholder;
  cfg.text = text;
  if (site.cards) cfg.arrays = { ...cfg.arrays, 'welcome.examples': resolveCards(site) };
  if (site.disclaimer) cfg.disclaimer = { text: site.disclaimer };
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
function hideOriginals(host, wrap, placement, title) {
  [...host.children].forEach((child) => {
    if (child !== wrap) child.style.display = 'none';
  });
  (placement.hide || []).forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) el.style.display = 'none';
  });
  (placement.hideText || []).forEach((prefix) => {
    document.querySelectorAll('main p').forEach((el) => {
      if (!el.closest('#brand-concierge-mount') && el.textContent.trim().startsWith(prefix)) {
        el.style.display = 'none';
      }
    });
  });
  if (placement.greySection) {
    const grey = document.querySelector(placement.greySection);
    if (grey) grey.classList.add('bc-grey');
  }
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
        main > .section > .bc-inline.bc-no-overlap { margin-top: 0; }
        /* original content is hidden: no overlap, white space above and below */
        main > .section > .bc-inline.bc-flat {
          margin-top: 0;
          padding-top: var(--bc-space-above, 72px);
          padding-bottom: var(--bc-space-below, 0px);
        }

        /* Adobe's client caps these at 800px; let them fill the full width */
        #brand-concierge-mount .header-section,
        #brand-concierge-mount .cards-section,
        #brand-concierge-mount .input-section,
        #brand-concierge-mount .input-container,
        #brand-concierge-mount .disclaimer-message {
          max-width: 100% !important;
        }

        /* remove the side inset so card and input edges meet the page content edges */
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

        /* optional: grey band for a page section */
        main > .section.bc-grey {
          margin: 0;
          padding: var(--section-padding, 40px) 0;
          background-color: var(--pale-grey-color, #f4f4f4);
        }

        /* optional: replace Adobe's 74px of padding under the input */
        main > .section > .bc-inline.bc-tight-bottom #brand-concierge-mount .chat-interface {
          padding-bottom: var(--bc-chat-pad-bottom, 16px) !important;
        }

        /* optional: no privacy line under the input */
        main > .section > .bc-inline.bc-hide-disclaimer #brand-concierge-mount .disclaimer-message {
          display: none !important;
        }
      `;
      document.head.append(style);
    }
    wrap = document.createElement('div');
    wrap.className = 'bc-inline';
    if (!placement.overlap) wrap.classList.add('bc-no-overlap');
    if (placement.hideDisclaimer) wrap.classList.add('bc-hide-disclaimer');
    if (placement.chatPaddingBottom !== undefined) {
      wrap.classList.add('bc-tight-bottom');
      wrap.style.setProperty('--bc-chat-pad-bottom', `${placement.chatPaddingBottom}px`);
    }
    wrap.style.setProperty('--bc-space-above', `${placement.spaceAbove ?? 72}px`);
    wrap.style.setProperty('--bc-space-below', `${placement.spaceBelow ?? 0}px`);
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
        hideOriginals(host, wrap, placement, title);
      }
    },
  });
}

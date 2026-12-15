// scripts/brand-concierge.js
const DATASTREAM_ID = '5e642fb8-941f-4eee-b325-6eb0a03be067';
const IMS_ORG_ID = '02CE03155D22E5ED0A495FCA@AdobeOrg';

const styleConfigurations = {
  metadata: {
    brandName: 'Oklahoma State Agencies',
    version: '1.0.0',
    language: 'en-US',
    namespace: 'brand-concierge',
  },
  behavior: {
    privacyNotice: {
      title: 'Privacy Notice',
      text: 'This is an automated assistant. Please do not enter personal, health, or financial information. In an emergency, call 911.',
    },
  },
  disclaimer: {
    text: 'AI responses may be inaccurate. Please verify important information with the agency. Links in answers open the official Oklahoma agency websites.',
  },
};

export default function initBrandConcierge() {
  if (!window.alloy || !window.adobe || !window.adobe.concierge) {
    // eslint-disable-next-line no-console
    console.warn('Brand Concierge scripts did not load.');
    return;
  }
  if (document.getElementById('brand-concierge-mount')) return;

  const mount = document.createElement('div');
  mount.id = 'brand-concierge-mount';
  document.body.append(mount);

  window.alloy('configure', {
    defaultConsent: 'in',
    edgeDomain: 'edge.adobedc.net',
    edgeBasePath: 'ee',
    datastreamId: DATASTREAM_ID,
    orgId: IMS_ORG_ID,
    debugEnabled: true, // change to false after testing
    idMigrationEnabled: false,
    thirdPartyCookiesEnabled: false,
    onBeforeEventSend: (options) => {
      const x = options.xdm;
      if (x && x.web && x.web.webPageDetails) {
        x.web.webPageDetails.name = document.title || window.location.pathname;
      }
      return true;
    },
  });
  window.alloy('sendEvent', {});

  window.adobe.concierge.bootstrap({
    instanceName: 'alloy',
    stylingConfigurations: styleConfigurations,
    selector: '#brand-concierge-mount',
  });
}

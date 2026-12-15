// scripts/brand-concierge.js
const DATASTREAM_ID = '5e642fb8-941f-4eee-b325-6eb0a03be067';
const IMS_ORG_ID = '02CE03155D22E5ED0A495FCA@AdobeOrg';

// Fallback only; Adobe's styleConfigurations.js normally supplies this.
const fallbackStyles = {
  metadata: {
    brandName: 'Oklahoma State Agencies',
    version: '1.0.0',
    language: 'en-US',
    namespace: 'brand-concierge',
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
    prehidingStyle: '.personalization-container { opacity: 0 !important }',
    conversation: { region: 'va7' },
  });
  window.alloy('sendEvent', {});

  window.adobe.concierge.bootstrap({
    instanceName: 'alloy',
    stylingConfigurations:
      window.styleConfiguration || window.styleConfigurations || fallbackStyles,
    selector: '#brand-concierge-mount',
    stickySession: false,
  });
}

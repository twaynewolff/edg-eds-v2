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
        systemPrompt: 'Using Oklahoma State

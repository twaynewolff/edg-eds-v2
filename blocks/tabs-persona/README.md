# tabs-persona

Custom **tabs** block. Purpose: an audience switcher ("I am a...") where each tab shows a row of photo link cards with the title in a white pill.

## Authoring (Document Authoring)

Model: `standalone`

One row per tab, two cells:

| Cell | Content |
| --- | --- |
| Tab label | Plain text (e.g. Parent) |
| Panel | Image + linked title pairs, one per card (typically four). Each image is followed by its title link; they may be in a list, in separate paragraphs, or the link may wrap the image |

| Tabs Persona | |
| --- | --- |
| Parent | ![Well child visit](well-child.jpg)<br>[Well Child Visits](https://oklahoma.gov/health/health-education/children---family-health/maternal-and-child-health-service/child-and-adolescent-health.html)<br>![Safety](safety.jpg)<br>[Safety](https://oklahoma.gov/health/health-education/children---family-health/improving-infant-outcomes/injury-prevention-for-babies.html) |
| Healthcare Provider | ... |

Behaviour: the labels become a `tablist` of buttons (`role="tab"`, `aria-selected`, `aria-controls`); the first tab is selected. Arrow keys move between tabs, Home/End jump to the first/last tab. Each panel is a `tabpanel` holding the cards; the whole card is clickable. A panel with no image + link pairs keeps its authored content as-is. From 1025px wide, scroll arrows appear beside the tab row only while it overflows (the row fades at the end while more tabs are hidden); on smaller screens the tab row and the card row swipe sideways and bleed to the screen edges. Put the "I am a..." heading as default content above the block.

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

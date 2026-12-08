# accordion-boxed

Custom **accordion** block. Purpose: an FAQ list where each question is a separate bordered box that expands to show its answer.

## Authoring (Document Authoring)

Model: `standalone`

One row per item, two cells:

| Cell | Content |
| --- | --- |
| Question | Plain text (one line) |
| Answer | One or more paragraphs; lists and inline links are fine |

| Accordion Boxed | |
| --- | --- |
| How do I check my CNA registration? | Check your [Certified Nurse Aide registration](https://oklahoma.gov/health/services/licensing-inspections/health-resources-development-service/nurse-aide-registry.html), verify a Nurse Aide, ... |

Behaviour: each row renders as a native `<details>`/`<summary>` item (keyboard and screen-reader accessible, all items start closed, several can be open at once) with a plus in a light-grey circle that turns into a minus when open; an open item gets a soft drop shadow. An answer authored as bare text is wrapped in a paragraph. Empty rows are skipped. Put the section heading ("Frequently Asked Questions") and any follow-up call to action as default content around the block.

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

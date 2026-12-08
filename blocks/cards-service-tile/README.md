# cards-service-tile

Custom **cards** block. Purpose: a short row (typically four) of primary entry-point tiles (default and `audience` overlap the section above on desktop). One block, three variants: the default (OKDHS service tiles), `audience` (OHCA audience selector) and `pill` (Health "Popular Services" photo cards).

## Authoring (Document Authoring)

Model: `standalone`

One row per tile. Each row has up to two cells:

| Cell | Content | Default | `audience` | `pill` |
| --- | --- | --- | --- | --- |
| Image (optional, first cell) | One image only | Optional; shown above the text | **Required**; fills the whole tile as its background photo (use a pre-tinted image) | **Required**; fills the whole card |
| Text | Heading (h2), optional paragraph, one link | h2 title, one-line description, link | h2 title and one link; leave out the description | The title as one link only (no heading, no description) |

The last link in the text cell is the tile CTA and is pinned to the bottom of the tile. It does not need to be bold.

### Default (OKDHS service tiles)

| Cards Service Tile |
| --- |
| ## Benefits<br>Apply for, renew, or manage SNAP, TANF, child care, or energy assistance online.<br>[Benefits](https://okdhslive.org) |

Flat light tiles, left-aligned title, chevron text link; the tile turns brand blue on hover.

### Audience (OHCA)

| Cards Service Tile (audience) | |
| --- | --- |
| ![Benefits applicant](Color_Applicant.png) | ## Benefits Applicant<br>[Apply Now](/ohca/individuals/mysoonercare/apply-for-soonercare-online/eligibility.html) |

Photo-background tiles with a centered, uppercase white title and a white button with a leading chevron; no hover colour change. Type titles in normal/title case; CSS uppercases them.

### Pill (Health)

| Cards Service Tile (pill) | |
| --- | --- |
| ![Immunizations](immunizations.png) | [Immunizations](/health/services/personal-health/immunizations.html) |

Photo cards with 40px rounded corners; the title link sits in a translucent white pill at the bottom and the whole card is clickable. Cards stay on one row: three 352x288 cards across on desktop, 240x224 cards that run to the screen edges and scroll sideways (no visible scrollbar) up to 1024px. They do not overlap the section above. On hover or keyboard focus the card gets a grey drop shadow and the pill turns blue (#0066a6) with white text.

## Supported variations

| Variation | Option class |
| --- | --- |
| Default (OKDHS service tiles) | _(none)_ |
| Audience | `audience` |
| Pill | `pill` |

## Universal Editor fields

N/A (Document Authoring project)

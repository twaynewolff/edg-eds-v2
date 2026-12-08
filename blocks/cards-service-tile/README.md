# cards-service-tile

Custom **cards** block. Purpose: a short row (typically four) of primary entry-point tiles that overlaps the section above on desktop. One block, two variants: the default (OKDHS service tiles) and `audience` (OHCA audience selector).

## Authoring (Document Authoring)

Model: `standalone`

One row per tile. Each row has up to two cells:

| Cell | Content | Default | `audience` |
| --- | --- | --- | --- |
| Image (optional, first cell) | One image only | Optional; shown above the text | **Required**; fills the whole tile as its background photo (use a pre-tinted image) |
| Text | Heading (h2), optional paragraph, one link | h2 title, one-line description, link | h2 title and one link; leave out the description |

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

## Supported variations

| Variation | Option class |
| --- | --- |
| Default (OKDHS service tiles) | _(none)_ |
| Audience | `audience` |

## Universal Editor fields

N/A (Document Authoring project)

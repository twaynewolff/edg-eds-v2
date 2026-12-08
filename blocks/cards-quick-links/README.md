# cards-quick-links

Custom **cards** block. Purpose: a 4-up row of outlined link hubs, each with an icon, a heading, a stacked list of links and one button at the bottom.

## Authoring (Document Authoring)

Model: `standalone`

One row per card, two cells:

| Cell | Content |
| --- | --- |
| Icon | An icon token such as `:user:` (rendered from `/icons/user.svg`) or a single image |
| Text | Heading (h2), one link per paragraph (or a bulleted list of links), then the CTA as a **bold** link |

The last bold (or italic) link becomes the bottom button. An icon token typed before it in the same paragraph (`:user: **[Member Log In](...)**`) is moved inside the button as a leading icon.

| Cards Quick Links | |
| --- | --- |
| :user: | ## SoonerCare<br>[Apply for SoonerCare](...)<br>[Member Toolkit](...)<br>...<br>**[Member Log In](/ohca/individuals/mysoonercare/membership.html)** |

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

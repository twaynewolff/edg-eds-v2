# hero-search

Custom **hero** block. Purpose: a page-top split hero with a heading, a working site-search field, a row of "Popular" chip links and a muted looping video (or image) beside it.

## Authoring (Document Authoring)

Model: `standalone`

Two rows (order does not matter; the block finds each part by its content):

| Row | Content |
| --- | --- |
| Media | A link to an `.mp4` (or `.webm`) file, or one image |
| Text | h1; a link to the search results page whose text is the placeholder; a bold label such as **Popular:** followed by the chip links (in one paragraph, separate paragraphs or a list) |

| Hero Search |
| --- |
| [osdh 720p.mp4](https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/videos/osdh%20720p.mp4) |
| # Public Health is where you are!<br>[What are you looking for?](https://oklahoma.gov/health/search.html)<br>**Popular:** [WIC](/health/services/children-family-health/wic.html) [Shot Records](/health/services/personal-health/immunizations/imm-shot-records.html) |

Behaviour:

- The search link (a link whose path ends in `/search` or `/search.html`) becomes a GET form posting to that URL with the input name `q` and the link text as placeholder and accessible label. Without JavaScript the plain link remains.
- The video link becomes a muted, looping, inline `<video>` that autoplays, with a pause/play button. With `prefers-reduced-motion: reduce` it does not autoplay and shows native controls instead. The media column is shown only above 1200px (single centred column with no video on tablets and phones, as on the source) and the video file is only loaded when it is shown. There is no poster.
- All other links in the text cell (outside headings) become chips; the bold label is kept in front of them.
- The chip row scrolls sideways. Above 1024px the bold label shows, the row has prev/next arrow buttons (shown only when there is more to scroll that way) and fades at the edge that has more chips; on smaller screens the label is hidden and the row is swiped.

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

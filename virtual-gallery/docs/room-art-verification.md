# Opening-room artwork verification

Checked 8 December 2026. This file records the five Van Gogh reproductions hung
in the opening room, the exact files used for them, and their reuse rights.
The rotunda catalogue — the six auctioned works, prices and sourcing — is
documented separately in `docs/catalog-verification.md`.

These five works are display pieces, not catalogue lots. None was sold at the
auctions recorded in the rotunda catalogue, so none carries a sale price. They
are attributed and labelled with title, year, medium, dimensions and collection
only.

## Rights

Vincent van Gogh died in 1890; all five paintings are long out of copyright.
Every image was downloaded from Wikimedia Commons, where the file page and the
machine-readable metadata returned by the Commons API both mark the file
`Public domain`. The images are photographic reproductions from the Google Art
Project (or, for *Sunflowers*, the National Gallery's own photography) with no
additional restrictions asserted on Commons.

Van Gogh's works are reproduced here unmodified apart from scaling. Nothing was
recoloured, retouched or generated; each local file is the exact painting named.

## Files used

| Work | Year | Medium | Dimensions | Collection | Commons file | Local file | Local image |
| --- | --- | --- | --- | --- | --- | --- | --- |
| *The Starry Night* (`De sterrennacht`) | 1889 | Oil on canvas | 73.7 × 92.1 cm | Museum of Modern Art, New York | [File:Vincent van Gogh - Starry Night - Google Art Project.jpg](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg) | `public/artworks/starry-night.jpg` | 1920 × 1483, 1,166,155 B |
| *Sunflowers* (Fifteen Sunflowers) | 1888 | Oil on canvas | 92.1 × 73 cm | The National Gallery, London | [File:Vincent Willem van Gogh 127.jpg](https://commons.wikimedia.org/wiki/File:Vincent_Willem_van_Gogh_127.jpg) | `public/artworks/sunflowers-fifteen.jpg` | 1920 × 2423, 1,703,118 B |
| *The Bedroom* | 1888 | Oil on canvas | 72.4 × 91.3 cm | Van Gogh Museum, Amsterdam | [File:Vincent van Gogh - De slaapkamer - Google Art Project.jpg](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_De_slaapkamer_-_Google_Art_Project.jpg) | `public/artworks/the-bedroom.jpg` | 1920 × 1523, 1,150,257 B |
| *Vase with Irises Against a Yellow Background* | 1890 | Oil on canvas | 92 × 73.5 cm | Van Gogh Museum, Amsterdam | [File:Vincent van Gogh - Irises - Google Art Project.jpg](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Irises_-_Google_Art_Project.jpg) | `public/artworks/irises.jpg` | 1920 × 2431, 2,067,998 B |
| *Wheat Field with Cypresses* | 1889 | Oil on canvas | 73.2 × 93.4 cm | The Metropolitan Museum of Art, New York | [File:Vincent van Gogh - Wheat Field with Cypresses - Google Art Project.jpg](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Wheat_Field_with_Cypresses_-_Google_Art_Project.jpg) | `public/artworks/wheat-field-with-cypresses.jpg` | 1920 × 1510, 1,341,631 B |

## How they are hung

The room is 10.4 m wide and 11.8 m deep. Works hang at eye level with their
centres at 2.05 m:

| Wall | Position | Work |
| --- | --- | --- |
| Left (−x) | 7.1 m from the front wall | *The Starry Night* |
| Left (−x) | 3.6 m from the front wall | *The Bedroom* |
| Right (+x) | 7.1 m from the front wall | *Sunflowers* |
| Right (+x) | 3.6 m from the front wall | *Irises* |
| Back (+z) | Centred | *Wheat Field with Cypresses* |

The display heights in `src/config/roomArt.js` are derived from the real
dimensions so that every canvas keeps its true proportions; the painted image
plane is never stretched.

## What was checked, and what was not

- Checked: Commons file pages exist for all five, the API reports
  `LicenseShortName = Public domain` for each, the local files match the listed
  pixel dimensions, and the works are public domain by the artist's death date.
- Not checked: provenance of the physical paintings beyond the collection
  credited on each file page; no sale history is claimed for these five.
- Deliberately absent: any price field. Display works carry no auction record,
  and no price is shown for them in the gallery.

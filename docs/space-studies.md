# ASCII backgrounds

The homepage uses **Cloud nursery** (`nebula`) exclusively. Desktop renders the
artwork behind the page; mobile keeps the reading surface plain and places the
artwork in the footer, fading beneath the quote. There are no scene pickers or
saved background preferences. Both layouts retain light and dark theme toggles.

## Rendering

`DeepSpaceHomePage` and `MobileFooterArt` share `AsciiCanvas`, under
`src/components/background/experiments/`. The renderer uses Canvas 2D, a cached
glyph atlas, compiled field geometry and reusable buffers. It clears and redraws
only changed glyph cells. The scalar sampler in `__fixtures__` provides numerical
regression coverage and is not imported by application code.

The visible artwork consists of glyphs; the raster image is a local sampling
source. The transparent canvas follows the page theme, with separate dark and
light palettes. The animation runs at 18fps, pauses when the tab is hidden or the
canvas is offscreen, and renders a still frame for reduced motion. No external
image API is used.

Desktop defaults are a 7px glyph size and 80% brightness. Mobile uses finer
3.25px glyphs at full brightness in a 240px footer. The footer begins beneath the
quote with a -92px top margin and leaves 80px plus safe-area clearance above the
contact island.

The field module retains additional scene definitions and reference assets for
rendering tests and earlier studies. Those scenes have no live selection UI and
the homepage does not load their images. The retained scene set is Cloud nursery,
Night archive, Polar jet, Golden vortex and Golden lens. Their animation loops
are authored visual interpretations, not scientific simulations.

## Image sources and credits

- `public/space/cosmic-cliffs.webp` is a 960×556 WebP conversion of the
  [Webb Cosmic Cliffs NIRCam image](https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/).
  Credit: **NASA, ESA, CSA, STScI**. Cloud nursery samples this image and maps it
  to teal and ochre glyphs.
- `public/space/polar-jet-extended.webp` is a modified black-hole illustration
  retained for the Polar jet study. Its source and framing are described in
  [Polar jet source provenance](polar-jet-source-edit.md).
- `public/space/golden-vortex.webp`, `public/space/pastel-lens-gold.webp` and
  `public/space/earth-reference.png` are retained supplied reference images.
  Their original creators and licenses are not established by this repository;
  they are not claimed as original artwork or NASA imagery. They are not used
  by the current homepage.

Earlier procedural studies referenced NASA Goddard's
[black-hole accretion-disk visualization](https://svs.gsfc.nasa.gov/13326/)
(credit: NASA Goddard / Jeremy Schnittman),
[Webb's Phantom Galaxy image](https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_inspects_the_heart_of_the_Phantom_Galaxy),
[Hubble's Omega Centauri image](https://science.nasa.gov/asset/hubble/hubble-acs-image-of-omega-centauri/),
[Cassini's Saturn portraits](https://www.nasa.gov/news-release/nasa-cassini-spacecraft-provides-new-view-of-saturn-and-earth/),
[the 2017 eclipse corona](https://www.nasa.gov/image-article/suns-corona-seen-during-2017-solar-eclipse/)
and [the Helix Nebula composite](https://www.nasa.gov/image-article/helix-nebula/).
These credits describe historical reference material, not additional current
homepage images.

For current verification commands and layout behavior, see
[Site design and verification](site-design.md).

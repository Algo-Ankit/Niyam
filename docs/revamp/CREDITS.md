# Image credits

Every photo or illustration on the site that the project did not draw itself is listed here.
Only CC0 or public domain images are used, each checked on its source page before download,
kept under 180 KB and lazy loaded with its width and height set (the hero sky loads eagerly as
a decorative background). No image shows a real official document, seal or an identifiable
person as its subject. The file list in code is `web/src/components/media/photos.ts`.

| File | Title | Author | Source | License | Used in |
|---|---|---|---|---|---|
| `web/public/images/story/sky-clouds.jpg` | cloud, sky | bartoszjanusz (Flickr) | https://www.flickr.com/photos/68782296@N04/6343968849 | CC0 1.0 Universal (Public Domain Dedication) | Beat 6, behind the boarding pass frame of the recorded answer (`ProofWindow.tsx`) |
| `web/public/images/hero/sky.jpg` | BlueSkyWhiteClouds21 | Raysonho @ Open Grid Scheduler / Grid Engine (Wikimedia Commons) | https://commons.wikimedia.org/wiki/File:BlueSkyWhiteClouds21.jpg | CC0 1.0 Universal (Public Domain Dedication) | Beat 1, the sky behind the hero (`Hero.tsx`, `HERO_SKY`) |
| `web/public/images/story/departures.jpg` | Philadelphia International Airport Terminal A West (interior) | Mx. Granger (Wikimedia Commons) | https://commons.wikimedia.org/wiki/File:Philadelphia_International_Airport_Terminal_A_West_(interior).jpg | CC0 1.0 Universal (Public Domain Dedication) | Story photo `departures` |
| `web/public/images/story/calendar.jpg` | Manual scrollable wooden wall calendar | Amitbalani (Wikimedia Commons) | https://commons.wikimedia.org/wiki/File:Manual_scrollable_wooden_wall_calendar.jpg | CC0 1.0 Universal (Public Domain Dedication) | Story photo `calendar` |
| `web/public/images/story/campus.jpg` | Alexander Hall at Princeton University, NJ | Smallbones (Wikimedia Commons) | https://commons.wikimedia.org/wiki/File:Alexander_Hall_at_Princeton_University,_NJ.jpg | CC0 1.0 Universal (Public Domain Dedication) | Story photo `campus` |
| `web/public/images/story/wing.jpg` | LIR-MIA clouds over Cuba | Cuban Boy (Wikimedia Commons) | https://commons.wikimedia.org/wiki/File:LIR-MIA_clouds_over_Cuba.jpg | CC0 1.0 Universal (Public Domain Dedication) | Story photo `wing` |

Notes:

- `sky-clouds.jpg` is the 1024 x 680 rendition from Flickr, used unchanged (62 KB). The license
  was confirmed on the Flickr photo page, which marks it "CC0 (Public Domain Dedication)".
- The five Wikimedia Commons files were checked on their file pages, which carry the "Creative
  Commons CC0 1.0 Universal Public Domain Dedication" license template, before download.
- Edits (all re-encoded as baseline JPEG with metadata dropped):
  - `hero/sky.jpg`: the 3840px Commons rendition scaled to 2400 x 1590 (72 KB).
  - `departures.jpg`: cropped to the concourse (2126 x 1329 from x 466, y 350 of the 2592 x 1944
    original, which leaves out the seated travelers on the left), scaled to 1600 x 1000 (113 KB).
  - `calendar.jpg`: square crop around the calendar (2766 x 2766 from x 94, y 937 of the
    3000 x 4000 original), scaled to 1200 x 1200 (79 KB).
  - `campus.jpg`: scaled to 1280 x 960 (152 KB); the stonework and branches need the smaller
    size to stay under the size budget at a clean quality.
  - `wing.jpg`: landscape crop of the portrait original (3024 x 2268 from y 567 of
    3024 x 4032), scaled to 1600 x 1200 (76 KB). The wing carries no airline name or flag.

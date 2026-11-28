/**
 * photos: the one list of site photos, so every place that shows one uses the same file, size,
 * alt text and caption. Every file is CC0 from Wikimedia Commons; title, author, source page and
 * license for each are in docs/revamp/CREDITS.md. Where it appears: HERO_SKY behind the hero
 * (Hero.tsx); STORY_PHOTOS in the story beats through <Photo {...STORY_PHOTOS.key} />.
 * Data contract: PhotoAsset. `width` and `height` are the real pixel size of the file, so the
 * frame reserves its space before the image arrives. `caption` is a short plain note shown on
 * the photo; `position` is the CSS object-position used when a layout crops the photo.
 */

export interface PhotoAsset {
  src: string
  width: number
  height: number
  /** Empty only for decorative images. */
  alt: string
  caption?: string
  position?: string
}

/** Soft blue sky with white clouds, masked behind the hero headline. Decorative. */
export const HERO_SKY: PhotoAsset = {
  src: '/images/hero/sky.jpg',
  width: 2400,
  height: 1590,
  alt: '',
}

export const STORY_PHOTOS = {
  departures: {
    src: '/images/story/departures.jpg',
    width: 1600,
    height: 1000,
    alt: 'A long, bright airport concourse with a gate sign and travelers walking toward the far end.',
    caption: 'Many clocks, one trip',
    position: '30% 50%',
  },
  calendar: {
    src: '/images/story/calendar.jpg',
    width: 1200,
    height: 1200,
    alt: 'A round wooden wall calendar showing a weekday, a day number and a month.',
    caption: 'One date starts a clock',
    position: '50% 50%',
  },
  campus: {
    src: '/images/story/campus.jpg',
    width: 1280,
    height: 960,
    alt: 'A stone university hall with a round stained glass window under a clear blue sky.',
    caption: 'Your school has the final word',
    position: '60% 45%',
  },
  wing: {
    src: '/images/story/wing.jpg',
    width: 1600,
    height: 1200,
    alt: 'An airplane wing above a layer of clouds under a deep blue sky.',
    caption: 'Know your dates before you go',
    position: '50% 35%',
  },
} as const satisfies Record<string, PhotoAsset>

export type StoryPhotoKey = keyof typeof STORY_PHOTOS

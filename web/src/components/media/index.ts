/**
 * Media: the public API for site photography. Photo is the framed story photo, useParallax the
 * transform-only scroll drift used by the hero sky, and photos.ts the single list of files with
 * their sizes, alt text and captions (credits in docs/revamp/CREDITS.md).
 */
export { Photo, type PhotoProps } from './Photo'
export { HERO_SKY, STORY_PHOTOS, type PhotoAsset, type StoryPhotoKey } from './photos'
export { useParallax } from './useParallax'

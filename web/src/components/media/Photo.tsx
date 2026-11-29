/**
 * Photo: one framed photograph for the story beats. A rounded 20px frame with a hairline and the
 * card lift holds its space from `width` and `height` before the file arrives (no layout shift),
 * the image is lazy loaded and decoded off the main thread, and it fades and settles from a
 * slight zoom the first time it is both loaded and on screen. An optional caption sits on the
 * photo as a small paper tag with the cobalt day square, like a field on the work record.
 * Under reduced motion it simply appears. If the file fails to load the frame keeps its quiet
 * sky fill and the caption, so the layout never breaks.
 * Where it appears: story beats (placement classes in styles/beats.css), fed by STORY_PHOTOS.
 * Props: `src`, `alt` (empty only when decorative), `width`, `height` (the file's pixel size),
 * `priority` (above the fold: eager, high fetch priority, no reveal), `caption`, `position`
 * (CSS object-position when a layout crops the photo) and `className` for placement.
 */
import { useInView } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import './media.css'

type Load = 'loading' | 'loaded' | 'error'

export interface PhotoProps {
  src: string
  alt: string
  width: number
  height: number
  priority?: boolean
  caption?: string
  position?: string
  className?: string
}

export function Photo({ src, alt, width, height, priority = false, caption, position, className }: PhotoProps) {
  const ref = useRef<HTMLElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const [load, setLoad] = useState<Load>('loading')
  const inView = useInView(ref, { once: true, amount: 0.2, margin: '0px 0px -6% 0px' })

  // A cached file can finish before React attaches onLoad, so check once after mount.
  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) setLoad('loaded')
  }, [src])

  const shown = load === 'loaded' && (priority || inView)
  const frameStyle = { '--photo-ratio': `${width} / ${height}` } as CSSProperties

  return (
    <figure
      ref={ref}
      className={className ? `photo ${className}` : 'photo'}
      data-state={load === 'error' ? 'error' : shown ? 'in' : 'wait'}
      data-priority={priority ? 'true' : undefined}
    >
      <div className="photo-frame" style={frameStyle}>
        <img
          ref={imgRef}
          className="photo-img"
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          style={position ? { objectPosition: position } : undefined}
          onLoad={() => setLoad('loaded')}
          onError={() => setLoad('error')}
        />
      </div>
      {caption && (
        <figcaption className="photo-caption">
          <span className="photo-caption-square" aria-hidden="true" />
          {caption}
        </figcaption>
      )}
    </figure>
  )
}

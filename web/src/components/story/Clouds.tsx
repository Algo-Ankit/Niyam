/**
 * Clouds: a few light vector clouds in the hero margins, behind the paper plane. Story beat 1
 * (Hook): the sky the work record folds up and flies into.
 *
 * Rendered by ScrollPlane inside its fixed layer (wide screens only, never under reduced motion).
 * Each cloud drifts sideways by a slow CSS transform animation (plane.css); ScrollPlane moves the
 * whole group up with the hero through the forwarded ref and adds 'is-off' once the hero has left
 * the screen, which hides the clouds and pauses their drift.
 *
 * Props: { ref } to the group element. No data contract: purely illustrative.
 */
import type { Ref } from 'react'

// Two outlines with flat undersides, in their own viewBoxes; drawn crisp, never blurred.
const SHAPES = {
  wide: {
    box: '0 0 120 48',
    body: 'M14 46C5.5 46 0.5 40.2 2.4 33.6C4.2 27.4 10.6 24 17.2 25.2C18.6 15.6 27.6 9.6 37.4 11.2C43.4 3.4 56.8 1.2 66 7.6C72.4 3.8 83.4 5 88.6 12.6C98.8 10.6 107.8 17.6 107.2 26.8C114.4 27.8 119.2 34.4 117.6 40.6C116.8 44 113.6 46 109.6 46Z',
    fold: 'M24 39.5C40 41.8 58 41.4 76 39.2',
  },
  small: {
    box: '0 0 92 42',
    body: 'M12 40C4.4 40 0.8 33.6 4.6 28.4C7.6 24.4 12.8 23.2 17 25C19 17 27 12.2 35.8 13.8C41.2 6.8 54.6 6 60.6 13.8C68.6 11 77.8 17.2 77 25.2C83.8 25.4 88.8 30.8 87.2 36C86.4 38.6 83.6 40 80.4 40Z',
    fold: 'M20 34.5C32 36.2 46 35.8 58 34',
  },
} as const

// Positions and sizes live in plane.css (.plane-cloud-1 to 4); the shape is chosen here.
const CLOUDS: { id: number; shape: keyof typeof SHAPES; width: number }[] = [
  { id: 1, shape: 'wide', width: 132 },
  { id: 2, shape: 'small', width: 100 },
  { id: 3, shape: 'small', width: 88 },
  { id: 4, shape: 'wide', width: 116 },
]

export function Clouds({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="plane-clouds">
      {CLOUDS.map((cloud) => {
        const shape = SHAPES[cloud.shape]
        const [, , w, h] = shape.box.split(' ').map(Number) as [number, number, number, number]
        return (
          <svg
            key={cloud.id}
            className={`plane-cloud plane-cloud-${cloud.id}`}
            viewBox={shape.box}
            width={cloud.width}
            height={Math.round((cloud.width * h) / w)}
          >
            <path className="plane-cloud-body" d={shape.body} />
            <path className="plane-cloud-fold" d={shape.fold} />
          </svg>
        )
      })}
    </div>
  )
}

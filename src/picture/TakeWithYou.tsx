import { useEffect, useRef, useState } from 'react'
import { Face, type FaceColor } from '../page/Face.tsx'
import type { Wrapped } from '../wrapped/format.ts'
import { drawPicture, PICTURE } from './draw.ts'
import { sharePicture, sharesPictures } from './share.ts'
import './take-with-you.css'

const COLORS: FaceColor[] = ['white', 'yellow', 'green', 'blue', 'red', 'orange']
const FONT = '850 100px "Archivo Variable"'

/** The year as a picture to send to somebody. */
export function TakeWithYou({ wrapped }: { wrapped: Wrapped }) {
  const [color, setColor] = useState<FaceColor>('green')
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    let current = true
    const draw = () => {
      if (current) drawPicture(context, wrapped, color)
    }
    // The letters decide which files of the font are needed.
    const letters = `${wrapped.person.name}${wrapped.competitions.map(({ city }) => city).join('')}`
    // The button works before the font is there, so the picture is drawn with the fallback first.
    draw()
    document.fonts.load(FONT, letters).then(draw, draw)
    return () => {
      current = false
    }
  }, [wrapped, color])

  const share = () => {
    canvas.current?.toBlob((blob) => {
      if (!blob) return
      const name = `${wrapped.person.id}-${wrapped.year}.png`
      void sharePicture(new File([blob], name, { type: blob.type }))
    })
  }

  return (
    <Face color="white" beat={{ value: String(wrapped.year), label: 'your year in one picture' }}>
      <div className="take-with-you">
        <h2>That was your {wrapped.year}</h2>
        <canvas
          ref={canvas}
          className="picture"
          width={PICTURE.width}
          height={PICTURE.height}
          role="img"
          aria-label="Preview of the picture"
        />
        <div className="picture-colors" role="group" aria-label="Colour of the picture">
          {COLORS.map((name) => (
            <button
              key={name}
              type="button"
              className={`face--${name}`}
              aria-label={name[0].toUpperCase() + name.slice(1)}
              aria-pressed={name === color}
              onClick={() => setColor(name)}
            />
          ))}
        </div>
        <button type="button" className="button" onClick={share}>
          {sharesPictures() ? 'Share picture' : 'Save picture'}
        </button>
        <p className="support">
          Enjoyed this? You can <a href="https://github.com/maxidragon/wca-wrapped">leave a star on GitHub</a>{' '}
          or <a href="https://github.com/sponsors/maxidragon">sponsor my work</a>.
        </p>
      </div>
    </Face>
  )
}

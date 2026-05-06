'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * FloatingArrow — a back-navigation arrow that smoothly follows
 * the cursor but only within the dot-canvas / viewport area.
 * It stays outside the auth-card by checking card bounds.
 */
export default function FloatingArrow({ onClick, label = 'Back' }) {
  const [pos, setPos] = useState({ x: 80, y: 80 })
  const [visible, setVisible] = useState(false)
  const [hovered, setHovered] = useState(false)
  const targetRef = useRef({ x: 80, y: 80 })
  const currentRef = useRef({ x: 80, y: 80 })
  const rafRef = useRef(null)
  const cardRef = useRef(null)

  useEffect(() => {
    // Try to find the auth-card element to avoid overlapping it
    cardRef.current = document.querySelector('.auth-card')

    const onMouseMove = (e) => {
      targetRef.current = { x: e.clientX, y: e.clientY }
      if (!visible) setVisible(true)
    }

    const onMouseLeave = () => setVisible(false)

    window.addEventListener('mousemove', onMouseMove)
    document.documentElement.addEventListener('mouseleave', onMouseLeave)

    const ARROW_W = 120
    const ARROW_H = 44
    const MARGIN = 16

    const lerp = (a, b, t) => a + (b - a) * t

    const animate = () => {
      const tx = targetRef.current.x
      const ty = targetRef.current.y

      // Smooth follow
      currentRef.current.x = lerp(currentRef.current.x, tx, 0.1)
      currentRef.current.y = lerp(currentRef.current.y, ty, 0.1)

      let fx = currentRef.current.x - ARROW_W / 2
      let fy = currentRef.current.y - ARROW_H / 2

      // Clamp to viewport with margin
      fx = Math.max(MARGIN, Math.min(window.innerWidth - ARROW_W - MARGIN, fx))
      fy = Math.max(MARGIN, Math.min(window.innerHeight - ARROW_H - MARGIN, fy))

      // Repel from auth-card so the arrow never sits on top of it
      const card = cardRef.current
      if (card) {
        const rect = card.getBoundingClientRect()
        const pad = 12
        const cx1 = rect.left - pad
        const cx2 = rect.right + pad
        const cy1 = rect.top - pad
        const cy2 = rect.bottom + pad

        const arrowCX = fx + ARROW_W / 2
        const arrowCY = fy + ARROW_H / 2

        if (arrowCX > cx1 && arrowCX < cx2 && arrowCY > cy1 && arrowCY < cy2) {
          // Push arrow to the nearest edge outside the card
          const distLeft = arrowCX - cx1
          const distRight = cx2 - arrowCX
          const distTop = arrowCY - cy1
          const distBottom = cy2 - arrowCY

          const minDist = Math.min(distLeft, distRight, distTop, distBottom)
          if (minDist === distLeft) fx = cx1 - ARROW_W - pad
          else if (minDist === distRight) fx = cx2 + pad
          else if (minDist === distTop) fy = cy1 - ARROW_H - pad
          else fy = cy2 + pad

          // Clamp again after repulsion
          fx = Math.max(MARGIN, Math.min(window.innerWidth - ARROW_W - MARGIN, fx))
          fy = Math.max(MARGIN, Math.min(window.innerHeight - ARROW_H - MARGIN, fy))
        }
      }

      setPos({ x: fx, y: fy })
      rafRef.current = requestAnimationFrame(animate)
    }

    rafRef.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      document.documentElement.removeEventListener('mouseleave', onMouseLeave)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={label}
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 18px',
        background: hovered
          ? 'rgba(168, 85, 247, 0.18)'
          : 'rgba(255, 255, 255, 0.06)',
        border: `1px solid ${hovered ? 'rgba(168, 85, 247, 0.5)' : 'rgba(255,255,255,0.12)'}`,
        borderRadius: 10,
        color: hovered ? '#C084FC' : 'rgba(245,240,255,0.75)',
        fontFamily: 'var(--font)',
        fontSize: 13,
        fontWeight: 500,
        cursor: 'pointer',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        boxShadow: hovered
          ? '0 4px 24px rgba(168,85,247,0.25)'
          : '0 2px 12px rgba(0,0,0,0.2)',
        opacity: visible ? 1 : 0,
        transform: `scale(${hovered ? 1.06 : 1})`,
        transition: 'background 0.25s ease, border-color 0.25s ease, color 0.25s ease, opacity 0.3s ease, box-shadow 0.25s ease, transform 0.2s ease',
        pointerEvents: visible ? 'auto' : 'none',
        whiteSpace: 'nowrap',
        userSelect: 'none',
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: 15, height: 15, flexShrink: 0 }}
      >
        <path d="M19 12H5M12 5l-7 7 7 7" />
      </svg>
      {label}
    </button>
  )
}

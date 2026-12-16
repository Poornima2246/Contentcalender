// Tiny hand-drawn accents used sparingly for the journal feel.
export const Squiggle = ({ className = '', color = '#673147' }) => (
  <svg aria-hidden viewBox="0 0 120 10" className={className} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
    <path d="M2 6c8-6 14 6 22 0s14 6 22 0 14 6 22 0 14 6 22 0 14 6 22 0" />
  </svg>
)

export const Sparkle = ({ size = 16, color = '#673147', className = '' }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className={className} fill={color}>
    <path d="M12 2c.6 4.8 2.2 6.4 7 7-4.8.6-6.4 2.2-7 7-.6-4.8-2.2-6.4-7-7 4.8-.6 6.4-2.2 7-7z" />
    <path d="M19 15c.3 2.2 1 2.9 3.2 3.2-2.2.3-2.9 1-3.2 3.2-.3-2.2-1-2.9-3.2-3.2 2.2-.3 2.9-1 3.2-3.2z" opacity=".7" />
  </svg>
)

export const Heart = ({ size = 14, color = '#673147', className = '' }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className={className} fill={color}>
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2 0 3.6 1.1 5.6 3.2C14 6.1 15.600 5 17.600 5 21 5 23.100 8.400 21.600 11.800 19.500 16.400 12 21 12 21z" />
  </svg>
)

export const Star = ({ size = 14, color = '#673147', className = '' }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className={className} fill={color}>
    <path d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7L12 17.300 5.800 21l1.600-7L2 9.300l7.100-.7L12 2z" />
  </svg>
)

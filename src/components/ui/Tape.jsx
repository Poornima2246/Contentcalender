export default function Tape({ className = '', tone = '' }) {
  return <span aria-hidden className={`tape ${tone} ${className}`} />
}

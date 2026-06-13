export default function Logo({ size = 'medium', className = '' }) {
  const sizeClasses = {
    small: 'w-8 h-8',
    medium: 'w-12 h-12',
    large: 'w-16 h-16'
  }

  return (
    <div className={`${sizeClasses[size]} ${className}`}>
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background circle */}
        <circle cx="24" cy="24" r="24" fill="#04111f" stroke="#3882dc" strokeWidth="1"/>

        {/* Laundry basket */}
        <g transform="translate(12, 12)">
          {/* Basket body */}
          <path
            d="M12 4 L20 4 L22 8 L18 12 L6 12 L2 8 Z"
            fill="none"
            stroke="#3882dc"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Basket handle */}
          <path
            d="M8 4 Q12 2 16 4"
            fill="none"
            stroke="#3882dc"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Clothes inside basket */}
          <circle cx="8" cy="8" r="1.5" fill="#85b7eb" opacity="0.7"/>
          <circle cx="14" cy="8" r="1.5" fill="#4a90d9" opacity="0.7"/>
          <circle cx="11" cy="10" r="1" fill="#3882dc" opacity="0.7"/>
        </g>

        {/* Tailoring elements */}
        <g transform="translate(28, 16)">
          {/* Scissors */}
          <path
            d="M2 2 L6 6 M6 2 L2 6"
            stroke="#3882dc"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Thread spool */}
          <circle cx="4" cy="8" r="2" fill="none" stroke="#3882dc" strokeWidth="1"/>
          <circle cx="4" cy="8" r="1" fill="#3882dc"/>
        </g>

        {/* Service text arc */}
        <defs>
          <path id="textcircle" d="M 24,24 m -18,0 a 18,18 0 1,1 36,0 a 18,18 0 1,1 -36,0"/>
        </defs>
        <text fontSize="6" fill="#85b7eb" fontWeight="bold">
          <textPath href="#textcircle" startOffset="25%">
            BULWER TAILOR & LAUNDRY
          </textPath>
        </text>
      </svg>
    </div>
  )
}

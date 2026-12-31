interface HaLeTaMarkProps {
  className?: string;
}

/**
 * Authentic geometric vector monogram emblem of ሀሌታ rendered using
 * exact Noto Sans Ethiopic Bold vector paths inside a walnut-and-gold tile.
 */
export default function HaLeTaMark({className = 'w-9 h-9'}: HaLeTaMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        fill="#39291F"
        stroke="#C5A46D"
        strokeWidth="2.5"
      />
      <g fillRule="evenodd">
        <path
          transform="translate(8.93, 29.5) scale(0.0295)"
          fill="#FFFDF8"
          d="M322 10Q199 10 142 -53Q85 -116 85 -228L85 -714L233 -714L233 -233Q233 -175 254 -144Q275 -113 326 -113Q378 -113 397 -147Q416 -181 416 -234L416 -714L564 -714L564 -226Q564 -157 540 -103.5Q516 -50 462.5 -20Q409 10 322 10Z"
        />
        <path
          transform="translate(28.16, 29.5) scale(0.0295)"
          fill="#E6C994"
          d="M42 0Q50 -183 77.5 -300Q105 -417 159 -480Q213 -543 300 -565L252 -714L406 -714L528 -314L653 -314Q748 -314 794.5 -275Q841 -236 841 -164Q841 -89 781 -44.5Q721 0 594 0L470 0L336 -455Q285 -441 255 -389.5Q225 -338 210 -242.5Q195 -147 187 0L42 0ZM628 -215L558 -215L593 -99L598 -99Q654 -99 674.5 -116.5Q695 -134 695 -163Q695 -186 679.5 -200.5Q664 -215 628 -215Z"
        />
      </g>
      <line
        x1="12"
        y1="33.2"
        x2="52"
        y2="33.2"
        stroke="#C5A46D"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        transform="translate(23.79, 55.2) scale(0.0255)"
        fill="#FFFDF8"
        fillRule="evenodd"
        d="M10 73L49 -102L139 -102Q191 -102 218 -115.5Q245 -129 255.5 -156.5Q266 -184 266 -227L266 -444L171 -444Q152 -400 125 -385.5Q98 -371 69 -371L41 -371L80 -546L266 -546L266 -714L414 -714L414 -546L595 -546L634 -371L606 -371Q577 -371 550 -385.5Q523 -400 504 -444L414 -444L414 -229Q414 -118 351 -59Q288 0 160 0L139 0Q123 37 100 55Q77 73 33 73L10 73Z"
      />
    </svg>
  );
}

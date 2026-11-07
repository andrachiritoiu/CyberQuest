interface CyberBotProps {
  className?: string;
}

/** Original CyberQuest mascot illustration; purely decorative. */
export function CyberBot({ className = "" }: CyberBotProps) {
  return (
    <svg
      viewBox="0 0 240 240"
      role="presentation"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="cq-bot-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="52%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="cq-bot-visor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111b30" />
          <stop offset="100%" stopColor="#050913" />
        </linearGradient>
        <linearGradient id="cq-bot-badge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#fb7185" />
        </linearGradient>
      </defs>

      <circle cx="120" cy="126" r="102" fill="rgba(124,58,237,0.12)" />
      <circle
        cx="120"
        cy="126"
        r="84"
        fill="none"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="2"
        strokeDasharray="3 10"
      />

      <circle cx="196" cy="66" r="6" fill="#fbbf24" opacity="0.95" />
      <circle cx="48" cy="88" r="4" fill="#67e8f9" opacity="0.9" />
      <circle cx="58" cy="186" r="5" fill="#c4b5fd" opacity="0.85" />
      <path
        d="M198 118l3.5 8 8 3.5-8 3.5-3.5 8-3.5-8-8-3.5 8-3.5z"
        fill="#ffffff"
        opacity="0.82"
      />

      <line
        x1="120"
        y1="28"
        x2="120"
        y2="52"
        stroke="#c4b5fd"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="120" cy="24" r="12" fill="url(#cq-bot-badge)" />
      <circle cx="120" cy="24" r="5" fill="#ffffff" opacity="0.85" />

      <circle cx="42" cy="108" r="15" fill="#6d28d9" />
      <circle cx="198" cy="108" r="15" fill="#0e7490" />

      <rect
        x="46"
        y="46"
        width="148"
        height="126"
        rx="42"
        fill="url(#cq-bot-body)"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2"
      />

      <rect
        x="66"
        y="70"
        width="108"
        height="72"
        rx="26"
        fill="url(#cq-bot-visor)"
      />
      <circle cx="96" cy="102" r="10" fill="#67e8f9" />
      <circle cx="144" cy="102" r="10" fill="#67e8f9" />
      <circle cx="98" cy="99" r="3.5" fill="#ffffff" />
      <circle cx="146" cy="99" r="3.5" fill="#ffffff" />
      <path
        d="M104 128c9 7 23 7 32 0"
        stroke="#a5f3fc"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="76" cy="124" r="5" fill="#fb7185" opacity="0.7" />
      <circle cx="164" cy="124" r="5" fill="#fb7185" opacity="0.7" />

      <path
        d="M92 172h56l14 22c2.5 4-0.5 9-5 9H83c-4.5 0-7.5-5-5-9z"
        fill="#4338ca"
      />
      <rect
        x="100"
        y="162"
        width="40"
        height="24"
        rx="10"
        fill="#0e7490"
      />
      <path
        d="M120 166l9 5v7c0 5-4 8.5-9 10-5-1.5-9-5-9-10v-7z"
        fill="url(#cq-bot-badge)"
      />
      <path
        d="M116 173l3 3 5-6"
        stroke="#050913"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

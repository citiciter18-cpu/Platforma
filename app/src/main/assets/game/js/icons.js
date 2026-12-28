/* Dragon Realm Adopt 3D — 100% Custom Hand-Drawn SVG Vector Icons (Zero Emojis) */
window.GameIcons = (function () {
  const ICONS = {
    coin: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="14" fill="#F59E0B" stroke="#FEF08A" stroke-width="2"/>
      <circle cx="16" cy="16" r="10.2" fill="#FBBF24" stroke="#B45309" stroke-width="1.4"/>
      <path d="M16 9l2.1 4.4 4.8.7-3.5 3.3.8 4.8L16 19.9l-4.2 2.3.8-4.8-3.5-3.3 4.8-.7L16 9z" fill="#FFFBEB"/>
    </svg>`,

    gem: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,2 28,12 16,30 4,12" fill="#A855F7" stroke="#F5D0FE" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="16,2 22,12 16,30 10,12" fill="#D946EF"/>
      <polygon points="4,12 10,12 16,2" fill="#E879F9"/>
      <polygon points="28,12 22,12 16,2" fill="#C084FC"/>
      <polygon points="10,12 22,12 16,6" fill="#FAE8FF" opacity="0.65"/>
    </svg>`,

    paw: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="9" cy="12" rx="3.1" ry="4.1" transform="rotate(-18 9 12)" fill="#F472B6" stroke="#FCE7F3" stroke-width="1.2"/>
      <ellipse cx="16" cy="8.5" rx="3.2" ry="4.2" fill="#F472B6" stroke="#FCE7F3" stroke-width="1.2"/>
      <ellipse cx="23" cy="12" rx="3.1" ry="4.1" transform="rotate(18 23 12)" fill="#F472B6" stroke="#FCE7F3" stroke-width="1.2"/>
      <path d="M9.5 21.5c0-3.8 3-6.5 6.5-6.5s6.5 2.7 6.5 6.5c0 2.9-2.2 4.8-4.5 4.8-1 0-1.5-.4-2-.4s-1 .4-2 .4c-2.3 0-4.5-1.9-4.5-4.8z" fill="#EC4899" stroke="#FCE7F3" stroke-width="1.4"/>
    </svg>`,

    crown: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 23L6 9l6 6 4-9 4 9 6-6 2 14H4z" fill="#FBBF24" stroke="#FEF08A" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="5" y="23" width="22" height="4" rx="2" fill="#D97706" stroke="#FEF08A" stroke-width="1.3"/>
      <circle cx="16" cy="17" r="2.2" fill="#E879F9"/>
      <circle cx="10" cy="18.5" r="1.5" fill="#38BDF8"/>
      <circle cx="22" cy="18.5" r="1.5" fill="#38BDF8"/>
    </svg>`,

    play: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 6.5c0-1.5 1.7-2.4 3-1.6l14 9.5c1.1.8 1.1 2.4 0 3.2l-14 9.5c-1.3.8-3-.1-3-1.6v-19z" fill="#FFFFFF" stroke="#F5D0FE" stroke-width="1.6"/>
    </svg>`,

    home: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 15L16 5l12 10" stroke="#BAE6FD" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7 14v12a2 2 0 002 2h14a2 2 0 002-2V14l-9-7.5L7 14z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.5"/>
      <rect x="13" y="18" width="6" height="10" rx="1.5" fill="#1E3A8A"/>
    </svg>`,

    map: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="3,8 11,5 21,9 29,6 29,24 21,27 11,23 3,26" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M11 5v18M21 9v18" stroke="#0369A1" stroke-width="1.6"/>
      <circle cx="16" cy="15" r="3.4" fill="#FDE047" stroke="#92400E" stroke-width="1.3"/>
    </svg>`,

    neon: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,2 20,12 30,16 20,20 16,30 12,20 2,16 12,12" fill="#22D3EE" stroke="#F5D0FE" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="16" cy="16" r="4.5" fill="#E879F9" stroke="#FFFFFF" stroke-width="1.4"/>
    </svg>`,

    shop: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 12l2.5-6h19L28 12v3a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0v-3z" fill="#FB923C" stroke="#FFEDD5" stroke-width="1.5"/>
      <path d="M7 16v10h18V16" fill="#FDE68A" stroke="#FEF3C7" stroke-width="1.5"/>
      <rect x="13" y="19" width="6" height="7" rx="1" fill="#C2410C"/>
    </svg>`,

    egg: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 4C22 4 26 12 26 19.5 26 25.5 21.8 29 16 29S6 25.5 6 19.5C6 12 10 4 16 4z" fill="#C084FC" stroke="#FAE8FF" stroke-width="1.8"/>
      <circle cx="12.5" cy="14" r="2.2" fill="#FDE047"/>
      <circle cx="20" cy="19" r="2.6" fill="#38BDF8"/>
      <circle cx="13" cy="23" r="1.8" fill="#F472B6"/>
    </svg>`,

    potion: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="13" y="3" width="6" height="4" rx="1.5" fill="#D97706"/>
      <rect x="12" y="7" width="8" height="4" rx="1.5" fill="#E0F2FE" stroke="#BAE6FD" stroke-width="1.4"/>
      <circle cx="16" cy="20" r="9.5" fill="#1E293B" stroke="#BAE6FD" stroke-width="2"/>
      <path d="M8.5 20a7.5 7.5 0 0015 0c-2.5-1.5-5 1-7.5 0s-5-1.5-7.5 0z" fill="#E879F9"/>
      <circle cx="13.5" cy="22.5" r="1.4" fill="#FFFFFF" opacity="0.75"/>
    </svg>`,

    quest: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="7" y="4" width="18" height="24" rx="3" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <path d="M11 11h10M11 16h10M11 21h6" stroke="#92400E" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="23" cy="23" r="5" fill="#22C55E" stroke="#DCFCE7" stroke-width="1.4"/>
      <path d="M20.8 23l1.5 1.5 3-3" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    settings: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 4l2.2 2.8 3.5-.7 1 3.4 3.3 1.4-.6 3.5L28 16l-2.6 2.6.6 3.5-3.3 1.4-1 3.4-3.5-.7L16 28l-2.2-2.8-3.5.7-1-3.4-3.3-1.4.6-3.5L4 16l2.6-2.6-.6-3.5 3.3-1.4 1-3.4 3.5.7L16 4z" fill="#94A3B8" stroke="#E2E8F0" stroke-width="1.4"/>
      <circle cx="16" cy="16" r="4.8" fill="#1E293B" stroke="#E2E8F0" stroke-width="1.8"/>
    </svg>`,

    wing: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 24C6 13 13 6 27 5c-2 6-5 9-9 10 4 .5 6.5-.2 8-1.5-2 5-6 7.5-10 8 3 .6 5.2.4 7-.5-3 4-8 6-18 3z" fill="#F5D0FE" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
    </svg>`,

    saddle: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 18c2-6 5-10 10-10 3 0 4 2 6 2s4-2 6-1c0 5-2 8-5 10l2 6h-4l-2-5h-5l-2 5H7l2-7H5z" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="21" cy="11.5" r="1.4" fill="#1E3A8A"/>
    </svg>`,

    boost: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 3L7 17h7l-2 12 13-15h-7l0-11z" fill="#FEF08A" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,

    lock: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 11V8a5 5 0 0110 0v3" stroke="#FDE68A" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="5" y="11" width="14" height="10" rx="2.5" fill="#F59E0B" stroke="#FEF08A" stroke-width="1.5"/>
      <circle cx="12" cy="16" r="1.6" fill="#451A03"/>
    </svg>`,

    close: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 6l12 12M18 6L6 18" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
    </svg>`,

    chevronUp: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 15l7-7 7 7" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    chevronDown: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 9l7 7 7-7" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    swap: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 7h11l-3-3M17 17H6l3 3" stroke="#FDE68A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    castle: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 27V13h4v4h3V9l3-4 3 4v8h3v-4h4v14H6z" fill="#C4B5FD" stroke="#F5F3FF" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M13 27v-6a3 3 0 016 0v6" fill="#4C1D95"/>
    </svg>`,

    trash: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    clover: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="11" r="5" fill="#4ADE80" stroke="#DCFCE7" stroke-width="1.3"/>
      <circle cx="20" cy="11" r="5" fill="#22C55E" stroke="#DCFCE7" stroke-width="1.3"/>
      <circle cx="12" cy="19" r="5" fill="#22C55E" stroke="#DCFCE7" stroke-width="1.3"/>
      <circle cx="20" cy="19" r="5" fill="#4ADE80" stroke="#DCFCE7" stroke-width="1.3"/>
      <path d="M16 18c0 5-2 9-5 11" stroke="#16A34A" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,

    needFood: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 17h20l-2.5 8.5a2 2 0 01-2 1.5H10.5a2 2 0 01-2-1.5L6 17z" fill="#F97316" stroke="#FFEDD5" stroke-width="1.6"/>
      <circle cx="12" cy="13" r="4" fill="#EF4444"/>
      <circle cx="20" cy="13" r="4" fill="#FACC15"/>
      <path d="M15 9c1-3 3-4 5-4" stroke="#4ADE80" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    needWater: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 4C16 4 7 14 7 20a9 9 0 0018 0c0-6-9-16-9-16z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.8"/>
      <path d="M12 20c0 2.4 1.6 4.2 3.8 4.6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    needSleep: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 19.5A8.5 8.5 0 0112.5 7a9.5 9.5 0 1011.5 14.5c-.6-.6-1.3-1.3-2-2z" fill="#FDE047" stroke="#FEF9C3" stroke-width="1.5"/>
      <path d="M20 7h6l-6 6h6" stroke="#C4B5FD" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    needBath: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 17h22v4a6 6 0 01-6 6H11a6 6 0 01-6-6v-4z" fill="#E0F2FE" stroke="#7DD3FC" stroke-width="1.6"/>
      <circle cx="12" cy="11" r="3.5" fill="#BAE6FD" stroke="#FFFFFF" stroke-width="1.2"/>
      <circle cx="20" cy="9" r="4.2" fill="#7DD3FC" stroke="#FFFFFF" stroke-width="1.2"/>
      <circle cx="16" cy="14" r="2.6" fill="#E0F2FE"/>
    </svg>`,

    needSchool: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,5 29,12 16,19 3,12" fill="#6366F1" stroke="#E0E7FF" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M9 16v6c0 2 3.5 4 7 4s7-2 7-4v-6" fill="#4338CA" stroke="#C7D2FE" stroke-width="1.5"/>
      <path d="M27 13v8" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="27" cy="22" r="2" fill="#FBBF24"/>
    </svg>`,

    needPark: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="11" fill="#4ADE80" stroke="#DCFCE7" stroke-width="1.8"/>
      <path d="M8 10c4 3 12 3 16 0M8 22c4-3 12-3 16 0" stroke="#15803D" stroke-width="2" fill="none"/>
      <path d="M16 5v22" stroke="#15803D" stroke-width="2"/>
    </svg>`,

    needHospital: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="5" width="22" height="22" rx="6" fill="#F8FAFC" stroke="#FCA5A5" stroke-width="1.8"/>
      <path d="M16 9v14M9 16h14" stroke="#EF4444" stroke-width="4.2" stroke-linecap="round"/>
    </svg>`,

    badgeR: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="14" cy="14" r="12.5" fill="#EC4899" stroke="#FBCFE8" stroke-width="2"/>
      <path d="M10 20V8h5.2c2.5 0 4 1.3 4 3.5 0 1.6-.9 2.8-2.3 3.2L19.6 20h-3l-2.3-4.8H12.8V20H10zm2.8-7.2h2.2c1 0 1.6-.5 1.6-1.3s-.6-1.3-1.6-1.3h-2.2v2.6z" fill="#FFFFFF"/>
    </svg>`,

    badgeF: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="14" cy="14" r="12.5" fill="#0EA5E9" stroke="#BAE6FD" stroke-width="2"/>
      <path d="M10 20V8h9v2.4h-6.2v2.7h5.4v2.3h-5.4V20H10z" fill="#FFFFFF"/>
    </svg>`,

    badgeN: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="14" cy="14" r="12.5" fill="#10B981" stroke="#A7F3D0" stroke-width="2"/>
      <path d="M9.5 20V8h2.6l5 7.4V8h2.5v12H17l-5-7.4V20H9.5z" fill="#FFFFFF"/>
    </svg>`,

    badgeM: `<svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="megaGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F43F5E"/>
          <stop offset="35%" stop-color="#FACC15"/>
          <stop offset="70%" stop-color="#22D3EE"/>
          <stop offset="100%" stop-color="#C026D3"/>
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="12.5" fill="url(#megaGrad)" stroke="#FFFFFF" stroke-width="2"/>
      <path d="M8 20V8h2.8l3.2 6.2L17.2 8H20v12h-2.5v-7.2L14.8 18h-1.6l-2.7-5.2V20H8z" fill="#FFFFFF"/>
    </svg>`,

    gamepad: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 11h18c3 0 5 2.5 5 6.5 0 4.5-2.5 8.5-5.5 8.5-2 0-3.2-1.5-4.5-3h-8c-1.3 1.5-2.5 3-4.5 3C4.5 26 2 22 2 17.5 2 13.5 4 11 7 11z" fill="#8B5CF6" stroke="#EDE9FE" stroke-width="1.8"/>
      <path d="M9 15v5M6.5 17.5h5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="22" cy="16" r="1.5" fill="#FDE047"/>
      <circle cx="24.5" cy="18.5" r="1.5" fill="#38BDF8"/>
    </svg>`,

    style: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 5a3 3 0 013 3c0 1.4-1 2.4-2.2 2.8L28 19H4l11.2-8.2A2.9 2.9 0 0113 8a3 3 0 013-3z" fill="#F472B6" stroke="#FCE7F3" stroke-width="1.7" stroke-linejoin="round"/>
      <rect x="6" y="19" width="20" height="8" rx="3" fill="#EC4899" stroke="#FCE7F3" stroke-width="1.5"/>
      <circle cx="16" cy="23" r="2" fill="#FDE047"/>
    </svg>`,

    star: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 3l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L16 23l-7.9 4.4 1.7-8.9-6.6-6.2 9-1.1L16 3z" fill="#FDE047" stroke="#FEF9C3" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,

    back: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M15 5l-7 7 7 7" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    globe: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="12" fill="#0284C7" stroke="#BAE6FD" stroke-width="1.8"/>
      <ellipse cx="16" cy="16" rx="6" ry="12" stroke="#E0F2FE" stroke-width="1.6"/>
      <path d="M4.5 16h23M6.5 10.5h19M6.5 21.5h19" stroke="#E0F2FE" stroke-width="1.5"/>
    </svg>`,

    chat: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 7h22a2 2 0 012 2v12a2 2 0 01-2 2H13l-6 5v-5H5a2 2 0 01-2-2V9a2 2 0 012-2z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.7" stroke-linejoin="round"/>
      <circle cx="11" cy="15" r="1.6" fill="#FFFFFF"/>
      <circle cx="16" cy="15" r="1.6" fill="#FFFFFF"/>
      <circle cx="21" cy="15" r="1.6" fill="#FFFFFF"/>
    </svg>`,

    trophy: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 5h14v8a7 7 0 01-14 0V5z" fill="#FACC15" stroke="#FEF9C3" stroke-width="1.7"/>
      <path d="M9 8H5c0 4 2 6 4 6M23 8h4c0 4-2 6-4 6" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>
      <path d="M16 20v5M11 26h10" stroke="#FDE047" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,

    chest: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="8" width="24" height="18" rx="3" fill="#D97706" stroke="#FEF3C7" stroke-width="1.7"/>
      <path d="M4 15h24" stroke="#FDE047" stroke-width="3"/>
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#FEF08A" stroke="#78350F" stroke-width="1.4"/>
    </svg>`,

    bolt: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 3L7 17h8l-2 12 12-15h-8l1-11z" fill="#FDE047" stroke="#FEF9C3" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,

    gorilla: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="7" cy="14" r="3.4" fill="#A16207" stroke="#FEF08A" stroke-width="1.3"/>
      <circle cx="25" cy="14" r="3.4" fill="#A16207" stroke="#FEF08A" stroke-width="1.3"/>
      <path d="M8 14c0-5.4 3.6-9 8-9s8 3.6 8 9v4c0 5-3.4 9-8 9s-8-4-8-9v-4z" fill="#3B2F2F" stroke="#86EFAC" stroke-width="1.6"/>
      <rect x="9.5" y="11" width="13" height="3.2" rx="1.6" fill="#231919"/>
      <ellipse cx="16" cy="20.2" rx="6" ry="4.5" fill="#D6A984"/>
      <circle cx="12.6" cy="15.2" r="1.8" fill="#FFFFFF"/>
      <circle cx="19.4" cy="15.2" r="1.8" fill="#FFFFFF"/>
      <circle cx="12.8" cy="15.2" r="0.9" fill="#0F172A"/>
      <circle cx="19.2" cy="15.2" r="0.9" fill="#0F172A"/>
      <circle cx="14.3" cy="19.4" r="0.85" fill="#3B2F2F"/>
      <circle cx="17.7" cy="19.4" r="0.85" fill="#3B2F2F"/>
      <path d="M13 22.3c1.6 1.2 4.4 1.2 6 0" stroke="#3B2F2F" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,

    climb: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 15V9a2 2 0 014 0v4M12 13V7a2 2 0 014 0v6M16 13V8a2 2 0 014 0v5M20 14v-3a2 2 0 014 0v8c0 5-3.4 8-8 8h-2c-4.4 0-7-2.6-7-7v-5a2 2 0 013-1.7z" fill="#4ADE80" stroke="#DCFCE7" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M16 2v3" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    banana: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M23 6c2 7.5-1.5 16.5-11.5 19.5-3.2 1-6.5.2-7.2-1.4-.5-1.2 1.2-2.2 3.2-2.7 6.5-1.6 11.2-6.8 11.8-13.6.2-1.6 2.8-2.6 3.7-1.8z" fill="#FACC15" stroke="#FEF9C3" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M21 5l2.5-1.5 1 2.2" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    aisik: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="14" fill="#0284C7" stroke="#BAE6FD" stroke-width="2"/>
      <circle cx="16" cy="16" r="10.5" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.4"/>
      <polygon points="16,6 22.5,16 16,26 9.5,16" fill="#E0F2FE" stroke="#0369A1" stroke-width="1.3"/>
      <polygon points="16,9.5 19.5,16 16,22.5 12.5,16" fill="#7DD3FC"/>
      <circle cx="16" cy="16" r="2.2" fill="#FFFFFF"/>
    </svg>`,

    hoverboard: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 18c2-4 7-6 12-6s10 2 12 6c-2 3.5-7 5-12 5S6 21.5 4 18z" fill="#E879F9" stroke="#FFFFFF" stroke-width="1.7"/>
      <ellipse cx="16" cy="17.5" rx="7.5" ry="2.6" fill="#38BDF8"/>
      <path d="M7 23h5M20 23h5" stroke="#00F5FF" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,

    shield: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 3l11 4.5v8.2c0 6.8-4.7 11.4-11 13.3C9.7 27.1 5 22.5 5 15.7V7.5L16 3z" fill="#7C3AED" stroke="#FDE047" stroke-width="2" stroke-linejoin="round"/>
      <path d="M16 9l2.1 4.4 4.7.7-3.4 3.3.8 4.7L16 19.8l-4.2 2.3.8-4.7-3.4-3.3 4.7-.7L16 9z" fill="#FDE047"/>
    </svg>`,

    car: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 17l3.2-6.4A3 3 0 0110.9 9h10.2a3 3 0 012.7 1.6L27 17h1.5a1.5 1.5 0 011.5 1.5V22a2 2 0 01-2 2h-1.6a3.4 3.4 0 01-6.8 0H12.4a3.4 3.4 0 01-6.8 0H4a2 2 0 01-2-2v-3.5A1.5 1.5 0 013.5 17H5z" fill="#F97316" stroke="#FFEDD5" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M9.5 16l1.8-4.2a1.5 1.5 0 011.4-.9h6.6a1.5 1.5 0 011.4.9L22.5 16H9.5z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.2"/>
      <circle cx="9" cy="23.5" r="2.7" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.5"/>
      <circle cx="23" cy="23.5" r="2.7" fill="#0F172A" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="4" y="18.5" width="3" height="2" rx="0.8" fill="#FEF08A"/>
      <rect x="25" y="18.5" width="3" height="2" rx="0.8" fill="#FEF08A"/>
    </svg>`,

    steering: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="12" stroke="#E2E8F0" stroke-width="3.4"/>
      <circle cx="16" cy="16" r="12" stroke="#38BDF8" stroke-width="1.2" stroke-dasharray="6 4"/>
      <path d="M5.5 15h21M16 16v11" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
      <circle cx="16" cy="16" r="3.4" fill="#F97316" stroke="#FFFFFF" stroke-width="1.4"/>
    </svg>`,

    garage: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 13L16 5l13 8v14a1.5 1.5 0 01-1.5 1.5h-23A1.5 1.5 0 013 27V13z" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="7" y="15" width="18" height="13" rx="1.5" fill="#0F172A" stroke="#7DD3FC" stroke-width="1.3"/>
      <path d="M8 19h16M8 23h16" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="16" cy="10.5" r="2" fill="#FACC15"/>
    </svg>`,

    nitro: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 3c3 4.5 7 7.8 7 13.5a7 7 0 11-14 0C9 12.2 11.4 9.3 13.5 7c.2 2.4 1.2 3.8 2.2 4.3C15.5 8.5 15.8 5.4 16 3z" fill="#06B6D4" stroke="#E0F2FE" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M16 14c1.8 2 3.2 3.8 3.2 6.2a3.2 3.2 0 11-6.4 0c0-2.4 1.4-4.2 3.2-6.2z" fill="#FEF08A"/>
    </svg>`,

    camera: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="9" width="24" height="17" rx="3.5" fill="#334155" stroke="#BAE6FD" stroke-width="1.7"/>
      <path d="M11 9l2-3.5h6L21 9" fill="#475569" stroke="#BAE6FD" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="16" cy="17.5" r="5" fill="#0EA5E9" stroke="#E0F2FE" stroke-width="1.6"/>
      <circle cx="16" cy="17.5" r="2.1" fill="#0F172A"/>
    </svg>`,

    copy: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="8" width="11" height="12" rx="2" fill="#0EA5E9" stroke="#E0F2FE" stroke-width="1.7"/>
      <path d="M5 16H4a1 1 0 01-1-1V5a2 2 0 012-2h9a1 1 0 011 1v1" stroke="#BAE6FD" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,

    friends: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="11" r="4.4" fill="#FDE047" stroke="#FEF9C3" stroke-width="1.4"/>
      <path d="M4.5 25c0-4.2 3.3-6.8 7.5-6.8s7.5 2.6 7.5 6.8" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="22.5" cy="12" r="3.4" fill="#F472B6" stroke="#FCE7F3" stroke-width="1.3"/>
      <path d="M18.5 25c.5-3.2 2.4-5.2 5.2-5.2 2.4 0 4.3 1.7 4.8 5.2" fill="#A855F7" stroke="#F5D0FE" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,

    sword: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 4l-3 9-9 9-4-4 9-9 7-5z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M7 18l7 7M5 27l4-4" stroke="#FACC15" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="5.5" cy="26.5" r="2" fill="#FDE047"/>
    </svg>`,

    send: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 11.5L21 4l-6.2 17-3.4-6.4L3 11.5z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M21 4l-9.6 10.6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

    hpPotion: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="12.5" y="2.5" width="7" height="4" rx="1.4" fill="#D97706" stroke="#FEF3C7" stroke-width="1"/>
      <rect x="11.5" y="6.5" width="9" height="4" rx="1.6" fill="#E2E8F0" stroke="#FFFFFF" stroke-width="1.2"/>
      <path d="M12 10.5h8l4.2 5.2A7.5 7.5 0 0125.5 21c0 4.8-4 8.5-9.5 8.5S6.5 25.8 6.5 21a7.5 7.5 0 011.3-5.3L12 10.5z" fill="#1E293B" stroke="#E2E8F0" stroke-width="1.8"/>
      <path d="M8.4 19.5c2.2-1.3 4.8 1.2 7.6 0s5.4-1.3 7.6 0a6.8 6.8 0 01-7.6 8 6.8 6.8 0 01-7.6-8z" fill="#EF4444"/>
      <ellipse cx="12" cy="19" rx="1.8" ry="3.2" transform="rotate(-18 12 19)" fill="#FFFFFF" opacity="0.55"/>
    </svg>`,

    mpPotion: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="12.5" y="2.5" width="7" height="4" rx="1.4" fill="#D97706" stroke="#FEF3C7" stroke-width="1"/>
      <rect x="11.5" y="6.5" width="9" height="4" rx="1.6" fill="#E2E8F0" stroke="#FFFFFF" stroke-width="1.2"/>
      <path d="M12 10.5h8l4.2 5.2A7.5 7.5 0 0125.5 21c0 4.8-4 8.5-9.5 8.5S6.5 25.8 6.5 21a7.5 7.5 0 011.3-5.3L12 10.5z" fill="#1E293B" stroke="#E2E8F0" stroke-width="1.8"/>
      <path d="M8.4 19.5c2.2-1.3 4.8 1.2 7.6 0s5.4-1.3 7.6 0a6.8 6.8 0 01-7.6 8 6.8 6.8 0 01-7.6-8z" fill="#0EA5E9"/>
      <ellipse cx="12" cy="19" rx="1.8" ry="3.2" transform="rotate(-18 12 19)" fill="#FFFFFF" opacity="0.55"/>
    </svg>`,

    heroPortrait: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="44" height="44" rx="10" fill="#0F172A"/>
      <path d="M10 44c1-9 6-14 14-14s13 5 14 14" fill="#1E3A8A" stroke="#38BDF8" stroke-width="2"/>
      <path d="M16 32l8 6 8-6" fill="#0EA5E9" opacity="0.65"/>
      <circle cx="24" cy="21" r="9.5" fill="#FDE1C3"/>
      <path d="M13 20c0-8 5-13 11-13s11 5 11 13c-2-3-5-4-8-3-3-2-7-2-14 3z" fill="#0F172A" stroke="#38BDF8" stroke-width="1.2"/>
      <path d="M12 19l4-8 4 4 4-6 4 6 5-4 3 8" fill="#1E293B"/>
      <rect x="18" y="20" width="3.5" height="3.5" rx="1" fill="#38BDF8"/>
      <rect x="26.5" y="20" width="3.5" height="3.5" rx="1" fill="#38BDF8"/>
    </svg>`,

    whirlwind: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 4c6 0 11 3.5 11 8.5 0 4.2-4 7-9 7-4 0-6.5-2-6.5-4.8 0-2.2 2-3.7 4.2-3.7 1.8 0 3 1 3 2.3" stroke="#E0F2FE" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M6 16c0 6.5 5 11.5 12 11.5 5 0 8.5-2.8 8.5-6.5" stroke="#38BDF8" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M16 3l3 4-3 2-3-2 3-4zM6 17l4-2 1 3-3 2-2-3z" fill="#7DD3FC"/>
      <circle cx="16" cy="16" r="3" fill="#FFFFFF"/>
    </svg>`,

    meteor: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 5L14 17" stroke="#FDE047" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 4L12 14M28 10L18 20" stroke="#F472B6" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="12" cy="20" r="7" fill="#C084FC" stroke="#FFFFFF" stroke-width="1.8"/>
      <circle cx="11" cy="21" r="3.6" fill="#FDE047"/>
    </svg>`,

    helmet: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 18c0-6.5 4.2-11.5 10-11.5S26 11.5 26 18v7l-4-2H10l-4 2v-7z" fill="#64748B" stroke="#E2E8F0" stroke-width="1.8"/>
      <path d="M13 13h6v8l-3 2-3-2v-8z" fill="#0F172A" stroke="#38BDF8" stroke-width="1.2"/>
      <path d="M16 3v5" stroke="#FACC15" stroke-width="3" stroke-linecap="round"/>
    </svg>`,

    armor: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 6l4-2h8l4 2 4 6-4 3v12H8V15l-4-3 4-6z" fill="#2563EB" stroke="#BAE6FD" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M16 9v14M11 14h10" stroke="#FACC15" stroke-width="2" stroke-linecap="round"/>
    </svg>`,

    boots: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 6h8v12l7 3v5H7V6z" fill="#92400E" stroke="#FDE68A" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M8 10h8" stroke="#FACC15" stroke-width="2.2"/>
    </svg>`,

    ring: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="18" r="8.5" stroke="#FACC15" stroke-width="3.6"/>
      <polygon points="16,4 21,9 16,13 11,9" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.4"/>
    </svg>`,

    amulet: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 5c0 6 4 10 8 10s8-4 8-10" stroke="#FACC15" stroke-width="2.2" fill="none"/>
      <polygon points="16,13 23,20 16,28 9,20" fill="#FB7185" stroke="#FCE7F3" stroke-width="1.7"/>
      <circle cx="16" cy="20" r="2.5" fill="#FEF08A"/>
    </svg>`,

    relic: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,3 27,16 16,29 5,16" fill="#0EA5E9" stroke="#E0F2FE" stroke-width="1.8"/>
      <circle cx="16" cy="16" r="4.5" fill="#FDE047"/>
    </svg>`,

    food: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="16" cy="19" rx="11" ry="6.5" fill="#D97706" stroke="#FEF3C7" stroke-width="1.8"/>
      <path d="M8 17c2-5 14-5 16 0" fill="#EF4444" stroke="#FCA5A5" stroke-width="1.4"/>
      <circle cx="13" cy="15" r="2.2" fill="#FACC15"/>
      <circle cx="19" cy="16" r="2.1" fill="#4ADE80"/>
      <path d="M11 8c0-2 2-3 2-5M16 7c0-2 2-3 2-5M21 8c0-2 2-3 2-5" stroke="#FDE68A" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

    enchant: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,3 25,11 22,27 10,27 7,11" fill="#7C3AED" stroke="#F5D0FE" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M12 13l4-4 4 4-4 9-4-9z" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.2"/>
      <circle cx="7" cy="7" r="2" fill="#FACC15"/>
      <circle cx="25" cy="7" r="1.7" fill="#4ADE80"/>
    </svg>`,

    dungeon: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 27V15a11 11 0 0122 0v12H5z" fill="#334155" stroke="#CBD5E1" stroke-width="1.8"/>
      <path d="M10 27V16a6 6 0 0112 0v11H10z" fill="#0F172A" stroke="#4ADE80" stroke-width="1.8"/>
      <circle cx="16" cy="18" r="3" fill="#22C55E"/>
      <path d="M16 12v12M12 18h8" stroke="#86EFAC" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

    destiny: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="12" fill="#1E293B" stroke="#FACC15" stroke-width="2"/>
      <circle cx="16" cy="16" r="4" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.4"/>
      <path d="M16 4v8M16 20v8M4 16h8M20 16h8" stroke="#FACC15" stroke-width="2" stroke-linecap="round"/>
      <circle cx="16" cy="6" r="2.2" fill="#FDE047"/>
      <circle cx="16" cy="26" r="2.2" fill="#FDE047"/>
      <circle cx="6" cy="16" r="2.2" fill="#FDE047"/>
      <circle cx="26" cy="16" r="2.2" fill="#FDE047"/>
    </svg>`,

    pveLeaf: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M19 4C11 4 5 10 5 18c4 1 9-1 12-5 2-3 2-6 2-9z" fill="#22C55E" stroke="#DCFCE7" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M5 19L15 9" stroke="#DCFCE7" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

    pvpSkull: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 3a7.5 7.5 0 00-7.5 7.5c0 2.7 1.4 5 3.5 6.2V19a1.5 1.5 0 001.5 1.5h5A1.5 1.5 0 0016 19v-2.3c2.1-1.2 3.5-3.5 3.5-6.2A7.5 7.5 0 0012 3z" fill="#EF4444" stroke="#FECACA" stroke-width="1.5"/>
      <circle cx="9.2" cy="11" r="1.7" fill="#0F172A"/>
      <circle cx="14.8" cy="11" r="1.7" fill="#0F172A"/>
      <path d="M10.5 18v2.5M13.5 18v2.5" stroke="#0F172A" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,

    cityShield: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2.5L20 6v6c0 5-3.4 8.4-8 9.8-4.6-1.4-8-4.8-8-9.8V6l8-3.5z" fill="#0EA5E9" stroke="#E0F2FE" stroke-width="1.6"/>
      <path d="M9 11l3-3 3 3v4H9v-4z" fill="#FFFFFF"/>
    </svg>`,

    rune: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,3 26,10 23,27 9,27 6,10" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
      <path d="M16 8v15M16 11l5 4-5 4" stroke="#4ADE80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    gift: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="13" width="24" height="15" rx="3" fill="#EC4899" stroke="#FCE7F3" stroke-width="1.6"/>
      <rect x="3" y="9" width="26" height="6" rx="2.2" fill="#F472B6" stroke="#FDF2F8" stroke-width="1.5"/>
      <rect x="13.5" y="9" width="5" height="19" fill="#FDE047"/>
      <rect x="4" y="13" width="24" height="2" fill="#DB2777" opacity="0.55"/>
      <path d="M16 9c-2.5-4.5-7.5-4.8-7.5-1.6C8.5 9.8 13.2 9.4 16 9zm0 0c2.5-4.5 7.5-4.8 7.5-1.6C23.5 9.8 18.8 9.4 16 9z" fill="#FEF08A" stroke="#F59E0B" stroke-width="1.4" stroke-linejoin="round"/>
    </svg>`,

    crosshair: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="10.5" stroke="#38BDF8" stroke-width="2.4"/>
      <circle cx="16" cy="16" r="5" stroke="#E0F2FE" stroke-width="1.6"/>
      <path d="M16 2v6M16 24v6M2 16h6M24 16h6" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="16" cy="16" r="2" fill="#38BDF8"/>
    </svg>`,

    rifle: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 14h6l2-2h11l2 2h7v3h-6l-1 2h-4l-1.2 6h-3.4l.8-6h-3.8l-1.4 3.5H6.5L8 18H2v-4z" fill="#E0F2FE" stroke="#38BDF8" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="12" y="9" width="6" height="2.6" rx="1" fill="#38BDF8"/>
    </svg>`,

    bullet: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 22l10.5-10.5c2.2-2.2 6-4.2 8.5-4.5-.3 2.5-2.3 6.3-4.5 8.5L11 26l-4-4z" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M14.5 14.5l4 4" stroke="#0284C7" stroke-width="2"/>
      <path d="M4.5 24.5l3 3 2.5-2.5-3-3-2.5 2.5z" fill="#38BDF8"/>
    </svg>`,

    grenade: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="13" y="4" width="6" height="4" rx="1.2" fill="#CBD5E1"/>
      <path d="M19 6h4l2 4" stroke="#FACC15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="16" cy="18.5" r="9" fill="#475569" stroke="#E2E8F0" stroke-width="1.6"/>
      <path d="M9 15h14M9 22h14M16 10v17" stroke="#1E293B" stroke-width="1.8"/>
    </svg>`,

    knife: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 5c-4 1-9.5 4.5-13.5 9.5l4.5 4.5C22 15 25.5 9.5 26 5z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M12.5 14.5l-6.5 6.5 4.5 4.5 6.5-6.5" fill="#334155" stroke="#94A3B8" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,

    caseBox: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="10" width="24" height="16" rx="3" fill="#2563EB" stroke="#BAE6FD" stroke-width="1.7"/>
      <path d="M11 10V7a2 2 0 012-2h6a2 2 0 012 2v3" stroke="#BAE6FD" stroke-width="2"/>
      <path d="M4 16h24" stroke="#60A5FA" stroke-width="2.2"/>
      <rect x="13" y="13.5" width="6" height="5" rx="1.2" fill="#FDE047" stroke="#1E3A8A" stroke-width="1.2"/>
    </svg>`,

    skinShirt: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 5l-6 5 3.5 4.5L10 13v14h12V13l2.5 1.5L28 10l-6-5c-1.5 2-4 3-6 3s-4.5-1-6-3z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.7" stroke-linejoin="round"/>
    </svg>`,

    diamondBlue: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="9,5 23,5 29,13 16,28 3,13" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.7" stroke-linejoin="round"/>
      <polygon points="9,5 16,13 23,5" fill="#BAE6FD"/>
      <polygon points="3,13 16,13 16,28" fill="#0284C7"/>
      <polygon points="29,13 16,13 16,28" fill="#0EA5E9"/>
    </svg>`,

    pause: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="4" width="4.5" height="16" rx="1.5" fill="#FFFFFF"/>
      <rect x="13.5" y="4" width="4.5" height="16" rx="1.5" fill="#FFFFFF"/>
    </svg>`,

    reload: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M19 12a7 7 0 11-2.1-5L19 9" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M19 4v5h-5" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    crouch: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="13" cy="6" r="2.5" fill="#FFFFFF"/>
      <path d="M9 12l4-2 3 3M11 14l-3 5M14 14l4 2-2 4" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    exitDoor: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 4H5a1.5 1.5 0 00-1.5 1.5v13A1.5 1.5 0 005 20h5" stroke="#94A3B8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M14 8l5 4-5 4M19 12H9" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    armorVest: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2.5L20 6v6c0 5-3.4 8.2-8 9.6-4.6-1.4-8-4.6-8-9.6V6l8-3.5z" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.6"/>
      <path d="M12 6v11" stroke="#0284C7" stroke-width="2"/>
    </svg>`,

    minecraftCube: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,3 29,10 16,17 3,10" fill="#55B53B" stroke="#0F172A" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="3,10 16,17 16,29 3,22" fill="#8A5A36" stroke="#0F172A" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="29,10 16,17 16,29 29,22" fill="#6F4629" stroke="#0F172A" stroke-width="1.5" stroke-linejoin="round"/>
      <polygon points="3,10 16,17 16,20.5 3,13.5" fill="#469A30"/>
      <polygon points="29,10 16,17 16,20.5 29,13.5" fill="#398226"/>
    </svg>`,

    pickaxe: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="6" y1="26" x2="21" y2="11" stroke="#A1622C" stroke-width="3.6" stroke-linecap="square"/>
      <path d="M9 6 C16 4, 24 8, 26 23 L22 22 C21 12, 16 9, 8 10 Z" fill="#22E6F2" stroke="#0891B2" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`
  };

  function get(name) {
    return ICONS[name] || '';
  }

  function hydrateDom(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-icon]').forEach(el => {
      const svg = ICONS[el.dataset.icon];
      if (svg) el.innerHTML = svg;
    });
  }

  return { get, hydrateDom };
})();

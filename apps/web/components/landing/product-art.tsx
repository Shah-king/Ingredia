export function ProductArt({ kind = "SKINCARE" }: { kind?: string }) {
  return (
    <svg viewBox="0 0 300 240" className="product-art" aria-hidden="true" focusable="false">
      <ellipse cx="151" cy="218" rx="90" ry="12" fill="currentColor" opacity=".08" />
      <path d="M64 82c-28-38-20-61-8-62 21 7 29 34 27 57M230 174c43-19 52-4 36 12-12 11-23 13-38 12" fill="#184C3C" opacity=".8" />
      <path d="M95 42h104l-9 170H104Z" fill="#f7f8f2" stroke="#184C3C" strokeWidth="2" />
      <path d="M95 42h104l-2 23H97Z" fill="#184C3C" />
      <rect x="112" y="87" width="70" height="84" rx="2" fill="#DDF478" />
      <path d="M140 107c-13-13-17-1-10 8l17 17 17-17c7-9 3-21-10-8l-7 7Z" fill="#184C3C" />
      <text x="147" y="151" textAnchor="middle" fill="#184C3C" fontSize="9" fontFamily="sans-serif" fontWeight="700">{kind}</text>
      <path d="M115 185h63m-63 7h43" stroke="#184C3C" opacity=".35" strokeWidth="2" />
      <circle cx="224" cy="70" r="29" fill="#184C3C" />
      <path d="m212 70 8 8 16-17" fill="none" stroke="#DDF478" strokeWidth="3" />
      <path d="M32 131h20m-10-10v20M241 31h12m-6-6v12" stroke="#184C3C" strokeWidth="2" />
    </svg>
  );
}

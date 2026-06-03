// Renders a country flag as an image instead of relying on Unicode flag emoji.
// Windows has no flag glyphs in its emoji font and shows the two regional-indicator
// letters instead (e.g. "ES", "GB"), so emoji flags are invisible there. Images fix that.
//
// The ISO 3166-1 alpha-2 code is derived directly from the emoji's regional-indicator
// codepoints, so the teams data needs no extra fields. Non-ISO flags (England, Scotland,
// Wales — tag sequences, not regional indicators) are mapped explicitly, and anything
// unrecognised falls back to rendering the original emoji.

const SUBDIVISION = {
  '🏴󠁧󠁢󠁥󠁮󠁧󠁿': 'gb-eng',
  '🏴󠁧󠁢󠁳󠁣󠁴󠁿': 'gb-sct',
  '🏴󠁧󠁢󠁷󠁬󠁳󠁿': 'gb-wls',
};

// Convert a two-letter flag emoji (two regional indicators) to its lowercase ISO code.
function emojiToIso(flag) {
  if (!flag) return null;
  const cps = [...flag].map(c => c.codePointAt(0));
  const isRegional = cp => cp >= 0x1f1e6 && cp <= 0x1f1ff;
  if (cps.length === 2 && cps.every(isRegional)) {
    return cps.map(cp => String.fromCharCode(cp - 0x1f1e6 + 97)).join('');
  }
  return null;
}

// `w` picks the flagcdn width bucket (20, 40, 80, 160, 320...). A 2x bucket is used for
// retina. Height stays auto (flags keep flagcdn's 4:3 ratio); style/className control size.
export default function Flag({ flag, name, w = 40, className = '', style }) {
  const iso = SUBDIVISION[flag] || emojiToIso(flag);

  if (!iso) {
    // Unknown flag (or no emoji) — fall back to whatever was passed in.
    return <span className={className} style={style}>{flag}</span>;
  }

  return (
    <img
      src={`https://flagcdn.com/w${w}/${iso}.png`}
      srcSet={`https://flagcdn.com/w${w * 2}/${iso}.png 2x`}
      alt={name ? `${name} flag` : ''}
      className={className}
      style={{ display: 'inline-block', objectFit: 'contain', ...style }}
      loading="lazy"
    />
  );
}

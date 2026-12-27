'use strict';

function scoreSVG(values, key, mode, wrong = []) {
  const ink = 'var(--ink)', muted = 'var(--staff)', error = 'var(--red)';
  const staff = mode !== 1, digits = mode !== 2;
  const height = [139, 42, 106][mode];
  const tonic = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][key];
  const signature = [0, -5, 2, -3, 4, -1, -6, 1, -4, 3, -2, 5][key];
  // Diatonic staff offsets from C4, including the lower octave for A and B.
  const step = [0, 1, 1, 2, 2, 3, 4, 4, -2, -2, -1, -1][key];
  const start = staff ? 46 + 11 * Math.abs(signature) : 5;
  const spacing = (315 - start) / values.length;
  const label = values.map((n, i) => n == null ? '空位' : n + (wrong.includes(i) ? '，错音' : '')).join('、');
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 ${height}" width="100%" style="display:block;height:auto" role="img" aria-label="${tonic}大调，${label}" fill="${ink}" font-family="sans-serif">`;
  if (staff) {
    svg += '<path fill="none" stroke="var(--staff)" stroke-width=".9" d="M2 34H318M2 44H318M2 54H318M2 64H318M2 74H318M318 34V74"/>';
    // Treble clef. Its spiral surrounds G4, on the second line from the bottom.
    svg += '<path d="M20 71C10 67 12 53 23 52C42 50 42 79 22 79C11 79 4 70 4 60C4 41 31 34 25 14C16 18 18 32 20 43L29 87C31 100 16 104 12 94C10 88 16 85 19 88C22 91 19 96 15 95C19 101 29 97 27 87L18 43C15 29 13 16 23 6C24 5 25 6 26 8C36 28 18 42 12 50C1 64 10 77 22 77C38 77 37 55 23 57C16 58 14 66 20 70Z"/>';
    const positions = signature > 0 ? [34, 49, 29, 44, 59] : [54, 39, 59, 44, 64, 49];
    const symbol = signature > 0
      ? '<path stroke="currentColor" stroke-width="1.2" d="M-2.3 -10V12M2.3 -12V10"/><path d="M-4.8 -4L4.8 -7V-4L-4.8 -1ZM-4.8 4L4.8 1V4L-4.8 7Z"/>'
      : '<path fill-rule="evenodd" d="M-3 -16H-1.5V-2C3 -7 8 -1 3 3L-3 7ZM-1.5 4.7C5 -0.1 1.1 -4.6 -1.5 -0.4Z"/>';
    for (let i = 0; i < Math.abs(signature); i++) {
      svg += `<g color="${ink}" transform="translate(${46 + 11 * i} ${positions[i]})">${symbol}</g>`;
    }
  }
  values.forEach((value, i) => {
    const x = (start + (i + 0.5) * spacing).toFixed(2);
    const color = value == null ? muted : wrong.includes(i) ? error : ink;
    svg += `<g transform="translate(${x} 0)" fill="${color}">`;
    if (staff && value != null) {
      const y = 84 - 5 * (step + value - 1);
      const down = y <= 54;
      for (let ledger = 84; ledger <= y; ledger += 10) {
        svg += `<path stroke="${color}" stroke-width="1.15" d="M-10 ${ledger}h20"/>`;
      }
      svg += `<ellipse cy="${y}" rx="6.3" ry="4.45" transform="rotate(-21 0 ${y})"/><path stroke="${color}" stroke-width="1.3" d="M${down ? -5.45 : 5.45} ${y}v${down ? 33 : -33}"/>`;
    } else if (staff) {
      svg += `<rect x="-10" y="41" width="20" height="26" rx="6" fill="var(--bg)" stroke="${muted}" stroke-dasharray="3 2"/><rect x="-4" y="53" width="8" height="2" rx="1"/>`;
    }
    if (digits) {
      const baseline = staff ? 130 : 29;
      svg += value == null
        ? `<rect x="-6" y="${baseline - 9}" width="12" height="2" rx="1"/>`
        : `<text y="${baseline}" font-size="22" font-weight="600" text-anchor="middle">${value}</text>`;
    }
    svg += '</g>';
  });
  return svg + '</svg>';
}

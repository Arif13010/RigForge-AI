import fs from 'fs';
import path from 'path';
import { INITIAL_PRODUCTS } from '../src/data/seedCatalog.ts';

const outDir = path.join(process.cwd(), 'public', 'images', 'parts');
fs.mkdirSync(outDir, { recursive: true });

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getBrandAccent(brand = '', name = '') {
  const b = brand.toLowerCase();
  const n = name.toLowerCase();
  if (n.includes('rog')) return { primary: '#ef4444', secondary: '#fb7185', glow: 'rgba(239,68,68,0.28)' };
  if (n.includes('tuf')) return { primary: '#f59e0b', secondary: '#fbbf24', glow: 'rgba(245,158,11,0.25)' };
  if (n.includes('t-create')) return { primary: '#d97706', secondary: '#f59e0b', glow: 'rgba(217,119,6,0.25)' };
  if (b === 'amd') return { primary: '#f97316', secondary: '#ef4444', glow: 'rgba(249,115,22,0.28)' };
  if (b === 'intel') return { primary: '#38bdf8', secondary: '#2563eb', glow: 'rgba(56,189,248,0.28)' };
  if (b === 'nvidia') return { primary: '#22c55e', secondary: '#10b981', glow: 'rgba(34,197,94,0.28)' };
  if (b === 'corsair') return { primary: '#facc15', secondary: '#38bdf8', glow: 'rgba(250,204,21,0.24)' };
  if (b === 'g.skill') return { primary: '#a855f7', secondary: '#ec4899', glow: 'rgba(168,85,247,0.26)' };
  if (b === 'samsung') return { primary: '#ef4444', secondary: '#f97316', glow: 'rgba(239,68,68,0.24)' };
  if (b === 'crucial') return { primary: '#3b82f6', secondary: '#06b6d4', glow: 'rgba(59,130,246,0.25)' };
  if (b === 'western digital') return { primary: '#f97316', secondary: '#fb923c', glow: 'rgba(249,115,22,0.25)' };
  if (b === 'msi') return { primary: '#e11d48', secondary: '#fb7185', glow: 'rgba(225,29,72,0.25)' };
  if (b === 'gigabyte') return { primary: '#f97316', secondary: '#fbbf24', glow: 'rgba(249,115,22,0.25)' };
  if (b === 'asrock') return { primary: '#94a3b8', secondary: '#38bdf8', glow: 'rgba(148,163,184,0.24)' };
  if (b === 'asus') return { primary: '#60a5fa', secondary: '#93c5fd', glow: 'rgba(96,165,250,0.24)' };
  if (b === 'seasonic') return { primary: '#eab308', secondary: '#facc15', glow: 'rgba(234,179,8,0.24)' };
  if (b === 'nzxt') return { primary: '#a855f7', secondary: '#38bdf8', glow: 'rgba(168,85,247,0.24)' };
  if (b === 'fractal design') return { primary: '#d97706', secondary: '#a16207', glow: 'rgba(217,119,6,0.24)' };
  if (b === 'arctic') return { primary: '#38bdf8', secondary: '#0ea5e9', glow: 'rgba(56,189,248,0.24)' };
  return { primary: '#10b981', secondary: '#38bdf8', glow: 'rgba(16,185,129,0.24)' };
}

function shortModel(p) {
  return p.name
    .replace(new RegExp(`^${p.brand}\\s*`, 'i'), '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

function renderCpu(p, a) {
  const isAmd = p.brand === 'AMD';
  const isAm5 = p.socket === 'AM5';
  const model = shortModel(p).replace(/Ryzen\s+/i, 'RYZEN ').replace(/Core\s+/i, 'CORE ');
  return `
    <!-- CPU PCB Substrate -->
    <rect x="200" y="55" width="240" height="240" rx="16" fill="#0d4a3a" stroke="#1e293b" stroke-width="2"/>
    <rect x="206" y="61" width="228" height="228" rx="12" fill="#0f5c48" stroke="${a.primary}" stroke-opacity="0.45" stroke-width="1.2"/>
    <!-- Gold corner pins / pads -->
    <polygon points="212,282 224,282 212,270" fill="#facc15"/>
    <circle cx="422" cy="73" r="4" fill="#d4af37"/>
    <circle cx="422" cy="277" r="4" fill="#d4af37"/>
    <!-- SMDs around substrate -->
    <g fill="#cbd5e1" opacity="0.65">
      <rect x="220" y="72" width="12" height="5" rx="1"/><rect x="242" y="72" width="12" height="5" rx="1"/>
      <rect x="386" y="72" width="12" height="5" rx="1"/><rect x="220" y="274" width="12" height="5" rx="1"/>
      <rect x="386" y="274" width="12" height="5" rx="1"/>
    </g>
    <!-- Heat Spreader (IHS) -->
    ${isAmd && isAm5 ? `
      <rect x="234" y="89" width="172" height="172" rx="18" fill="url(#metalGrad)" stroke="#e2e8f0" stroke-opacity="0.5" stroke-width="1.5"/>
      <rect x="248" y="103" width="144" height="144" rx="10" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="14 8"/>
    ` : `
      <rect x="232" y="86" width="176" height="178" rx="14" fill="url(#metalGrad)" stroke="#e2e8f0" stroke-opacity="0.5" stroke-width="1.5"/>
      <rect x="244" y="98" width="152" height="154" rx="8" fill="none" stroke="${a.primary}" stroke-opacity="0.35" stroke-width="1.2"/>
    `}
    <text x="320" y="148" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" letter-spacing="3" fill="${a.primary}">${esc(p.brand.toUpperCase())}</text>
    <text x="320" y="180" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="800" fill="#f8fafc">${esc(model.slice(0, 16))}</text>
    <text x="320" y="206" text-anchor="middle" font-family="monospace" font-size="12" fill="#94a3b8">${esc(p.socket)} · ${p.cores}C/${p.threads}T</text>
    <rect x="284" y="222" width="72" height="4" rx="2" fill="${a.primary}" opacity="0.85"/>
  `;
}

function renderMotherboard(p, a) {
  const isItx = p.formFactor === 'ITX';
  const isMatx = p.formFactor === 'mATX';
  const w = isItx ? 195 : isMatx ? 220 : 235;
  const h = isItx ? 195 : isMatx ? 240 : 275;
  const x = Math.round(320 - w / 2);
  const y = Math.round(175 - h / 2);
  const model = shortModel(p);
  return `
    <!-- PCB -->
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="6" fill="#111827" stroke="${a.primary}" stroke-opacity="0.3" stroke-width="1"/>
    <!-- IO Shield & VRM Heatsinks -->
    <rect x="${x + 12}" y="${y + 14}" width="26" height="82" rx="4" fill="url(#metalGrad)" stroke="${a.primary}" stroke-opacity="0.5"/>
    <rect x="${x + 46}" y="${y + 14}" width="72" height="20" rx="4" fill="#1e293b" stroke="${a.primary}" stroke-opacity="0.4"/>
    <!-- CPU Socket -->
    <rect x="${x + 56}" y="${y + 48}" width="64" height="64" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
    <rect x="${x + 65}" y="${y + 57}" width="46" height="46" rx="4" fill="#0f172a" stroke="${a.primary}" stroke-width="1.2"/>
    <text x="${x + 88}" y="${y + 84}" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="${a.primary}">${esc(p.socket)}</text>
    <!-- DIMM Slots -->
    ${Array.from({ length: p.maxRamSlots === 2 ? 2 : 4 }).map((_, i) =>
      `<rect x="${x + 136 + i * 11}" y="${y + 38}" width="6" height="84" rx="2" fill="${i % 2 === 0 ? a.primary : '#334155'}" opacity="0.85"/>`
    ).join('')}
    <!-- M.2 Heatsink -->
    <rect x="${x + 52}" y="${y + 126}" width="78" height="16" rx="3" fill="url(#metalGrad)"/>
    <line x1="${x + 58}" y1="${y + 134}" x2="${x + 122}" y2="${y + 134}" stroke="${a.primary}" stroke-width="1.5"/>
    <!-- PCIe x16 Slot -->
    <rect x="${x + 28}" y="${y + 154}" width="${w - 64}" height="8" rx="2" fill="#94a3b8"/>
    <rect x="${x + 31}" y="${y + 156}" width="${w - 70}" height="4" rx="1" fill="#020617"/>
    ${!isItx ? `<rect x="${x + 28}" y="${y + 176}" width="${w - 88}" height="7" rx="2" fill="#334155"/>` : ''}
    <!-- Chipset Heatsink -->
    <rect x="${x + w - 74}" y="${y + h - 70}" width="56" height="50" rx="6" fill="#1e293b" stroke="${a.primary}" stroke-width="1.5"/>
    <text x="${x + w - 46}" y="${y + h - 42}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="700" fill="#f8fafc">${esc(p.chipset)}</text>
    <text x="${x + 28}" y="${y + h - 18}" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#cbd5e1">${esc(model.slice(0, 20))}</text>
  `;
}

function renderRam(p, a) {
  const isRgb = p.name.toLowerCase().includes('rgb') || p.name.toLowerCase().includes('trident') || p.name.toLowerCase().includes('dominator');
  const model = shortModel(p);
  return `
    ${[0, 1].map((idx) => {
      const y = idx === 0 ? 88 : 182;
      return `
        <!-- Stick ${idx + 1} -->
        <rect x="112" y="${y}" width="416" height="64" rx="8" fill="#18181b" stroke="#3f3f46" stroke-width="1.5"/>
        <!-- RGB or Top Bar -->
        ${isRgb ? `
          <rect x="122" y="${y + 4}" width="396" height="10" rx="5" fill="url(#rgbGrad)"/>
        ` : `
          <rect x="122" y="${y + 5}" width="396" height="7" rx="3" fill="${a.primary}" opacity="0.85"/>
        `}
        <!-- Heatspreader fins -->
        <polygon points="128,${y + 18} 512,${y + 18} 502,${y + 54} 138,${y + 54}" fill="#27272a" stroke="#52525b" stroke-width="1"/>
        <text x="320" y="${y + 41}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="1.5" fill="#f4f4f5">${esc(p.brand.toUpperCase())} · ${p.ramType} ${p.speedMhz}MHz</text>
        <!-- Gold contact pins -->
        <rect x="136" y="${y + 56}" width="160" height="8" rx="1" fill="#eab308"/>
        <rect x="306" y="${y + 56}" width="198" height="8" rx="1" fill="#eab308"/>
      `;
    }).join('')}
    <text x="320" y="294" text-anchor="middle" font-family="monospace" font-size="12" fill="${a.primary}">${esc(model)} (${p.capacityGb}GB)</text>
  `;
}

function renderGpu(p, a) {
  const isTriple = p.lengthMm >= 290;
  const fanPositions = isTriple ? [190, 310, 430] : [235, 385];
  const model = shortModel(p).replace(/GeForce\s+/i, '').replace(/Radeon\s+/i, '');
  return `
    <!-- Backplate & Shroud -->
    <rect x="96" y="96" width="448" height="148" rx="16" fill="#141820" stroke="#334155" stroke-width="2"/>
    <rect x="106" y="106" width="428" height="128" rx="12" fill="#0b0f17" stroke="${a.primary}" stroke-opacity="0.45" stroke-width="1.2"/>
    <!-- Top Accent Strip -->
    <rect x="134" y="102" width="220" height="5" rx="2.5" fill="${a.primary}"/>
    <!-- PCIe Finger -->
    <rect x="144" y="244" width="150" height="10" rx="2" fill="#eab308"/>
    <!-- IO Bracket -->
    <rect x="86" y="104" width="10" height="136" rx="3" fill="#94a3b8"/>
    <!-- Fans -->
    ${fanPositions.map((cx) => `
      <circle cx="${cx}" cy="170" r="46" fill="#111827" stroke="#334155" stroke-width="2"/>
      <circle cx="${cx}" cy="170" r="41" fill="none" stroke="${a.primary}" stroke-opacity="0.35" stroke-width="1.5"/>
      ${[0, 60, 120, 180, 240, 300].map((deg) =>
        `<path d="M ${cx} 170 Q ${cx + 16} 145 ${cx + 34} 165" stroke="#475569" stroke-width="6" stroke-linecap="round" fill="none" transform="rotate(${deg} ${cx} 170)"/>`
      ).join('')}
      <circle cx="${cx}" cy="170" r="13" fill="#1e293b" stroke="${a.primary}" stroke-width="1.5"/>
    `).join('')}
    <text x="320" y="286" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#f8fafc">${esc(model)}</text>
    <text x="320" y="308" text-anchor="middle" font-family="monospace" font-size="12" fill="${a.primary}">${p.vramGb}GB VRAM · ${p.tdpWatts}W TDP</text>
  `;
}

function renderStorage(p, a) {
  const model = shortModel(p);
  return `
    <!-- M.2 2280 Stick -->
    <rect x="108" y="124" width="424" height="96" rx="8" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <!-- M-Key Gold Connector -->
    <rect x="100" y="136" width="14" height="50" rx="2" fill="#eab308"/>
    <rect x="100" y="194" width="14" height="14" rx="2" fill="#eab308"/>
    <!-- Rear mounting notch -->
    <circle cx="526" cy="172" r="8" fill="#050508" stroke="#475569" stroke-width="1.5"/>
    <!-- Controller + NAND Flash + Label -->
    <rect x="134" y="136" width="66" height="72" rx="6" fill="#1e293b" stroke="#475569"/>
    <rect x="212" y="134" width="296" height="76" rx="6" fill="#111827" stroke="${a.primary}" stroke-width="1.5"/>
    <rect x="212" y="134" width="10" height="76" rx="2" fill="${a.primary}"/>
    <text x="236" y="164" font-family="system-ui, sans-serif" font-size="16" font-weight="800" fill="#f8fafc">${esc(p.brand.toUpperCase())}</text>
    <text x="236" y="186" font-family="monospace" font-size="13" font-weight="700" fill="${a.primary}">${esc(model.slice(0, 22))}</text>
    <text x="236" y="203" font-family="monospace" font-size="11" fill="#94a3b8">${p.capacityGb >= 1000 ? `${p.capacityGb / 1000}TB` : `${p.capacityGb}GB`} · ${esc(p.interface)} · ${p.readSpeedMbps} MB/s</text>
    <text x="320" y="268" text-anchor="middle" font-family="monospace" font-size="12" fill="#94a3b8">M.2 2280 NVMe Solid State Drive</text>
  `;
}

function renderPsu(p, a) {
  const model = shortModel(p);
  return `
    <!-- PSU Chassis -->
    <rect x="148" y="72" width="344" height="196" rx="14" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    <rect x="160" y="84" width="320" height="172" rx="10" fill="#09090b" stroke="${a.primary}" stroke-opacity="0.35" stroke-width="1.2"/>
    <!-- Side Fan Grille -->
    <circle cx="255" cy="170" r="66" fill="#111116" stroke="#27272a" stroke-width="2"/>
    <circle cx="255" cy="170" r="52" fill="none" stroke="#3f3f46" stroke-width="1.5"/>
    <circle cx="255" cy="170" r="36" fill="none" stroke="#3f3f46" stroke-width="1.5"/>
    <circle cx="255" cy="170" r="18" fill="#18181b" stroke="${a.primary}" stroke-width="1.5"/>
    <!-- Modular Connectors / Label -->
    <rect x="348" y="102" width="114" height="58" rx="8" fill="#18181b" stroke="${a.primary}" stroke-width="1.5"/>
    <text x="405" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="800" fill="#f8fafc">${p.wattage}W</text>
    <text x="405" y="148" text-anchor="middle" font-family="monospace" font-size="11" fill="${a.primary}">${esc(p.efficiencyRating)}</text>
    ${p.modular ? `
      <g fill="#27272a" stroke="#52525b" stroke-width="1">
        <rect x="348" y="176" width="52" height="22" rx="3"/>
        <rect x="408" y="176" width="52" height="22" rx="3"/>
        <rect x="348" y="206" width="34" height="22" rx="3"/>
        <rect x="388" y="206" width="34" height="22" rx="3"/>
        <rect x="428" y="206" width="34" height="22" rx="3"/>
      </g>
    ` : `
      <rect x="348" y="182" width="114" height="36" rx="6" fill="#18181b" stroke="#3f3f46"/>
      <text x="405" y="204" text-anchor="middle" font-family="monospace" font-size="11" fill="#94a3b8">NON-MODULAR</text>
    `}
    <text x="320" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#e2e8f0">${esc(model)}</text>
  `;
}

function renderCase(p, a) {
  const isNorth = p.name.toLowerCase().includes('north');
  const model = shortModel(p);
  return `
    <!-- Chassis -->
    <rect x="216" y="48" width="208" height="244" rx="14" fill="#111827" stroke="#334155" stroke-width="2"/>
    <!-- Tempered Glass Window -->
    <rect x="232" y="66" width="132" height="196" rx="8" fill="#090d16" stroke="${a.primary}" stroke-opacity="0.4" stroke-width="1.5"/>
    <!-- Internal Silhouette (GPU + Cooler + Fans) -->
    <rect x="252" y="96" width="44" height="44" rx="8" fill="#1e293b" stroke="${a.primary}" stroke-opacity="0.5"/>
    <rect x="248" y="164" width="94" height="20" rx="4" fill="#1e293b" stroke="#64748b"/>
    <rect x="232" y="216" width="132" height="46" rx="4" fill="#18181b"/>
    <!-- Front Panel -->
    ${isNorth ? `
      ${Array.from({ length: 8 }).map((_, i) =>
        `<rect x="${374 + i * 5}" y="66" width="3" height="196" rx="1" fill="#b45309"/>`
      ).join('')}
    ` : `
      <rect x="372" y="66" width="38" height="196" rx="6" fill="#1e293b"/>
      ${[96, 154, 212].map((cy) =>
        `<circle cx="391" cy="${cy}" r="16" fill="#090d16" stroke="${a.primary}" stroke-opacity="0.7" stroke-width="1.5"/>`
      ).join('')}
    `}
    <!-- Feet -->
    <rect x="228" y="292" width="32" height="8" rx="3" fill="#334155"/>
    <rect x="380" y="292" width="32" height="8" rx="3" fill="#334155"/>
    <text x="320" y="325" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#f8fafc">${esc(model)}</text>
  `;
}

function renderCooler(p, a) {
  const isAir = p.coolerType === 'Air';
  const model = shortModel(p);
  if (isAir) {
    return `
      <!-- Dual-Tower Air Cooler -->
      <rect x="200" y="70" width="84" height="186" rx="6" fill="url(#metalGrad)" stroke="#64748b" stroke-width="1.5"/>
      <rect x="304" y="70" width="84" height="186" rx="6" fill="url(#metalGrad)" stroke="#64748b" stroke-width="1.5"/>
      ${Array.from({ length: 12 }).map((_, i) =>
        `<line x1="202" y1="${84 + i * 14}" x2="386" y2="${84 + i * 14}" stroke="#0f172a" stroke-opacity="0.45" stroke-width="2"/>`
      ).join('')}
      <!-- Center & Front Fans -->
      <rect x="390" y="84" width="38" height="164" rx="6" fill="#18181b" stroke="${a.primary}" stroke-width="1.5"/>
      <!-- Copper Heatpipes & Coldplate -->
      <rect x="266" y="256" width="60" height="16" rx="4" fill="#d97706"/>
      <text x="320" y="306" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#f8fafc">${esc(model)}</text>
    `;
  }
  const fans = p.heightOrRadiatorMm >= 360 ? [185, 290, 395] : [235, 345];
  return `
    <!-- AIO Radiator -->
    <rect x="130" y="58" width="330" height="82" rx="10" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    ${fans.map((cx) => `
      <circle cx="${cx}" cy="99" r="32" fill="#09090b" stroke="${a.primary}" stroke-width="1.5"/>
      <circle cx="${cx}" cy="99" r="10" fill="#1e293b"/>
    `).join('')}
    <!-- Braided Tubes -->
    <path d="M 438 140 C 460 190, 410 225, 360 225" stroke="#27272a" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M 418 140 C 438 182, 395 210, 355 210" stroke="#3f3f46" stroke-width="10" fill="none" stroke-linecap="round"/>
    <!-- Pump Block -->
    <circle cx="315" cy="222" r="44" fill="#111827" stroke="${a.primary}" stroke-width="2.5"/>
    <circle cx="315" cy="222" r="30" fill="#050508" stroke="${a.secondary}" stroke-width="1.5"/>
    <text x="315" y="226" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="${a.primary}">${p.heightOrRadiatorMm}mm</text>
    <text x="320" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#f8fafc">${esc(model)}</text>
  `;
}

function generateSvg(product) {
  const accent = getBrandAccent(product.brand, product.name);
  let body = '';
  switch (product.category) {
    case 'cpu': body = renderCpu(product, accent); break;
    case 'motherboard': body = renderMotherboard(product, accent); break;
    case 'ram': body = renderRam(product, accent); break;
    case 'gpu': body = renderGpu(product, accent); break;
    case 'storage': body = renderStorage(product, accent); break;
    case 'psu': body = renderPsu(product, accent); break;
    case 'case': body = renderCase(product, accent); break;
    case 'cooler': body = renderCooler(product, accent); break;
    default: body = renderCpu(product, accent);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="46%" r="60%">
      <stop offset="0%" stop-color="${accent.glow}"/>
      <stop offset="65%" stop-color="#0b0d14" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#06070b"/>
    </radialGradient>
    <linearGradient id="metalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#94a3b8"/>
      <stop offset="50%" stop-color="#475569"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="rgbGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="50%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#ec4899"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bgGlow)"/>
  <g opacity="0.1" stroke="#ffffff" stroke-width="0.6">
    <line x1="0" y1="90" x2="640" y2="90"/><line x1="0" y1="180" x2="640" y2="180"/><line x1="0" y1="270" x2="640" y2="270"/>
    <line x1="160" y1="0" x2="160" y2="360"/><line x1="320" y1="0" x2="320" y2="360"/><line x1="480" y1="0" x2="480" y2="360"/>
  </g>
  ${body}
</svg>
`;
}

for (const product of INITIAL_PRODUCTS) {
  const filePath = path.join(outDir, `${product.id}.svg`);
  fs.writeFileSync(filePath, generateSvg(product), 'utf-8');
}

const catalogPath = path.join(process.cwd(), 'data', 'catalog.json');
if (fs.existsSync(catalogPath)) {
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')).map((item) => ({
    ...item,
    imageUrl: `/images/parts/${item.id}.svg`,
  }));
  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf-8');
  console.log(`Updated ${catalog.length} imageUrls in data/catalog.json`);
}

const seedPath = path.join(process.cwd(), 'src', 'data', 'seedCatalog.ts');
if (fs.existsSync(seedPath)) {
  let seedContent = fs.readFileSync(seedPath, 'utf-8');
  seedContent = seedContent.replace(
    /(id:\s*'([^']+)'[\s\S]*?imageUrl:\s*)'[^']*'/g,
    (_, prefix, id) => `${prefix}'/images/parts/${id}.svg'`
  );
  fs.writeFileSync(seedPath, seedContent, 'utf-8');
  const count = (seedContent.match(/\/images\/parts\/[^']+\.svg/g) || []).length;
  console.log(`Updated ${count} imageUrls in src/data/seedCatalog.ts`);
}

console.log(`Generated ${INITIAL_PRODUCTS.length} product SVGs in ${outDir}`);

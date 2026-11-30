export interface GlossaryItem {
  term: string;
  shortDef: string;
  longDef: string;
}

export const GLOSSARY: Record<string, GlossaryItem> = {
  socket: {
    term: 'Socket',
    shortDef: 'The physical slot on the motherboard where the CPU fits.',
    longDef: 'CPU sockets (like AM5 or LGA1700) determine physical and electrical compatibility between your CPU and motherboard. They must match exactly.',
  },
  tdp: {
    term: 'TDP (Thermal Design Power)',
    shortDef: 'The max heat a component generates, measured in Watts.',
    longDef: 'TDP indicates how much heat a component creates under load, which tells you how much cooling capacity and power supply wattage you need.',
  },
  vram: {
    term: 'VRAM (Video RAM)',
    shortDef: 'Dedicated high-speed memory built into your graphics card.',
    longDef: 'VRAM holds textures, 3D models, and display framebuffers. Higher VRAM (e.g. 12GB+) is required for modern 1440p and 4K gaming or 3D rendering.',
  },
  formfactor: {
    term: 'Form Factor',
    shortDef: 'The physical size and layout of parts like motherboards and cases.',
    longDef: 'Common sizes are ATX (standard full size), mATX (compact micro-ATX), and ITX (ultra-small mini-ITX). Cases must support your chosen motherboard size.',
  },
  chipset: {
    term: 'Chipset',
    shortDef: 'The motherboard silicon controller that manages data flows.',
    longDef: 'Chipsets (like B650 or Z790) dictate feature sets such as overclocking, PCIe line speeds, USB port counts, and Wi-Fi capability.',
  },
  ddr4ddr5: {
    term: 'DDR4 vs DDR5',
    shortDef: 'The generation of system memory (RAM).',
    longDef: 'DDR5 is faster and higher bandwidth than DDR4. Motherboards are designed physically and electronically for either DDR4 or DDR5, never both.',
  },
  nvme: {
    term: 'NVMe SSD',
    shortDef: 'Ultra-fast solid state drive that plugs directly into an M.2 slot.',
    longDef: 'NVMe drives transfer data directly via PCIe lanes at speeds up to 7000+ MB/s, vastly outperforming older SATA SSDs and mechanical hard drives.',
  },
  modularpsu: {
    term: 'Modular PSU',
    shortDef: 'Power supply where you only plug in cables you actually need.',
    longDef: 'Fully modular PSUs reduce internal cable clutter inside your PC case, improving airflow and making assembly much easier for beginners.',
  },
  efficiencyrating: {
    term: '80+ Efficiency Rating',
    shortDef: 'Certification for how efficiently a power supply converts outlet AC to PC DC power.',
    longDef: 'Ratings range from 80+ Bronze to Gold, Platinum, and Titanium. Higher efficiency produces less waste heat and saves electricity.',
  },
  aio: {
    term: 'AIO Liquid Cooler',
    shortDef: 'All-In-One closed loop liquid cooler with a radiator and fans.',
    longDef: 'AIOs use liquid coolant pumped through a radiator (e.g. 240mm or 360mm) mounted to the case to keep high-powered CPUs cool and quiet.',
  },
  pcie: {
    term: 'PCIe (Peripheral Component Interconnect Express)',
    shortDef: 'High-speed expansion slots used for graphics cards and SSDs.',
    longDef: 'PCIe versions (e.g. 4.0 and 5.0) double bandwidth with each generation, enabling faster graphics throughput and drive speeds.',
  },
  refreshrate: {
    term: 'Refresh Rate (Hz)',
    shortDef: 'How many times per second a monitor updates its display image.',
    longDef: 'Standard monitors are 60Hz. Gaming monitors offer 1440p at 144Hz-240Hz+ for buttery smooth movement in competitive games.',
  },
};

import { CategoryType } from '../types';

export interface StarterBuildGuide {
  id: string;
  title: string;
  badge: string;
  tagline: string;
  targetResolution: string;
  accentColor: string;
  useCases: string[];
  selections: Record<CategoryType, string>;
}

export const STARTER_BUILD_GUIDES: StarterBuildGuide[] = [
  {
    id: 'esports-1080p',
    title: 'Value 1080p Esports Rig',
    badge: 'Best Value',
    tagline: 'High-FPS 1080p gaming on reliable AM4 DDR4 with zero wasted spend.',
    targetResolution: '1080p · 120+ FPS',
    accentColor: '#38bdf8',
    useCases: ['gaming_1080p'],
    selections: {
      cpu: 'cpu-5',
      motherboard: 'mobo-4',
      ram: 'ram-2',
      gpu: 'gpu-3',
      storage: 'storage-2',
      psu: 'psu-3',
      case: 'case-3',
      cooler: 'cooler-1',
    },
  },
  {
    id: 'sweetspot-1440p',
    title: '1440p High-Refresh Sweet Spot',
    badge: 'Most Popular',
    tagline: '3D V-Cache gaming king paired with RTX 4070 Super on upgradeable AM5.',
    targetResolution: '1440p · 110–145 FPS',
    accentColor: '#10b981',
    useCases: ['gaming_1440p_4k'],
    selections: {
      cpu: 'cpu-1',
      motherboard: 'mobo-3',
      ram: 'ram-1',
      gpu: 'gpu-1',
      storage: 'storage-1',
      psu: 'psu-1',
      case: 'case-1',
      cooler: 'cooler-1',
    },
  },
  {
    id: 'creator-workstation',
    title: '4K Gaming & Creator Workstation',
    badge: 'Creator / AI',
    tagline: '20-core Intel compute + RTX 4080 Super 16GB + 64GB DDR5 for Blender & 4K.',
    targetResolution: '4K Ultra · 90+ FPS',
    accentColor: '#a855f7',
    useCases: ['video_editing', 'rendering_3d', 'data_science'],
    selections: {
      cpu: 'cpu-4',
      motherboard: 'mobo-2',
      ram: 'ram-3',
      gpu: 'gpu-4',
      storage: 'storage-3',
      psu: 'psu-2',
      case: 'case-2',
      cooler: 'cooler-2',
    },
  },
  {
    id: 'silent-walnut',
    title: 'Minimalist Workstation Studio',
    badge: 'Design / SFF',
    tagline: 'Zen 5 efficiency inside Fractal North walnut chassis with PCIe 5.0 speed.',
    targetResolution: '1440p · Whisper Quiet',
    accentColor: '#f59e0b',
    useCases: ['programming', 'graphic_design'],
    selections: {
      cpu: 'cpu-8',
      motherboard: 'mobo-6',
      ram: 'ram-6',
      gpu: 'gpu-2',
      storage: 'storage-1',
      psu: 'psu-1',
      case: 'case-4',
      cooler: 'cooler-2',
    },
  },
];

import type {
  BuildSelection,
  CategoryType,
  ChatSuggestedAction,
  ExplanationTone,
  Product,
} from '../types.js';
import { validateBuildCompatibility } from './compatibilityEngine.js';
import { computeBuildAdvisor } from './buildAdvisor.js';
import { calculateEstimatedPerformance } from './performanceEstimator.js';
import { calculateFutureProofScore } from './futureProofEngine.js';
import { CurrencyCode, formatPrice } from './currency.js';

const ALL_SLOTS: CategoryType[] = [
  'cpu',
  'cooler',
  'motherboard',
  'ram',
  'storage',
  'gpu',
  'case',
  'psu',
];

export interface AssistantReplyPayload {
  text: string;
  confidenceTag: 'fact' | 'recommendation' | 'analysis';
  relatedParts?: string[];
  suggestedActions?: ChatSuggestedAction[];
}

export function buildAssistantContextSummary(
  selections: BuildSelection,
  catalog: Product[],
  primaryUseCases: string[] = [],
  currency: CurrencyCode = 'INR'
): string {
  const compat = validateBuildCompatibility(selections, catalog);
  const advisor = computeBuildAdvisor(selections, catalog, primaryUseCases);
  const perf = calculateEstimatedPerformance(selections);
  const fp = calculateFutureProofScore(selections, 'enthusiast', compat.metrics.estimatedSystemWattage);

  const selectedLines = ALL_SLOTS.map((cat) => {
    const p = selections[cat];
    return p ? `- ${cat.toUpperCase()}: ${p.name} (${formatPrice(p.price, currency)})` : `- ${cat.toUpperCase()}: [Empty]`;
  }).join('\n');

  const issueLines =
    compat.issues.length > 0
      ? compat.issues.map((i) => `  * [${i.severity.toUpperCase()}] ${i.title}: ${i.description}`).join('\n')
      : '  * None (all selected parts verified compatible)';

  return [
    `Selected Parts (${Object.values(selections).filter(Boolean).length}/8, Total: ${formatPrice(compat.metrics.totalPrice, currency)}):`,
    selectedLines,
    `Power Draw: ~${compat.metrics.estimatedSystemWattage}W (Rec PSU: ${compat.metrics.recommendedPsuWattage}W+)`,
    `Compatibility Issues:\n${issueLines}`,
    `CPU/GPU Balance: ${advisor.bottleneckStatus} (${advisor.balanceScore}/100) - ${advisor.bottleneckSummary}`,
    `Performance Tier: ${perf.tierLabel} | 1080p: ${perf.resolutionRatings.res1080p.fps} | 1440p: ${perf.resolutionRatings.res1440p.fps} | 4K: ${perf.resolutionRatings.res4k.fps}`,
    `Future-Proof Score: ${fp.score}/100 (~${fp.estimatedYears} yrs), Limiting Part: ${fp.limitingComponentName}`,
  ].join('\n');
}

export function generateLocalAssistantReply(params: {
  question: string;
  selections: BuildSelection;
  catalog: Product[];
  primaryUseCases?: string[];
  tone?: ExplanationTone;
  currency?: CurrencyCode;
}): AssistantReplyPayload {
  const {
    question,
    selections,
    catalog,
    primaryUseCases = [],
    tone = 'beginner',
    currency = 'INR',
  } = params;

  const q = (question || '').toLowerCase();
  const isBeginner = tone === 'beginner';
  const filledEntries = ALL_SLOTS.filter((s) => !!selections[s]);
  const missingSlots = ALL_SLOTS.filter((s) => !selections[s]);

  const compat = validateBuildCompatibility(selections, catalog);
  const advisor = computeBuildAdvisor(selections, catalog, primaryUseCases);
  const perf = calculateEstimatedPerformance(selections);
  const fp = calculateFutureProofScore(selections, tone, compat.metrics.estimatedSystemWattage);

  const cpu = selections.cpu?.category === 'cpu' ? selections.cpu : undefined;
  const gpu = selections.gpu?.category === 'gpu' ? selections.gpu : undefined;
  const ram = selections.ram?.category === 'ram' ? selections.ram : undefined;
  const mobo = selections.motherboard?.category === 'motherboard' ? selections.motherboard : undefined;
  const psu = selections.psu?.category === 'psu' ? selections.psu : undefined;
  const cooler = selections.cooler?.category === 'cooler' ? selections.cooler : undefined;
  const storage = selections.storage?.category === 'storage' ? selections.storage : undefined;
  const pcCase = selections.case?.category === 'case' ? selections.case : undefined;

  const actions: ChatSuggestedAction[] = [];

  // 0. Empty build check
  if (filledEntries.length === 0) {
    return {
      text: isBeginner
        ? `[AI RECOMMENDATION]: You haven't picked any parts yet! Click **AI Build Generator** to auto-create a balanced PC for your budget, or start by picking a **CPU** or **GPU** and I'll guide every compatible choice.`
        : `[AI RECOMMENDATION]: No components are currently staged in the 8-slot matrix. Launch the **AI Build Generator** for a multi-workload optimized BOM, or add a CPU/GPU to begin deterministic socket, DIMM, and clearance filtering.`,
      confidenceTag: 'recommendation',
      suggestedActions: [
        { type: 'open_ai_generator', label: 'Open AI Build Generator' },
        { type: 'auto_complete', label: 'Auto-Fill Starter Build' },
      ],
    };
  }

  // 1. Compatibility / Fit / Clearance / Fix
  if (
    q.includes('compat') ||
    q.includes('fit') ||
    q.includes('socket') ||
    q.includes('conflict') ||
    q.includes('fix') ||
    q.includes('clear') ||
    q.includes('error')
  ) {
    if (compat.issues.length > 0) {
      const topIssues = compat.issues.slice(0, 3);
      const fix = advisor.smartFixes.find((f) => f.replacementProduct);
      if (fix?.replacementProduct) {
        actions.push({
          type: 'apply_part',
          label: `Apply Fix: ${fix.replacementProduct.name}`,
          productId: fix.replacementProduct.id,
        });
      }
      actions.push({ type: 'open_compat', label: 'View Full Compatibility Report' });

      return {
        text:
          `[HARD FACT]: Detected **${compat.issues.length} compatibility note(s)** in your current ${filledEntries.length}/8 build:\n` +
          topIssues.map((i) => `• **${i.title}** — ${i.description}`).join('\n') +
          (fix?.replacementProduct
            ? `\n\n[AI RECOMMENDATION]: Swap in **${fix.replacementProduct.name}** (${formatPrice(fix.replacementProduct.price, currency)}) using the button below to resolve this automatically.`
            : ''),
        confidenceTag: 'fact',
        relatedParts: topIssues.flatMap((i) => i.affectedCategories),
        suggestedActions: actions,
      };
    }

    const details = [
      cpu && mobo ? `${cpu.socket} socket alignment` : null,
      ram && mobo ? `${ram.ramType} (${ram.moduleCount}x sticks)` : null,
      gpu && pcCase ? `${gpu.lengthMm}mm GPU inside ${pcCase.maxGpuLengthMm}mm bay` : null,
      psu ? `${psu.wattage}W PSU vs ~${compat.metrics.estimatedSystemWattage}W load` : null,
    ].filter(Boolean);

    actions.push({ type: 'open_compat', label: 'Open Compatibility Matrix' });
    if (missingSlots.length > 0) {
      actions.push({ type: 'auto_complete', label: `Auto-Fill ${missingSlots.length} Empty Slots` });
    }

    return {
      text: `[HARD FACT]: All **${filledEntries.length} selected parts** pass deterministic validation${details.length ? ` (${details.join(', ')})` : ''}.\n[AI RECOMMENDATION]: ${
        missingSlots.length > 0
          ? `You still have ${missingSlots.length} empty slot(s): **${missingSlots.map((s) => s.toUpperCase()).join(', ')}**. Use Auto-Fill to complete the rig cleanly.`
          : 'Your build is complete and ready for a thermal/PSU stress check.'
      }`,
      confidenceTag: 'fact',
      suggestedActions: actions,
    };
  }

  // 2. Bottleneck / CPU vs GPU balance
  if (q.includes('bottleneck') || q.includes('balance') || q.includes('pair') || q.includes('synergy')) {
    if (!cpu || !gpu) {
      return {
        text: `[AI RECOMMENDATION]: You need both a **CPU** and a **GPU** selected to measure frame-pacing balance. Right now ${!cpu ? 'CPU' : 'GPU'} is missing (${filledEntries.length}/8 parts picked).`,
        confidenceTag: 'recommendation',
        suggestedActions: [{ type: 'auto_complete', label: 'Auto-Fill Missing Parts' }],
      };
    }
    const fix = advisor.smartFixes.find((f) => f.replacementProduct);
    if (fix?.replacementProduct) {
      actions.push({
        type: 'apply_part',
        label: `Upgrade: ${fix.replacementProduct.name}`,
        productId: fix.replacementProduct.id,
      });
    }
    return {
      text: isBeginner
        ? `[AI RECOMMENDATION]: Your **${cpu.name}** + **${gpu.name}** pairing scores **${advisor.balanceScore}/100 (${advisor.bottleneckStatus})**. ${advisor.bottleneckSummary}\n[HARD FACT]: Estimated CPU load index is **${advisor.cpuLoadPct}%** vs GPU load index **${advisor.gpuLoadPct}%**.`
        : `[AI RECOMMENDATION]: Pairing **${cpu.name}** (${cpu.cores}C/${cpu.threads}T, ${cpu.boostClockGhz}GHz) with **${gpu.name}** (${gpu.vramGb}GB VRAM) yields a **${advisor.balanceScore}/100 (${advisor.bottleneckStatus})** balance score. ${advisor.bottleneckSummary}`,
      confidenceTag: 'analysis',
      relatedParts: ['cpu', 'gpu'],
      suggestedActions: actions,
    };
  }

  // 3. Gaming / FPS / Benchmarks / AAA / 1440p / 4K / Creator
  if (
    q.includes('fps') ||
    q.includes('game') ||
    q.includes('gaming') ||
    q.includes('cyberpunk') ||
    q.includes('valorant') ||
    q.includes('1440p') ||
    q.includes('4k') ||
    q.includes('1080p') ||
    q.includes('render') ||
    q.includes('edit')
  ) {
    const benchStr = advisor.benchmarks
      .map((b) => `• **${b.title}** (${b.subtitle}): **${b.metric}**`)
      .join('\n');
    return {
      text: `[AI RECOMMENDATION]: Rated **${perf.tierLabel}** — ${perf.summaryText}\n\n${benchStr || `• 1080p: ${perf.resolutionRatings.res1080p.fps} | 1440p: ${perf.resolutionRatings.res1440p.fps} | 4K: ${perf.resolutionRatings.res4k.fps}`}`,
      confidenceTag: 'recommendation',
      relatedParts: ['gpu', 'cpu'],
      suggestedActions: [{ type: 'open_stress', label: 'Run Thermal & PSU Stress Test' }],
    };
  }

  // 4. PSU / Power / Cooling / Thermals / Noise
  if (
    q.includes('psu') ||
    q.includes('power') ||
    q.includes('watt') ||
    q.includes('cool') ||
    q.includes('temp') ||
    q.includes('thermal') ||
    q.includes('noise') ||
    q.includes('quiet')
  ) {
    const psuHeadroom = psu ? psu.wattage - compat.metrics.estimatedSystemWattage : null;
    const coolerNote =
      cpu && cooler
        ? `${cooler.name} is rated for **${cooler.maxTdpWatts}W** vs your ${cpu.name}'s **${cpu.tdpWatts}W** TDP.`
        : 'Pick a CPU + Cooler to verify thermal headroom.';
    const psuFix = advisor.smartFixes.find((f) => f.targetCategory === 'psu' && f.replacementProduct);
    if (psuFix?.replacementProduct) {
      actions.push({
        type: 'apply_part',
        label: `Upgrade PSU: ${psuFix.replacementProduct.name}`,
        productId: psuFix.replacementProduct.id,
      });
    }
    actions.push({ type: 'open_stress', label: 'Open Thermal & PSU Stress Test' });

    return {
      text: `[HARD FACT]: Estimated peak system draw is **~${compat.metrics.estimatedSystemWattage}W** (recommended PSU: **${compat.metrics.recommendedPsuWattage}W+**). ${
        psu
          ? `Your **${psu.name}** (${psu.wattage}W) leaves **${psuHeadroom !== null && psuHeadroom >= 0 ? `+${psuHeadroom}W` : `${psuHeadroom}W`}** headroom.`
          : 'No PSU selected yet.'
      } ${coolerNote}\n[AI RECOMMENDATION]: Run the Stress Test Simulator to preview Prime95 + FurMark temperatures, VRM load, and fan decibels.`,
      confidenceTag: 'fact',
      relatedParts: ['psu', 'cooler'],
      suggestedActions: actions,
    };
  }

  // 5. RAM / Storage / Future-proof / Upgrades / Missing parts / Cost
  if (q.includes('ram') || q.includes('32gb') || q.includes('memory') || q.includes('ddr')) {
    const ramFix = advisor.smartFixes.find((f) => f.targetCategory === 'ram' && f.replacementProduct);
    if (ramFix?.replacementProduct) {
      actions.push({
        type: 'apply_part',
        label: `Switch to ${ramFix.replacementProduct.name}`,
        productId: ramFix.replacementProduct.id,
      });
    }
    return {
      text: isBeginner
        ? `[HARD FACT]: Think of RAM as your PC's desk space — ${
            ram ? `you currently have **${ram.capacityGb}GB ${ram.ramType}** (${ram.moduleCount} stick${ram.moduleCount > 1 ? 's' : ''})` : 'you have no RAM selected yet'
          }. Two sticks run in **dual-channel mode**, doubling memory bandwidth.\n[AI RECOMMENDATION]: 32GB (2x16GB) prevents background Discord/browser stutter in modern AAA games and 4K editing.`
        : `[HARD FACT]: ${
            ram ? `Current kit: **${ram.name}** (${ram.capacityGb}GB ${ram.ramType}-${ram.speedMhz}, ${ram.moduleCount}x DIMM).` : 'No DIMM kit selected.'
          } Dual-channel interleaving prevents ~10–18% 1% low frame-time loss vs single-DIMM setups.\n[AI RECOMMENDATION]: 32GB (2x16GB) is the ideal capacity floor for modern Unreal Engine 5 titles, Docker, and creative timelines.`,
      confidenceTag: 'fact',
      relatedParts: ['ram', 'motherboard'],
      suggestedActions: actions,
    };
  }

  if (q.includes('miss') || q.includes('next') || q.includes('complete') || q.includes('empty')) {
    if (missingSlots.length === 0) {
      return {
        text: `[HARD FACT]: All **8/8 slots** are filled (Total: **${formatPrice(compat.metrics.totalPrice, currency)}**, Future-Proof: **${fp.score}/100**).\n[AI RECOMMENDATION]: Run a Pre-Purchase Stress Test or pin this as Build A to compare alternatives!`,
        confidenceTag: 'fact',
        suggestedActions: [{ type: 'open_stress', label: 'Run Stress Test' }],
      };
    }
    return {
      text: `[HARD FACT]: You have **${filledEntries.length}/8** slots filled and are missing: **${missingSlots.map((s) => s.toUpperCase()).join(', ')}**.\n[AI RECOMMENDATION]: Click **Auto-Fill Missing Parts** below to populate compatible parts automatically without breaking socket or clearance rules.`,
      confidenceTag: 'recommendation',
      suggestedActions: [{ type: 'auto_complete', label: `Auto-Fill ${missingSlots.length} Empty Slots` }],
    };
  }

  // 6. Default intelligent build-specific summary
  const smartFix = advisor.smartFixes[0];
  if (smartFix?.replacementProduct) {
    actions.push({
      type: 'apply_part',
      label: `Apply: ${smartFix.replacementProduct.name}`,
      productId: smartFix.replacementProduct.id,
    });
  }
  if (missingSlots.length > 0) {
    actions.push({ type: 'auto_complete', label: `Auto-Fill ${missingSlots.length} Missing Slots` });
  }

  return {
    text:
      `[HARD FACT]: Your **${filledEntries.length}/8 build** totals **${formatPrice(compat.metrics.totalPrice, currency)}** (~${compat.metrics.estimatedSystemWattage}W draw) and is **${
        compat.isCompatible ? 'compatible' : `${compat.issues.filter((i) => i.severity === 'blocker').length} conflict(s) detected`
      }**.\n` +
      `[AI RECOMMENDATION]: Future-Proof Score is **${fp.score}/100 (~${fp.estimatedYears} yrs)** with **${fp.limitingComponentName}** as the first component to outgrow. ${
        smartFix ? `Top optimization: **${smartFix.title}** — ${smartFix.description}` : fp.suggestedUpgrade
      }`,
    confidenceTag: 'analysis',
    relatedParts: [fp.limitingComponent],
    suggestedActions: actions,
  };
}

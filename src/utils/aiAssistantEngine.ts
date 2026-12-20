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

  // 0. Build Audit / Red-Flag Detection helper
  const detectRedFlags = () => {
    const flags: { severity: 'HIGH' | 'MEDIUM' | 'INFO'; title: string; detail: string; category: CategoryType; fixProduct?: Product }[] = [];

    for (const issue of compat.issues) {
      flags.push({
        severity: issue.severity === 'blocker' ? 'HIGH' : 'MEDIUM',
        title: issue.title,
        detail: issue.description,
        category: issue.affectedCategories[0] || 'cpu',
      });
    }

    // PSU quality / native 12VHPWR / ATX 3.0 check
    const gpuNeeds12Vhpwr = Boolean(gpu && /12vhpwr|16-pin/i.test(gpu.powerConnectors || ''));
    const psuHasAtx3 = Boolean(psu && /atx\s*3|pcie\s*5|12vhpwr/i.test(`${psu.name} ${psu.description}`));
    if (psu && gpu) {
      const betterPsu = catalog
        .filter((p) => p.category === 'psu' && p.modular && p.wattage >= Math.max(850, compat.metrics.recommendedPsuWattage) && /atx\s*3|pcie\s*5|12vhpwr/i.test(`${p.name} ${p.description}`))
        .sort((a, b) => a.price - b.price)[0];

      if (gpuNeeds12Vhpwr && (!psu.modular || !psuHasAtx3)) {
        flags.push({
          severity: 'HIGH',
          title: 'Budget Non-ATX 3.0 PSU with 12VHPWR GPU',
          detail: `${psu.name} is ${psu.modular ? 'modular' : 'non-modular'} and lacks a native 12VHPWR cable for your ${gpu.name} — forcing an adapter and tighter spike headroom on a ${formatPrice(compat.metrics.totalPrice, currency)} build.` + (betterPsu ? ` Recommended: **${betterPsu.name}** (${formatPrice(betterPsu.price, currency)}).` : ''),
          category: 'psu',
          fixProduct: betterPsu,
        });
      } else if (compat.metrics.totalPrice >= 1800 && psu.wattage < 850) {
        flags.push({
          severity: 'MEDIUM',
          title: 'Modest PSU Headroom for High-End Build',
          detail: `${psu.wattage}W works for ~${compat.metrics.estimatedSystemWattage}W load, but an 850W ATX 3.0 Gold PSU gives quieter fan curves and safer GPU upgrade margin.` + (betterPsu ? ` Consider **${betterPsu.name}** (${formatPrice(betterPsu.price, currency)}).` : ''),
          category: 'psu',
          fixProduct: betterPsu,
        });
      }
    }

    // Cooling value / thermal headroom for high-TDP / K-series / flagship CPUs
    const isHotCpu = Boolean(cpu && (cpu.tdpWatts >= 150 || /14700k|14900k|13900k|9950x|9900x|285k/i.test(cpu.name)));
    if (cpu && cooler && isHotCpu && cooler.coolerType === 'Air' && cooler.maxTdpWatts <= 220) {
      const betterCooler = catalog
        .filter((p): p is Extract<Product, { category: 'cooler' }> => p.category === 'cooler' && p.supportedSockets.includes(cpu.socket) && p.maxTdpWatts >= 260)
        .sort((a, b) => a.price - b.price)[0];
      flags.push({
        severity: 'HIGH',
        title: `Under-Sized Air Cooler for ${cpu.name}`,
        detail: `${cooler.name} (${cooler.maxTdpWatts}W rating) is likely to thermal-throttle a sustained ${cpu.cores}-core **${cpu.name}** boost (real-world draw hits 200–253W+).` + (betterCooler ? ` Upgrade to **${betterCooler.name}** (${formatPrice(betterCooler.price, currency)}, ${betterCooler.maxTdpWatts}W rated).` : ''),
        category: 'cooler',
        fixProduct: betterCooler,
      });
    } else if (cpu && cooler && cpu.tdpWatts >= 150 && cooler.coolerType === 'AIO Liquid 240mm') {
      const best360 = catalog
        .filter((p): p is Extract<Product, { category: 'cooler' }> => p.category === 'cooler' && p.coolerType === 'AIO Liquid 360mm' && p.supportedSockets.includes(cpu.socket))
        .sort((a, b) => a.price - b.price)[0];
      const savingsNote = best360
        ? best360.price < cooler.price
          ? ` **${best360.name}** (${formatPrice(best360.price, currency)}) is **${formatPrice(cooler.price - best360.price, currency)} cheaper** and rated for ${best360.maxTdpWatts}W.`
          : ` Consider **${best360.name}** (${formatPrice(best360.price, currency)}) for better sustained boost clocks.`
        : '';
      flags.push({
        severity: 'MEDIUM',
        title: `240mm AIO on ${cpu.tdpWatts}W ${cpu.cores}-Core CPU`,
        detail: `${cooler.name} cools ${cpu.name} under gaming loads, but sustained rendering/all-core boosts run cooler and quieter on a 360mm AIO.${savingsNote}`,
        category: 'cooler',
        fixProduct: best360,
      });
    }

    // Unlocked K-series CPU on budget B760/DS3H motherboard
    if (cpu && mobo && /i[79]-\d{5}k/i.test(cpu.name) && /B760|B660|H610/i.test(mobo.chipset)) {
      flags.push({
        severity: 'MEDIUM',
        title: `Unlocked K-Series CPU on ${mobo.chipset} Motherboard`,
        detail: `${mobo.name} locks out CPU overclocking and uses entry-level VRMs for a high-wattage **${cpu.name}** — expect power-throttling under heavy all-core loads. A Z790 board is a much better match.`,
        category: 'motherboard',
      });
    }

    // Low-capacity RAM paired with flagship GPU
    if (ram && gpu && ram.capacityGb <= 16 && gpu.price >= 800) {
      const betterRam = catalog
        .filter((p): p is Extract<Product, { category: 'ram' }> => p.category === 'ram' && p.ramType === ram.ramType && p.capacityGb >= 32)
        .sort((a, b) => a.price - b.price)[0];
      flags.push({
        severity: 'MEDIUM',
        title: `Only ${ram.capacityGb}GB RAM Paired with Flagship GPU`,
        detail: `Pairing **${ram.capacityGb}GB ${ram.ramType}** with a **${gpu.name}** (${formatPrice(gpu.price, currency)}) can cause 1% low stutter in modern AAA games and multitasking. Step up to 32GB.` + (betterRam ? ` Option: **${betterRam.name}** (${formatPrice(betterRam.price, currency)}).` : ''),
        category: 'ram',
        fixProduct: betterRam,
      });
    }

    // Choked/budget case airflow check on hot builds
    if (pcCase && (compat.metrics.estimatedSystemWattage >= 450) && (pcCase.includedFans || 0) <= 1) {
      flags.push({
        severity: 'MEDIUM',
        title: 'Case Airflow Hotspot Risk',
        detail: `${pcCase.name} includes only ${pcCase.includedFans || 0} fan(s), which is tight for a **~${compat.metrics.estimatedSystemWattage}W** heat load. Plan to add extra intake/exhaust fans or switch to a high-airflow mesh case.`,
        category: 'case',
      });
    }

    // AM5 B650 + Ryzen 9000 BIOS update reminder
    if (cpu && mobo && cpu.socket === 'AM5' && /9\d{3}/.test(cpu.name) && /B650/i.test(mobo.chipset)) {
      flags.push({
        severity: 'INFO',
        title: 'BIOS Update Check (Ryzen 9000 on B650)',
        detail: `${mobo.name} supports ${cpu.name}, but older retail boxes may need a quick USB BIOS FlashBack update before first boot.`,
        category: 'motherboard',
      });
    }

    // Workstation CPU overkill / gaming value check
    if (cpu && gpu && cpu.cores >= 12 && !/x3d/i.test(cpu.name) && /4070|7800|7700|9070/i.test(gpu.name)) {
      const x3d = catalog
        .filter((p) => p.category === 'cpu' && p.socket === cpu.socket && /x3d/i.test(p.name))
        .sort((a, b) => a.price - b.price)[0];
      flags.push({
        severity: 'INFO',
        title: 'Workstation CPU vs Gaming Value',
        detail: `${cpu.name} (${cpu.cores} cores) is great for Blender/video/ML. If this rig is mainly for gaming, ${x3d ? `**${x3d.name}** (${formatPrice(x3d.price, currency)}) delivers higher FPS for less` : 'an X3D chip gives better gaming FPS per rupee'}.`,
        category: 'cpu',
      });
    }

    // 2026 RAM price-share inflation warning
    if (ram && compat.metrics.totalPrice > 0) {
      const ramSharePct = Math.round((ram.price / compat.metrics.totalPrice) * 100);
      if (ramSharePct >= 15) {
        flags.push({
          severity: 'INFO',
          title: `RAM Takes ${ramSharePct}% of Total Budget`,
          detail: `${ram.name} is ${formatPrice(ram.price, currency)} due to the 2026 DDR5 shortage. Check Amazon/Flipkart/Newegg card offers or non-RGB CL30/CL36 kits if you want to save.`,
          category: 'ram',
        });
      }
    }

    return flags;
  };

  // 0b. Explicit full build verification / red-flag audit ONLY (never hijack specific topic questions like "is DDR4 16GB good for 1080p gaming")
  const isAuditQuery =
    /\bred\s*flags?\b|\bverify\b|\bcheck\s+(all|my\s+build|my\s+components|my\s+parts|every\s+part)\b|\breview\s+(my|this)\b|\baudit\b|\bany\s+(mistakes?|flaws?|problems?|issues?|warnings?)\b|\b(is\s+everything\s+right|what.?s\s+wrong|rate\s+my|feedback\s+on\s+my)\b/.test(
      q
    );
  const isRedFlagOnly = /\bred\s*flags?\b|\bany\s+(mistakes?|flaws?|problems?|issues?|warnings?)\b|\bwhat.?s\s+wrong\b/.test(q);

  if (isAuditQuery) {
    const flags = detectRedFlags();
    const highFlags = flags.filter((f) => f.severity === 'HIGH');
    const otherFlags = flags.filter((f) => f.severity !== 'HIGH');

    for (const flag of flags) {
      if (flag.fixProduct && actions.length < 2) {
        actions.push({
          type: 'apply_part',
          label: `Swap ${flag.category.toUpperCase()}: ${flag.fixProduct.name.split(' ').slice(0, 3).join(' ')}`,
          productId: flag.fixProduct.id,
        });
      }
    }
    actions.push({ type: 'open_stress', label: 'Run Thermal & PSU Stress Test' });

    const flagBlock =
      flags.length > 0
        ? flags
            .map((f) => `• **[${f.severity}] ${f.title}** — ${f.detail}`)
            .join('\n')
        : '• No red flags detected across PSU, cooling, BIOS, compatibility, or budget balance.';

    if (isRedFlagOnly) {
      return {
        text:
          `[HARD FACT]: Found **${flags.length} flag(s)** (${highFlags.length} high-priority, ${otherFlags.length} advisory/info) on your **${filledEntries.length}/8** build (${formatPrice(compat.metrics.totalPrice, currency)}, ~${compat.metrics.estimatedSystemWattage}W draw):\n` +
          flagBlock +
          `\n\n[AI RECOMMENDATION]: Physical/socket compatibility passes, so nothing will fail to assemble — address the **HIGH** flag(s) first before ordering.`,
        confidenceTag: 'analysis',
        relatedParts: Array.from(new Set(flags.map((f) => f.category))),
        suggestedActions: actions,
      };
    }

    const slotAudit = ALL_SLOTS.map((slot) => {
      const p = selections[slot];
      if (!p) return `• **${slot.toUpperCase()}**: Empty`;
      const slotFlag = flags.find((f) => f.category === slot);
      const badge = slotFlag ? `[${slotFlag.severity}]` : '[OK]';
      return `• **${slot.toUpperCase()}** ${badge}: ${p.name} (${formatPrice(p.price, currency)})`;
    }).join('\n');

    return {
      text:
        `[HARD FACT]: Slot-by-slot verification (**${filledEntries.length}/8 parts**, **${formatPrice(compat.metrics.totalPrice, currency)}**, **~${compat.metrics.estimatedSystemWattage}W** draw, **${compat.isCompatible ? 'Compatible' : 'Conflicts found'}**):\n` +
        slotAudit +
        `\n\n[AI RECOMMENDATION]: **${flags.length} Watch-Out(s) / Red Flag(s):**\n` +
        flagBlock,
      confidenceTag: 'analysis',
      relatedParts: Array.from(new Set(flags.map((f) => f.category))),
      suggestedActions: actions,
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

  // 3. RAM / Memory (checked before generic gaming/1080p handler so "is DDR4 16GB good for 1080p gaming" answers RAM!)
  if (q.includes('ram') || q.includes('32gb') || q.includes('16gb') || q.includes('memory') || q.includes('ddr')) {
    const wants1080p = q.includes('1080');
    const ramFix = advisor.smartFixes.find((f) => f.targetCategory === 'ram' && f.replacementProduct);
    if (ramFix?.replacementProduct) {
      actions.push({
        type: 'apply_part',
        label: `Switch to ${ramFix.replacementProduct.name}`,
        productId: ramFix.replacementProduct.id,
      });
    }
    const gpuOverkillNote =
      wants1080p && gpu && gpu.price >= 800
        ? `\n\n[AI RECOMMENDATION]: Also note — your selected **${gpu.name}** (${formatPrice(gpu.price, currency)}) is massive overkill for **1080p gaming** (it targets 1440p/4K Ultra). You could either move to a 1440p/4K monitor or drop to a mid-range GPU and save ₹40,000+.`
        : '';
    const answer1080p = wants1080p
      ? `Yes, **16GB DDR4 (dual-channel 2x8GB)** still handles esports (Valorant, CS2, Fortnite) and most 1080p games smoothly. However, newer AAA titles with Discord/browser tabs open can dip in 1% lows — **32GB (2x16GB)** is the safer modern sweet spot if budget allows.`
      : '32GB (2x16GB) prevents background Discord/browser stutter in modern AAA games and 4K editing.';
    return {
      text: isBeginner
        ? `[HARD FACT]: Think of RAM as your PC's desk space — ${
            ram ? `you currently have **${ram.capacityGb}GB ${ram.ramType}-${ram.speedMhz}** (${ram.moduleCount} stick${ram.moduleCount > 1 ? 's' : ''})` : 'you have no RAM selected yet'
          }. Two sticks run in **dual-channel mode**, doubling memory bandwidth.\n[AI RECOMMENDATION]: ${answer1080p}${gpuOverkillNote}`
        : `[HARD FACT]: ${
            ram ? `Current kit: **${ram.name}** (${ram.capacityGb}GB ${ram.ramType}-${ram.speedMhz}, ${ram.moduleCount}x DIMM).` : 'No DIMM kit selected.'
          } Dual-channel interleaving prevents ~10–18% 1% low frame-time loss vs single-DIMM setups.\n[AI RECOMMENDATION]: ${
            wants1080p
              ? '16GB DDR4-3200/3600 CL16 is adequate for 1080p competitive titles, though 32GB gives better 1% lows in UE5/open-world games.'
              : '32GB (2x16GB) is the ideal capacity floor for modern Unreal Engine 5 titles, Docker, and creative timelines.'
          }${gpuOverkillNote}`,
      confidenceTag: 'fact',
      relatedParts: ['ram', 'motherboard'],
      suggestedActions: actions,
    };
  }

  // 4. Gaming / FPS / Benchmarks / AAA / 1440p / 4K / Creator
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

  // 5. Missing parts / next steps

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

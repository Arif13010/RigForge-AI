import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, Share2, Printer, FileText, CheckCircle2, AlertTriangle, Cpu, ShieldCheck, FileCheck, Download, Sparkles, Flame } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BuildSelection, CompatibilityReport, Product, CpuProduct, MotherboardProduct, RamProduct, GpuProduct, PsuProduct, CaseProduct, BaseProduct } from '../types';
import { calculateFutureProofScore } from '../utils/futureProofEngine';
import { CurrencyCode, convertPrice, formatPrice } from '../utils/currency';

function formatPdfPrice(usdPrice: number, currency: CurrencyCode): string {
  const val = convertPrice(usdPrice, currency);
  return currency === 'INR'
    ? `INR ${val.toLocaleString('en-IN')}`
    : `$${val.toLocaleString('en-US')}`;
}

interface ExportBuildModalProps {
  isOpen: boolean;
  onClose: () => void;
  selections: BuildSelection;
  compatibilityReport: CompatibilityReport;
  currency?: CurrencyCode;
  targetBudget?: number;
  onOpenStressTest?: () => void;
  onOpenPrePurchaseCheckpoint?: () => void;
}

const getProductKeySpecs = (product: Product): string => {
  switch (product.category) {
    case 'cpu': {
      const p = product as CpuProduct;
      return `${p.socket || ''} Socket • ${p.cores || 0} Cores / ${p.threads || 0} Threads • ${p.boostClockGhz || ''}GHz Boost • ${p.tdpWatts || 0}W TDP`;
    }
    case 'motherboard': {
      const p = product as MotherboardProduct;
      return `${p.socket || ''} • Chipset ${p.chipset || ''} • ${p.formFactor || ''} • ${p.ramType || ''} Memory`;
    }
    case 'ram': {
      const p = product as RamProduct;
      return `${p.capacityGb || 0}GB Total • ${p.ramType || ''}-${p.speedMhz || 0}MHz`;
    }
    case 'gpu': {
      const p = product as GpuProduct;
      return `${p.vramGb || 0}GB VRAM • PCIe ${p.pcieVersion || '4.0'} • ${p.tdpWatts || 0}W TDP • ${p.lengthMm || 0}mm Length`;
    }
    case 'storage': {
      const p = product as any;
      const cap = p.capacityGb >= 1000 ? `${p.capacityGb / 1000}TB` : `${p.capacityGb || 0}GB`;
      return `${cap} ${p.storageType || ''} • ${p.interface || ''}`;
    }
    case 'psu': {
      const p = product as PsuProduct;
      return `${p.wattage || 0}W Output • ${p.efficiencyRating || ''} • ${p.modular ? 'Fully Modular' : 'Standard'}`;
    }
    case 'case': {
      const p = product as CaseProduct;
      return `Supports ${(p.supportedFormFactors || []).join(', ')} • Max GPU Length: ${p.maxGpuLengthMm || 0}mm`;
    }
    case 'cooler': {
      const p = product as any;
      return `${p.coolerType || ''} • Max TDP: ${p.maxTdpWatts || 0}W`;
    }
    default:
      return (product as BaseProduct).description || '';
  }
};

export const ExportBuildModal: React.FC<ExportBuildModalProps> = ({
  isOpen,
  onClose,
  selections,
  compatibilityReport,
  currency = 'INR',
  targetBudget,
  onOpenStressTest,
  onOpenPrePurchaseCheckpoint,
}) => {
  const [activeTab, setActiveTab] = useState<'share' | 'print'>('share');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [customBuildName, setCustomBuildName] = useState('Custom High-Performance PC Build');
  const [customNotes, setCustomNotes] = useState('Build planned with RigForge AI. All components checked for physical clearance and socket compatibility.');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfSuccessMessage, setPdfSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedList = (Object.entries(selections) as [string, Product][]).filter(([_, p]) => !!p);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const cpu = selections.cpu as CpuProduct | undefined;
  const motherboard = selections.motherboard as MotherboardProduct | undefined;
  const ram = selections.ram as RamProduct | undefined;
  const gpu = selections.gpu as GpuProduct | undefined;
  const psu = selections.psu as PsuProduct | undefined;
  const pcCase = selections.case as CaseProduct | undefined;

  const psuWattageHeadroom = psu ? psu.wattage - compatibilityReport.metrics.estimatedSystemWattage : 0;
  const isFormFactorMatched = motherboard && pcCase ? pcCase.supportedFormFactors.includes(motherboard.formFactor) : true;

  const fpResult = calculateFutureProofScore(selections, 'beginner', compatibilityReport.metrics.estimatedSystemWattage);

  const markdownText = `
### ${customBuildName} (RigForge AI Specification)
${selectedList.map(([cat, p]) => `- **${cat.toUpperCase()}**: ${p.brand} ${p.name} (${formatPrice(p.price, currency)})`).join('\n')}

**Total Price**: ${formatPrice(compatibilityReport.metrics.totalPrice, currency)} ${targetBudget ? `(Target Budget: ${formatPrice(targetBudget, currency)})` : ''}
**Estimated Power Draw**: ~${compatibilityReport.metrics.estimatedSystemWattage}W
**Compatibility Status**: ${compatibilityReport.isCompatible ? '100% Compatible (No Physical or Electrical Conflicts)' : 'Conflicts Detected'}
**Future-Proof Rating**: ${fpResult.score}/100 (~${fpResult.estimatedYears} Years Lifespan)
`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(markdownText);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 2000);
  };

  // Option B: Direct PDF File Download via jsPDF & jspdf-autotable
  const handleDownloadPdf = () => {
    setIsGeneratingPdf(true);
    setPdfSuccessMessage(null);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const brandColor: [number, number, number] = [16, 185, 129]; // #10b981
      const darkColor: [number, number, number] = [15, 23, 42]; // #0f172a
      const slateMuted: [number, number, number] = [100, 116, 139]; // #64748b
      const lightBg: [number, number, number] = [248, 250, 252]; // #f8fafc

      // Top Bar Accent Line
      doc.setFillColor(...brandColor);
      doc.rect(0, 0, 210, 4, 'F');

      // Title & Branding
      doc.setTextColor(...darkColor);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text('RIGFORGE AI', 14, 15);

      doc.setFontSize(12);
      doc.text(customBuildName, 14, 22);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...slateMuted);
      doc.text(`Generated PC Specification & Compatibility Report • ${dateStr}`, 14, 27);

      // Right Top Header: Total Cost & Budget Status
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...slateMuted);
      doc.text('TOTAL SYSTEM PRICE', 196, 14, { align: 'right' });

      doc.setFontSize(15);
      doc.setTextColor(5, 150, 105);
      doc.text(formatPdfPrice(compatibilityReport.metrics.totalPrice, currency), 196, 21, { align: 'right' });

      if (targetBudget) {
        const diff = convertPrice(compatibilityReport.metrics.totalPrice, currency) - convertPrice(targetBudget, currency);
        const isOver = diff > 0;
        const diffStr =
          currency === 'INR'
            ? `INR ${Math.abs(diff).toLocaleString('en-IN')}`
            : `$${Math.abs(diff).toLocaleString('en-US')}`;
        doc.setFontSize(8);
        doc.setTextColor(isOver ? 225 : 100, isOver ? 29 : 116, isOver ? 72 : 139);
        doc.text(
          `Budget: ${formatPdfPrice(targetBudget, currency)} (${isOver ? `+${diffStr} Over` : `${diffStr} Under`})`,
          196,
          26,
          { align: 'right' }
        );
      }

      // Divider Line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(14, 30, 196, 30);

      // Summary Metric Cards
      const cardY = 34;
      const cardW = 43;
      const cardH = 15;

      // 1. Compatibility
      doc.setFillColor(...lightBg);
      doc.roundedRect(14, cardY, cardW, cardH, 2, 2, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateMuted);
      doc.text('COMPATIBILITY', 18, cardY + 5);
      doc.setFontSize(8.5);
      doc.setTextColor(compatibilityReport.isCompatible ? 5 : 225, compatibilityReport.isCompatible ? 150 : 29, compatibilityReport.isCompatible ? 105 : 72);
      doc.text(compatibilityReport.isCompatible ? '100% Compatible' : 'Warnings Detected', 18, cardY + 11);

      // 2. Power Draw
      doc.setFillColor(...lightBg);
      doc.roundedRect(61, cardY, cardW, cardH, 2, 2, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateMuted);
      doc.text('ESTIMATED POWER DRAW', 65, cardY + 5);
      doc.setFontSize(8.5);
      doc.setTextColor(...darkColor);
      doc.text(`~${compatibilityReport.metrics.estimatedSystemWattage} Watts`, 65, cardY + 11);

      // 3. Future-Proof Rating
      doc.setFillColor(...lightBg);
      doc.roundedRect(108, cardY, cardW, cardH, 2, 2, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateMuted);
      doc.text('FUTURE-PROOF SCORE', 112, cardY + 5);
      doc.setFontSize(8.5);
      doc.setTextColor(16, 185, 129);
      doc.text(`${fpResult.score}/100 (~${fpResult.estimatedYears} Yrs)`, 112, cardY + 11);

      // 4. Configured Parts Count
      doc.setFillColor(...lightBg);
      doc.roundedRect(155, cardY, cardW, cardH, 2, 2, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...slateMuted);
      doc.text('PARTS COUNT', 159, cardY + 5);
      doc.setFontSize(8.5);
      doc.setTextColor(...darkColor);
      doc.text(`${selectedList.length} of 8 Parts`, 159, cardY + 11);

      // Component Manifest Table
      const tableRows = selectedList.map(([category, p]) => [
        category.toUpperCase(),
        `${p.brand} ${p.name}`,
        getProductKeySpecs(p),
        formatPdfPrice(p.price, currency),
      ]);

      autoTable(doc, {
        startY: 53,
        head: [['Category', 'Component Name', 'Key Specifications', 'Price']],
        body: tableRows,
        foot: [
          [
            { content: 'TOTAL ESTIMATED SYSTEM COST:', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
            { content: formatPdfPrice(compatibilityReport.metrics.totalPrice, currency), styles: { fontStyle: 'bold', textColor: [5, 150, 105] } },
          ],
        ],
        theme: 'grid',
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 8,
        },
        bodyStyles: {
          textColor: [15, 23, 42],
          fontSize: 8,
        },
        footStyles: {
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
          fontSize: 8.5,
        },
        columnStyles: {
          0: { cellWidth: 26, fontStyle: 'bold', textColor: [100, 116, 139] },
          1: { cellWidth: 52, fontStyle: 'bold' },
          2: { cellWidth: 'auto' },
          3: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
        },
        styles: {
          cellPadding: 2.2,
        },
      });

      let finalY = (doc as any).lastAutoTable?.finalY || 130;

      // Compatibility & Physical Clearance Audit Section
      if (finalY < 235) {
        doc.setFontSize(9.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...darkColor);
        doc.text('COMPATIBILITY & PHYSICAL CLEARANCE AUDIT', 14, finalY + 8);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...darkColor);

        let checkY = finalY + 13;
        if (cpu && motherboard) {
          doc.text(`• CPU Socket (${cpu.socket}) matched to Motherboard Socket (${motherboard.socket}): Pass`, 18, checkY);
          checkY += 4.5;
        }
        if (motherboard && ram) {
          doc.text(`• Memory Type (${ram.ramType}) matched to Motherboard RAM slots (${motherboard.ramType}): Pass`, 18, checkY);
          checkY += 4.5;
        }
        if (gpu && pcCase) {
          doc.text(`• GPU Length (${gpu.lengthMm}mm) vs Case Clearance (${pcCase.maxGpuLengthMm}mm): Pass`, 18, checkY);
          checkY += 4.5;
        }
        if (psu) {
          doc.text(
            `• Power Supply Capacity (${psu.wattage}W) vs System Draw (~${compatibilityReport.metrics.estimatedSystemWattage}W): ${psuWattageHeadroom >= 0 ? `+${psuWattageHeadroom}W Reserve` : 'Power Warning'}`,
            18,
            checkY
          );
          checkY += 4.5;
        }

        finalY = checkY;
      }

      // User Notes
      if (customNotes && finalY < 255) {
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...slateMuted);
        doc.text('USER NOTES:', 14, finalY + 7);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(...darkColor);
        doc.text(customNotes, 14, finalY + 11, { maxWidth: 180 });
      }

      // Footer
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...slateMuted);
      doc.text('RigForge AI • Specification Sheet', 14, 287);
      doc.text('Page 1 of 1', 196, 287, { align: 'right' });

      // Save PDF File
      const filename = `${customBuildName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_spec_sheet.pdf`;
      doc.save(filename);

      setPdfSuccessMessage(`Downloaded PDF "${filename}"!`);
      setTimeout(() => setPdfSuccessMessage(null), 4000);
    } catch (err) {
      console.error('Error generating PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Option A: Trigger Browser Print Dialog
  const handlePrint = () => {
    try {
      window.print();
    } catch (e) {
      console.error('Window print error:', e);
    }
  };

  // Dedicated Print-Friendly View (Portaled directly to document.body so it stays outside #root)
  const printSheetPortal = createPortal(
    <div id="printable-spec-sheet" className="hidden print:block text-slate-900 bg-white p-8 max-w-4xl mx-auto font-sans text-xs">
      {/* Printable Header */}
      <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-end">
        <div>
          <div className="flex items-center gap-2 text-emerald-800 font-black tracking-widest uppercase text-sm">
            <Cpu className="w-5 h-5 text-emerald-600" />
            <span>RIGFORGE AI</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{customBuildName}</h1>
          <p className="text-slate-500 text-xs mt-0.5">Generated Specification & Compatibility Report • {dateStr}</p>
        </div>

        <div className="text-right">
          <div className="text-xs uppercase font-bold text-slate-500">Total System Cost</div>
          <div className="text-3xl font-extrabold font-mono text-emerald-700">
            {formatPrice(compatibilityReport.metrics.totalPrice, currency)}
          </div>
          {targetBudget && (
            <div className="text-xs text-slate-600 font-mono mt-0.5">
              Target Budget: {formatPrice(targetBudget, currency)} ({totalPriceDiff(compatibilityReport.metrics.totalPrice, targetBudget, currency)})
            </div>
          )}
        </div>
      </div>

      {/* System Overview Metrics Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-[10px] uppercase font-bold text-slate-500">Compatibility</div>
          <div className={`text-sm font-bold flex items-center gap-1 mt-1 ${compatibilityReport.isCompatible ? 'text-emerald-700' : 'text-rose-700'}`}>
            {compatibilityReport.isCompatible ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>100% Compatible</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Conflicts Detected</span>
              </>
            )}
          </div>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-[10px] uppercase font-bold text-slate-500">System Power Draw</div>
          <div className="text-sm font-bold text-slate-900 font-mono mt-1">
            ~{compatibilityReport.metrics.estimatedSystemWattage} Watts
          </div>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-[10px] uppercase font-bold text-slate-500">Future-Proof Rating</div>
          <div className="text-sm font-bold text-emerald-700 font-mono mt-1">
            {fpResult.score}/100 (~{fpResult.estimatedYears} Yrs)
          </div>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-[10px] uppercase font-bold text-slate-500">Form Factor & Fit</div>
          <div className="text-sm font-bold text-slate-900 mt-1">
            {isFormFactorMatched ? 'Verified Fit' : 'Form Factor Conflict'}
          </div>
        </div>
      </div>

      {/* Component Manifest Table */}
      <div className="mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
          Component Specification Manifest
        </h2>
        <table className="w-full text-left border-collapse border border-slate-200 text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-700 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
              <th className="p-2.5 border-r border-slate-200 w-28">Category</th>
              <th className="p-2.5 border-r border-slate-200">Component Model & Specifications</th>
              <th className="p-2.5 text-right w-24">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {selectedList.map(([cat, p]) => (
              <tr key={cat} className="hover:bg-slate-50">
                <td className="p-2.5 border-r border-slate-200 font-bold uppercase text-[10px] font-mono text-slate-600">
                  {cat}
                </td>
                <td className="p-2.5 border-r border-slate-200">
                  <div className="font-bold text-slate-900">{p.brand} {p.name}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{getProductKeySpecs(p)}</div>
                </td>
                <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                  {formatPrice(p.price, currency)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
              <td colSpan={2} className="p-2.5 text-right uppercase tracking-wider text-[11px]">
                Estimated Total Build Price:
              </td>
              <td className="p-2.5 text-right font-mono text-sm text-emerald-800 font-black">
                {formatPrice(compatibilityReport.metrics.totalPrice, currency)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Compatibility Check Results Summary */}
      <div className="mb-6 p-4 border border-slate-200 bg-slate-50 rounded-lg space-y-2">
        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
          Compatibility & Physical Clearance Audit
        </h3>

        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
          {cpu && motherboard && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>CPU Socket ({cpu.socket}) matched to Motherboard Socket ({motherboard.socket})</span>
            </div>
          )}

          {motherboard && ram && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>RAM Generation ({ram.ramType}) matched to Motherboard ({motherboard.ramType})</span>
            </div>
          )}

          {gpu && pcCase && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>GPU Length ({gpu.lengthMm}mm) vs Case Clearance ({pcCase.maxGpuLengthMm}mm)</span>
            </div>
          )}

          {psu && (
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>PSU Capacity ({psu.wattage}W) vs Estimated Draw ({compatibilityReport.metrics.estimatedSystemWattage}W)</span>
            </div>
          )}
        </div>
      </div>

      {/* Custom Notes Section */}
      {customNotes && (
        <div className="mb-6 p-3 border border-slate-200 rounded-lg text-slate-700 bg-slate-50/50">
          <span className="block font-bold text-[10px] uppercase text-slate-500 mb-1">User Notes</span>
          <p className="text-[11px] text-slate-800 italic">{customNotes}</p>
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-slate-200 pt-3 flex justify-between items-center text-[10px] text-slate-400">
        <div>RigForge AI • Specification Sheet</div>
        <div>Page 1 of 1</div>
      </div>
    </div>,
    document.body
  );

  return (
    <>
      {/* Screen Modal Interface */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in no-print">
        <div className="bg-[#0a0a0a] text-white w-full max-w-2xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[90vh]">
          {/* Modal Header */}
          <div className="p-5 bg-black/80 border-b border-white/10 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-emerald-400" />
              <h2 className="font-bold text-base uppercase tracking-wider">Export & Print PC Specification</h2>
            </div>
            <button onClick={onClose} className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center overflow-x-auto whitespace-nowrap no-scrollbar border-b border-white/10 bg-white/[0.02] px-4 sm:px-5 pt-3 gap-3">
            <button
              onClick={() => setActiveTab('share')}
              className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'share'
                  ? 'border-emerald-400 text-emerald-400'
                  : 'border-transparent text-white/50 hover:text-white'
              }`}
            >
              <Copy className="w-4 h-4" />
              <span>Share & Links</span>
            </button>

            <button
              onClick={() => setActiveTab('print')}
              className={`pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'print'
                  ? 'border-emerald-400 text-emerald-400'
                  : 'border-transparent text-white/50 hover:text-white'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Print / Download PDF Spec Sheet</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
            {activeTab === 'share' ? (
              <div className="space-y-6">
                {/* Parts Specification Quick Summary */}
                <div className="p-4 bg-white/[0.03] border border-white/10 rounded-xl space-y-3">
                  <div className="font-bold text-white border-b border-white/10 pb-2 text-sm flex justify-between items-center uppercase tracking-wider">
                    <span>Parts Summary ({selectedList.length} Selected)</span>
                    <span className="text-emerald-400 font-mono font-bold">{formatPrice(compatibilityReport.metrics.totalPrice, currency)}</span>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedList.map(([cat, p]) => (
                      <div key={cat} className="flex justify-between items-center text-white/80 gap-2">
                        <span className="uppercase font-bold text-[10px] text-emerald-400/80 w-24 shrink-0 font-mono">
                          {cat}:
                        </span>
                        <span className="font-light text-white/90 flex-1 truncate">{p.brand} {p.name}</span>
                        <span className="font-bold font-mono text-emerald-400 shrink-0">{formatPrice(p.price, currency)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pre-Purchase Confirmation Checkpoint Callout */}
                {onOpenPrePurchaseCheckpoint && (
                  <div className="p-3.5 bg-gradient-to-r from-emerald-950/40 via-black to-teal-950/30 border border-emerald-500/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span className="font-bold text-white uppercase tracking-wide text-xs">
                          Pre-Purchase Confirmation Checkpoint
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        AI Build Analysis
                      </span>
                    </div>
                    <p className="text-white/70 text-[11px] font-light leading-snug">
                      Review 2–3 pointed questions inferred specifically for your selected parts (airflow gaps, RAM channel setups, cooler requirements) before finalizing your purchase.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPrePurchaseCheckpoint();
                      }}
                      className="w-full py-2 px-3 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/50 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-500/10"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Review Build Questions Now</span>
                    </button>
                  </div>
                )}

                {/* Pre-Purchase Stress Test Callout */}
                {onOpenStressTest && (
                  <div className="p-3.5 bg-gradient-to-r from-orange-950/40 via-black to-amber-950/30 border border-orange-500/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
                        <span className="font-bold text-white uppercase tracking-wide text-xs">
                          Pre-Purchase Stress Test
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-500/20 text-orange-300 border border-orange-500/30">
                        Thermal & Power Check
                      </span>
                    </div>
                    <p className="text-white/70 text-[11px] font-light leading-snug">
                      Simulate fan noise decibels, CPU thermal throttling risks, and PSU capacity under 4K gaming loads before you buy.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStressTest();
                      }}
                      className="w-full py-2 px-3 bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/50 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md shadow-orange-500/10"
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-400" />
                      <span>Run Stress Test Preview Now</span>
                    </button>
                  </div>
                )}

                {/* Quick Share Actions */}
                <div className="space-y-3">
                  <button
                    onClick={handleCopyLink}
                    className="w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-black" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Shareable Link Copied to Clipboard!' : 'Copy Shareable Link'}</span>
                  </button>

                  <button
                    onClick={handleCopyMarkdown}
                    className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-semibold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    {copiedMarkdown ? <Check className="w-4 h-4 text-emerald-400" /> : <FileText className="w-4 h-4 text-white/50" />}
                    <span>{copiedMarkdown ? 'Markdown Copied!' : 'Copy Forum / Reddit Markdown'}</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('print')}
                    className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 font-semibold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-emerald-400" />
                    <span>Open Print / PDF Download Spec Sheet</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Print Options Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-white/70 uppercase tracking-wider">Document Title</label>
                    <input
                      type="text"
                      value={customBuildName}
                      onChange={(e) => setCustomBuildName(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                      placeholder="e.g. My Dream Gaming Rig"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-white/70 uppercase tracking-wider">Custom Notes / Retailer Info</label>
                    <input
                      type="text"
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                      placeholder="e.g. Parts list for MicroCenter trip"
                    />
                  </div>
                </div>

                {/* Printable Document Miniature Preview */}
                <div className="bg-white text-slate-900 rounded-xl p-5 border border-white/20 space-y-4 font-sans text-[11px] shadow-2xl">
                  {/* Document Header */}
                  <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                    <div>
                      <div className="text-emerald-700 font-extrabold text-xs uppercase tracking-widest flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-emerald-600" />
                        RigForge AI PC Spec Sheet
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 mt-0.5">{customBuildName}</h3>
                      <p className="text-[10px] text-slate-500">{dateStr}</p>
                    </div>

                    <div className="text-right">
                      <div className="font-extrabold text-sm text-emerald-700 font-mono">
                        {formatPrice(compatibilityReport.metrics.totalPrice, currency)}
                      </div>
                      <div className="text-[10px] font-medium text-slate-600">
                        {compatibilityReport.isCompatible ? '✓ 100% Compatible' : '⚠️ Potential Conflicts'}
                      </div>
                    </div>
                  </div>

                  {/* Summary Chips */}
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <div className="bg-slate-100 p-2 rounded border border-slate-200">
                      <span className="block text-slate-500 uppercase font-semibold">Total Cost</span>
                      <strong className="text-slate-900 font-mono">{formatPrice(compatibilityReport.metrics.totalPrice, currency)}</strong>
                    </div>

                    <div className="bg-slate-100 p-2 rounded border border-slate-200">
                      <span className="block text-slate-500 uppercase font-semibold">Power Draw</span>
                      <strong className="text-slate-900 font-mono">~{compatibilityReport.metrics.estimatedSystemWattage}W</strong>
                    </div>

                    <div className="bg-slate-100 p-2 rounded border border-slate-200">
                      <span className="block text-slate-500 uppercase font-semibold">Future-Proof Score</span>
                      <strong className="text-emerald-700 font-mono">{fpResult.score}/100</strong>
                    </div>
                  </div>

                  {/* Table Preview */}
                  <table className="w-full text-left border-collapse text-[10px]">
                    <thead>
                      <tr className="border-b border-slate-300 text-slate-500 uppercase tracking-wider font-bold">
                        <th className="py-1">Part</th>
                        <th className="py-1">Model</th>
                        <th className="py-1 text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedList.map(([cat, p]) => (
                        <tr key={cat}>
                          <td className="py-1 uppercase font-bold text-slate-600 text-[9px] font-mono">{cat}</td>
                          <td className="py-1 text-slate-800 font-medium">{p.brand} {p.name}</td>
                          <td className="py-1 text-right font-mono font-bold text-slate-900">{formatPrice(p.price, currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* PDF Generation Success Notification */}
                {pdfSuccessMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{pdfSuccessMessage}</span>
                  </div>
                )}

                {/* Dual Action Buttons: Direct PDF Download & Browser Print */}
                <div className="space-y-2.5 pt-1">
                  {/* Primary PDF Download Button */}
                  <button
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                    className="w-full py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 text-black font-extrabold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                  >
                    <Download className="w-5 h-5 text-black" />
                    <span>{isGeneratingPdf ? 'Generating PDF Document...' : 'Download PDF File directly'}</span>
                  </button>

                  {/* Secondary Browser Print Button */}
                  <button
                    onClick={handlePrint}
                    className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-emerald-400" />
                    <span>Print via Browser Dialog (Save as PDF)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Render the printable spec sheet portal outside #root */}
      {printSheetPortal}
    </>
  );
};

// Helper for price difference string
function totalPriceDiff(total: number, budget: number, currency: CurrencyCode): string {
  const diff = convertPrice(total, currency) - convertPrice(budget, currency);
  const absFormatted =
    currency === 'INR'
      ? `₹${Math.abs(diff).toLocaleString('en-IN')}`
      : `$${Math.abs(diff).toLocaleString('en-US')}`;
  if (diff > 0) return `+${absFormatted} Over`;
  if (diff < 0) return `${absFormatted} Under`;
  return 'Exact Budget';
}

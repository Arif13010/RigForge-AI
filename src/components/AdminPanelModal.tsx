import React, { useState } from 'react';
import {
  X,
  Plus,
  Upload,
  Trash2,
  Edit2,
  Save,
  RefreshCw,
  Check,
  Download,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { CategoryType, PricingMeta, Product } from '../types';
import { CurrencyCode, formatPrice } from '../utils/currency';
import {
  generateSampleCsvTemplate,
  generateSampleJsonTemplate,
  BulkImportReport,
} from '../utils/bulkImportHelper';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  currency?: CurrencyCode;
  pricingMeta?: PricingMeta | null;
  onRefreshCatalog: () => void;
  onRefreshPricing?: () => Promise<void>;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  products,
  currency = 'INR',
  pricingMeta,
  onRefreshCatalog,
  onRefreshPricing,
}) => {
  const [activeTab, setActiveTab] = useState<'manage' | 'add' | 'bulk'>('manage');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  
  // Bulk import states
  const [importInputType, setImportInputType] = useState<'file' | 'text'>('file');
  const [bulkText, setBulkText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importReport, setImportReport] = useState<BulkImportReport | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New product form state
  const [newCategory, setNewCategory] = useState<CategoryType>('cpu');
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newPrice, setNewPrice] = useState<number>(100);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSocket, setNewSocket] = useState('AM5');
  const [newRamType, setNewRamType] = useState<'DDR4' | 'DDR5'>('DDR5');
  const [newFormFactor, setNewFormFactor] = useState<'ATX' | 'mATX' | 'ITX'>('ATX');

  if (!isOpen) return null;

  const handleStartEdit = (product: Product) => {
    setEditingId(product.id);
    setEditPrice(product.price);
  };

  const handleSavePrice = async (product: Product) => {
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: editPrice }),
      });
      if (res.ok) {
        setEditingId(null);
        onRefreshCatalog();
        setStatusMsg(`Updated price for ${product.name}`);
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product from the catalog?')) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onRefreshCatalog();
        setStatusMsg('Product removed from catalog.');
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newBrand) return;

    const id = `${newCategory}-${Date.now()}`;
    const base = {
      id,
      name: newName,
      brand: newBrand,
      category: newCategory,
      price: newPrice,
      imageUrl:
        newImageUrl ||
        'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=600&auto=format&fit=crop&q=80',
      description: newDesc || 'Custom admin component.',
      lastUpdated: new Date().toISOString(),
      estimated: false,
      stockStatus: 'In Stock' as const,
    };

    let fullProduct: any = { ...base };
    if (newCategory === 'cpu') {
      fullProduct = { ...base, socket: newSocket, cores: 8, threads: 16, tdpWatts: 105 };
    } else if (newCategory === 'motherboard') {
      fullProduct = { ...base, socket: newSocket, formFactor: newFormFactor, ramType: newRamType };
    } else if (newCategory === 'ram') {
      fullProduct = { ...base, ramType: newRamType, capacityGb: 32, speedMhz: 6000 };
    }

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fullProduct),
      });

      if (res.ok) {
        onRefreshCatalog();
        setStatusMsg(`Added ${newName} to catalog.`);
        setNewName('');
        setNewBrand('');
        setActiveTab('manage');
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setFileContent(content);
    };
    reader.readAsText(file);
  };

  const handleExecuteBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const contentToProcess = importInputType === 'file' ? fileContent : bulkText;

    if (!contentToProcess || !contentToProcess.trim()) {
      alert('Please select a CSV/JSON file or paste product data before executing import.');
      return;
    }

    setIsSubmitting(true);
    setImportReport(null);

    try {
      const res = await fetch('/api/products/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText: contentToProcess }),
      });

      const data = await res.json();
      if (res.ok && data.report) {
        setImportReport(data.report);
        onRefreshCatalog();
        setStatusMsg(
          `Import Processed! Succeeded: ${data.report.successCount} (${data.report.createdCount} created, ${data.report.updatedCount} updated), Failed: ${data.report.failedCount}`
        );
      } else {
        alert(data.error || 'Failed to process bulk import');
      }
    } catch (err: any) {
      alert(`Error during bulk import: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const csvContent = generateSampleCsvTemplate();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'pc_builder_catalog_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSampleJson = () => {
    const jsonContent = generateSampleJsonTemplate();
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'pc_builder_catalog_template.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a0a0a] text-white w-full max-w-4xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col h-[85vh]">
        {/* Modal Header */}
        <div className="p-5 bg-black/60 border-b border-white/10 text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              <span>Catalog Admin & Scale Import Tool</span>
            </h2>
            <p className="text-xs text-white/50">
              Bulk import hundreds/thousands of components via CSV/JSON with upsert & row validation
            </p>
          </div>
          <button onClick={onClose} className="p-1 text-white/40 hover:text-white rounded-lg transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center overflow-x-auto whitespace-nowrap no-scrollbar border-b border-white/10 bg-black/40 px-4 sm:px-6 pt-3 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('manage')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'manage'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Catalog Items ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('bulk')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'bulk'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Bulk CSV / JSON Import</span>
          </button>

          <button
            onClick={() => setActiveTab('add')}
            className={`pb-3 px-3 flex items-center gap-2 border-b-2 uppercase tracking-wider transition-colors cursor-pointer ${
              activeTab === 'add'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-white/50 hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Item</span>
          </button>
        </div>

        {statusMsg && (
          <div className="mx-6 mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'manage' && (
            <div className="space-y-3">
              <div className="p-3 bg-white/[0.03] border border-white/10 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 text-white/70 font-mono text-[11px]">
                  <div>
                    Live FX: <strong className="text-emerald-400">₹{pricingMeta?.usdToInrRate?.toFixed(2) || '93.00'} / $1</strong>
                    {pricingMeta?.fxSource ? <span className="text-white/40"> ({pricingMeta.fxSource})</span> : null}
                  </div>
                  <div className="text-white/50">
                    Catalog synced: {pricingMeta?.catalogUpdatedAt ? new Date(pricingMeta.catalogUpdatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Dec 20, 2026'}
                    {' · '}Daily auto-sync runs via GitHub Actions
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {onRefreshPricing && (
                    <button
                      type="button"
                      onClick={async () => {
                        setIsSubmitting(true);
                        await onRefreshPricing();
                        setIsSubmitting(false);
                        setStatusMsg('Live USD/INR rate and catalog metadata refreshed.');
                        setTimeout(() => setStatusMsg(null), 3000);
                      }}
                      disabled={isSubmitting}
                      className="px-3 py-1.5 bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer font-semibold"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                      <span>Sync Live FX</span>
                    </button>
                  )}
                  <button
                    onClick={onRefreshCatalog}
                    className="px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-white/10 rounded-xl max-h-[50vh] overflow-y-auto">
                <table className="w-full text-left text-xs text-white/80">
                  <thead className="bg-black/80 text-white/50 font-bold uppercase tracking-wider border-b border-white/10 text-[10px] sticky top-0 z-10 backdrop-blur-md">
                    <tr>
                      <th className="p-3">Category</th>
                      <th className="p-3">Brand & Name</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {products.map((p, idx) => {
                      const isEditing = editingId === p.id;
                      return (
                        <tr key={p.id ? `${p.id}-${idx}` : `prod-${idx}`} className="hover:bg-white/[0.02]">
                          <td className="p-3 uppercase font-bold text-[10px] text-emerald-400">
                            {p.category}
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-white">{p.name}</div>
                            <div className="text-[11px] text-white/40">{p.brand}</div>
                          </td>
                          <td className="p-3 font-bold font-mono text-emerald-400">
                            {isEditing ? (
                              <input
                                type="number"
                                value={editPrice}
                                onChange={(e) => setEditPrice(Number(e.target.value))}
                                className="w-20 p-1 bg-black border border-emerald-500 rounded text-xs font-bold text-white font-mono"
                              />
                            ) : (
                              <span>{formatPrice(p.price, currency)}</span>
                            )}
                          </td>
                          <td className="p-3 text-[11px]">
                            {p.estimated ? (
                              <span className="text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20 text-[10px] font-semibold">
                                Estimated
                              </span>
                            ) : (
                              <span className="text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20 text-[10px] font-semibold">
                                Live/Imported
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              {isEditing ? (
                                <button
                                  onClick={() => handleSavePrice(p)}
                                  className="p-1 bg-emerald-500 text-black rounded hover:bg-emerald-400 cursor-pointer"
                                  title="Save price"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleStartEdit(p)}
                                  className="p-1 text-white/40 hover:text-emerald-400 cursor-pointer"
                                  title="Edit price"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-1 text-white/40 hover:text-rose-400 cursor-pointer"
                                title="Delete product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'bulk' && (
            <div className="space-y-6 text-xs">
              {/* Template Download Section */}
              <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-white text-sm">Download Ready-to-Fill Sample Templates</h3>
                  <p className="text-white/60 text-xs">
                    Use these sample files formatted to match the PC Part Builder catalog schema.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 rounded-xl font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Sample CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSampleJson}
                    className="px-3.5 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Sample JSON</span>
                  </button>
                </div>
              </div>

              {/* Import Source Selector */}
              <form onSubmit={handleExecuteBulkImport} className="space-y-4">
                <div className="flex items-center gap-4 border-b border-white/10 pb-3">
                  <label className="flex items-center gap-2 cursor-pointer text-white font-semibold">
                    <input
                      type="radio"
                      name="importType"
                      checked={importInputType === 'file'}
                      onChange={() => setImportInputType('file')}
                      className="accent-emerald-500"
                    />
                    <span>Upload CSV / JSON File</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-white font-semibold">
                    <input
                      type="radio"
                      name="importType"
                      checked={importInputType === 'text'}
                      onChange={() => setImportInputType('text')}
                      className="accent-emerald-500"
                    />
                    <span>Paste Raw Text (CSV or JSON)</span>
                  </label>
                </div>

                {importInputType === 'file' ? (
                  <div className="border-2 border-dashed border-white/20 hover:border-emerald-500/50 rounded-2xl p-6 text-center bg-white/[0.01] transition-colors">
                    <input
                      type="file"
                      accept=".csv,.json,text/csv,application/json"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="bulk-file-input"
                    />
                    <label htmlFor="bulk-file-input" className="cursor-pointer block space-y-2">
                      <FileText className="w-8 h-8 text-emerald-400 mx-auto" />
                      <div className="font-bold text-white text-sm">
                        {selectedFileName ? `Selected: ${selectedFileName}` : 'Click to select or drag CSV / JSON file'}
                      </div>
                      <p className="text-white/40 text-xs">
                        Supports standard CSV files or JSON arrays with hundreds/thousands of products.
                      </p>
                    </label>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-white/60 mb-1">
                      Paste CSV or JSON Content below:
                    </label>
                    <textarea
                      rows={8}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={`id,sku,name,brand,category,price,socket,ramType,formFactor\ncpu-101,SKU-9900X,AMD Ryzen 9 9900X,AMD,cpu,449,AM5,,\n...`}
                      className="w-full p-3 bg-black text-white/90 font-mono rounded-xl border border-white/10 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider rounded-xl shadow-lg transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isSubmitting ? 'Validating & Processing...' : 'Execute Bulk Import & Upsert'}</span>
                </button>
              </form>

              {/* Import Validation Detailed Report */}
              {importReport && (
                <div className="mt-6 border border-white/10 rounded-2xl bg-black/60 p-4 space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h4 className="font-bold text-white text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Bulk Import Summary Report</span>
                    </h4>
                    <span className="text-xs text-white/50">
                      Total Rows Evaluated: {importReport.totalProcessed}
                    </span>
                  </div>

                  {/* Metrics Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl">
                      <div className="text-white/50 text-[10px] uppercase font-bold">Successful</div>
                      <div className="text-lg font-bold font-mono text-emerald-400">{importReport.successCount}</div>
                    </div>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl">
                      <div className="text-white/50 text-[10px] uppercase font-bold">New Created</div>
                      <div className="text-lg font-bold font-mono text-emerald-400">{importReport.createdCount}</div>
                    </div>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl">
                      <div className="text-white/50 text-[10px] uppercase font-bold">Updated (Upsert)</div>
                      <div className="text-lg font-bold font-mono text-sky-400">{importReport.updatedCount}</div>
                    </div>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl">
                      <div className="text-white/50 text-[10px] uppercase font-bold">Failed Rows</div>
                      <div className={`text-lg font-bold font-mono ${importReport.failedCount > 0 ? 'text-rose-400' : 'text-white/40'}`}>
                        {importReport.failedCount}
                      </div>
                    </div>
                  </div>

                  {/* Detailed Per-Row Log */}
                  <div className="space-y-2">
                    <h5 className="font-bold text-white/80 text-xs uppercase tracking-wider">Per-Row Log Details</h5>
                    <div className="max-h-52 overflow-y-auto border border-white/10 rounded-xl divide-y divide-white/10 bg-black/80">
                      {importReport.rowResults.map((r, i) => (
                        <div key={`import-row-${i}-${r.idOrSku || 'row'}`} className="p-2.5 flex items-start justify-between text-xs gap-3">
                          <div className="flex items-center gap-2 shrink-0">
                            {r.status === 'failed' ? (
                              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                            <span className="font-mono text-white/50 font-bold">Row {r.rowNumber}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-white truncate block">{r.name} ({r.category})</span>
                            <p className={`text-[11px] ${r.status === 'failed' ? 'text-rose-300 font-semibold' : 'text-white/50'}`}>
                              {r.message}
                            </p>
                          </div>
                          <span className="font-mono text-[10px] text-white/40 shrink-0">ID: {r.idOrSku}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'add' && (
            <form onSubmit={handleAddProductSubmit} className="space-y-4 max-w-xl text-xs">
              <div>
                <label className="block font-semibold text-white/60 mb-1 uppercase tracking-wider text-[11px]">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl font-medium text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="cpu" className="bg-black text-white">CPU</option>
                  <option value="motherboard" className="bg-black text-white">Motherboard</option>
                  <option value="ram" className="bg-black text-white">RAM</option>
                  <option value="gpu" className="bg-black text-white">GPU</option>
                  <option value="storage" className="bg-black text-white">Storage</option>
                  <option value="psu" className="bg-black text-white">Power Supply</option>
                  <option value="case" className="bg-black text-white">Case</option>
                  <option value="cooler" className="bg-black text-white">CPU Cooler</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-white/60 mb-1 uppercase tracking-wider text-[11px]">Brand Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AMD, Corsair, ASUS"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-white/60 mb-1 uppercase tracking-wider text-[11px]">Price ($USD)</label>
                  <input
                    type="number"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl font-bold font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-white/60 mb-1 uppercase tracking-wider text-[11px]">Full Product Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AMD Ryzen 7 9800X3D"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-500 text-black font-bold uppercase tracking-wider rounded-xl hover:bg-emerald-400 shadow-md transition-colors cursor-pointer"
              >
                Add Component to Live Catalog
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

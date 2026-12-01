import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  FileCheck,
} from 'lucide-react';

const THEMES = {
  amber: {
    headerIcon: 'bg-amber-100 text-amber-700',
    banner: 'from-amber-50/80 via-amber-50/60 to-sky-50/80 border-amber-100',
    bannerIcon: 'bg-amber-600',
    bannerTitle: 'text-amber-950',
    bannerText: 'text-amber-800/90',
    downloadBtn: 'bg-amber-600 hover:bg-amber-700',
    dropActive: 'border-amber-500 bg-amber-50/40',
    dropIdle: 'hover:border-amber-400 hover:bg-gray-50/50',
    zoneIcon: 'bg-amber-50 border-amber-100 text-amber-600',
    pill: 'text-amber-700 bg-amber-50 border-amber-100',
    primaryBtn: 'bg-amber-600 hover:bg-amber-700',
  },
  emerald: {
    headerIcon: 'bg-emerald-100 text-emerald-700',
    banner: 'from-emerald-50/80 via-emerald-50/60 to-sky-50/80 border-emerald-100',
    bannerIcon: 'bg-emerald-600',
    bannerTitle: 'text-emerald-950',
    bannerText: 'text-emerald-800/90',
    downloadBtn: 'bg-emerald-600 hover:bg-emerald-700',
    dropActive: 'border-emerald-500 bg-emerald-50/40',
    dropIdle: 'hover:border-emerald-400 hover:bg-gray-50/50',
    zoneIcon: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    pill: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-700',
  },
};

const money = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

/**
 * Shared bulk Excel uploader for finance documents (quotations, tax invoices).
 * The parent supplies the template generator, parser and import handler.
 */
export default function BulkExcelUploadModal({
  isOpen,
  onClose,
  onImportSuccess,
  onDownloadTemplate,
  parseFile,
  title,
  subtitle,
  entitySingular = 'Document',
  entityPlural = 'Documents',
  templateFileName = 'AOTMS_Bulk_Template.xlsx',
  accent = 'amber',
}) {
  const theme = THEMES[accent] || THEMES.amber;

  const [file, setFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [filterView, setFilterView] = useState('all'); // 'all' | 'valid' | 'invalid'
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef(null);

  const resetState = () => {
    setFile(null);
    setParsing(false);
    setImporting(false);
    setParseResult(null);
    setErrorMessage('');
    setFilterView('all');
    setIsDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    if (isOpen) resetState();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    resetState();
    if (onClose) onClose();
  };

  const handleFileChange = async (selectedFile) => {
    if (!selectedFile) return;
    const name = selectedFile.name.toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
      setErrorMessage('Please upload a valid Excel file (.xlsx or .xls)');
      return;
    }

    setFile(selectedFile);
    setErrorMessage('');
    setParsing(true);
    setParseResult(null);

    try {
      const result = await parseFile(selectedFile);
      setParseResult(result);
    } catch (err) {
      console.error('Error parsing Excel:', err);
      setErrorMessage(err.message || 'Failed to parse Excel file');
      setParseResult(null);
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmImport = async () => {
    if (!parseResult || parseResult.validCount === 0) {
      setErrorMessage(`No valid ${entityPlural.toLowerCase()} to import`);
      return;
    }

    setImporting(true);
    setErrorMessage('');
    try {
      await onImportSuccess(parseResult.validRows);
      handleClose();
    } catch (err) {
      console.error('Import error:', err);
      setErrorMessage(err.response?.data?.message || err.message || `Failed to save ${entityPlural.toLowerCase()}`);
    } finally {
      setImporting(false);
    }
  };

  const displayedRows = (parseResult?.allRows || []).filter((row) => {
    if (filterView === 'valid') return row.isValid;
    if (filterView === 'invalid') return !row.isValid;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-scaleIn border border-gray-200">
        {/* ── Modal Header ────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${theme.headerIcon}`}>
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base sm:text-lg">{title}</h3>
              <p className="text-xs text-gray-500">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Modal Body ──────────────────────────────────────────────── */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          {/* Template Download Card */}
          <div className={`bg-gradient-to-r ${theme.banner} border p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}>
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-lg text-white flex items-center justify-center flex-shrink-0 mt-0.5 ${theme.bannerIcon}`}>
                <Download className="w-4 h-4" />
              </div>
              <div>
                <h4 className={`font-bold text-sm ${theme.bannerTitle}`}>Step 1: Download the bulk template</h4>
                <p className={`text-xs leading-relaxed ${theme.bannerText}`}>
                  Only the essential fields are kept. One row is one line item — repeat the same document number on extra rows to add more items to a single {entitySingular.toLowerCase()}.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className={`px-4 py-2 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-colors cursor-pointer flex-shrink-0 ${theme.downloadBtn}`}
            >
              <Download className="w-4 h-4" /> Download Template
            </button>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
              <button onClick={() => setErrorMessage('')} className="text-rose-500 hover:text-rose-700">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Step 2: Upload Zone */}
          {!parseResult && (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer bg-white ${
                isDragOver ? theme.dropActive : `border-gray-300 ${theme.dropIdle}`
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
                className="hidden"
              />
              <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-3 ${theme.zoneIcon}`}>
                {parsing ? <RefreshCw className="w-7 h-7 animate-spin" /> : <Upload className="w-7 h-7" />}
              </div>
              <h4 className="font-bold text-sm text-gray-900 mb-1">
                {parsing ? 'Reading & validating Excel data...' : 'Step 2: Upload the completed Excel file'}
              </h4>
              <p className="text-xs text-gray-500 mb-3">
                Drag and drop your spreadsheet (.xlsx, .xls) here, or click to browse
              </p>
              <span className={`inline-block text-[11px] font-semibold px-3 py-1 rounded-full border ${theme.pill}`}>
                {file ? file.name : 'Supported formats: .xlsx, .xls'}
              </span>
            </div>
          )}

          {/* Step 3: Validation Summary & Row Review */}
          {parseResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-white rounded-xl border border-gray-200 shadow-xs">
                  <div className="text-[11px] font-semibold text-gray-500">{entityPlural}</div>
                  <div className="text-xl font-bold text-gray-900 mt-1">{parseResult.totalRows}</div>
                </div>
                <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 shadow-xs">
                  <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                  </div>
                  <div className="text-xl font-bold text-emerald-800 mt-1">{parseResult.validCount}</div>
                </div>
                <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 shadow-xs">
                  <div className="text-[11px] font-semibold text-rose-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Invalid
                  </div>
                  <div className="text-xl font-bold text-rose-800 mt-1">{parseResult.invalidCount}</div>
                </div>
                <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 shadow-xs">
                  <div className="text-[11px] font-semibold text-amber-700">Line Items</div>
                  <div className="text-xl font-bold text-amber-800 mt-1">{parseResult.lineItemCount}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-gray-600 mr-1">Filter view:</span>
                  <button
                    type="button"
                    onClick={() => setFilterView('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      filterView === 'all' ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    All ({parseResult.totalRows})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterView('valid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      filterView === 'valid' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    Ready ({parseResult.validCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterView('invalid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      filterView === 'invalid' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    Invalid ({parseResult.invalidCount})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={resetState}
                  className="text-xs font-semibold text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Upload another file
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold text-[10.5px] sticky top-0 z-10">
                      <tr>
                        <th className="py-2.5 px-3">Row</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Doc No</th>
                        <th className="py-2.5 px-3">Client</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3 text-center">Items</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                        <th className="py-2.5 px-3">Issues</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {displayedRows.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-6 text-gray-400 text-xs">
                            No records matching filter
                          </td>
                        </tr>
                      ) : (
                        displayedRows.map((row) => (
                          <tr key={`${row.rowNumber}-${row.data.invoice_number}`} className={`hover:bg-gray-50 transition-colors ${!row.isValid ? 'bg-rose-50/30' : ''}`}>
                            <td className="py-2.5 px-3 text-gray-500 font-bold">#{row.rowNumber}</td>
                            <td className="py-2.5 px-3">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-100 text-emerald-800">
                                  <CheckCircle2 className="w-3 h-3" /> Ready
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-100 text-rose-800">
                                  <AlertCircle className="w-3 h-3" /> Invalid
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-800">{row.data.invoice_number || '—'}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{row.data.client_name || '—'}</td>
                            <td className="py-2.5 px-3 text-gray-700">{row.data.invoice_date || '—'}</td>
                            <td className="py-2.5 px-3 text-center font-medium text-gray-700">{row.data.items_count || 0}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                              {row.isValid ? money(row.calculated?.total_amount) : '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              {row.errors.length > 0 ? (
                                <div className="space-y-0.5">
                                  {row.errors.map((err, i) => (
                                    <span key={i} className="inline-block px-1.5 py-0.5 mr-1 mb-0.5 rounded text-[10px] font-medium bg-rose-100 text-rose-700">
                                      {err}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-gray-400 text-[11px]">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Modal Footer ────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white">
          <div className="text-xs text-gray-500">
            {parseResult ? (
              <span>
                {parseResult.validCount} of {parseResult.totalRows} {entityPlural.toLowerCase()} ready for generation
              </span>
            ) : (
              <span>Upload an Excel file to see live validation</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            {parseResult && (
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={parseResult.validCount === 0 || importing}
                className={`px-5 py-2 rounded-xl text-white font-semibold text-xs flex items-center gap-2 transition-colors shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${theme.primaryBtn}`}
              >
                {importing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Generating & saving...
                  </>
                ) : (
                  <>
                    <FileCheck className="w-4 h-4" />
                    Generate & save {parseResult.validCount} {parseResult.validCount === 1 ? entitySingular : entityPlural}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

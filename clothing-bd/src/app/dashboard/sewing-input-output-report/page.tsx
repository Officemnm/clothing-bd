'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChartBarIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

interface LineData {
  unit: string;
  line: string;
  item: string;
  inputTotal: number;
  outputTotal: number;
  lineWip: number;
  rejection: number;
}

interface MetaData {
  jobNo: string;
  style: string;
  buyer: string;
  item: string;
  season: string;
  intRef: string;
  jobQty: string;
  planCutQty: string;
  cutPercentage: string;
  lastShipDate: string;
  cuttingClose: string;
  jobClose: string;
}

interface SizeBreakdown {
  size: string;
  colorQty: number;
  inputQty: number;
  outputQty: number;
}

interface ColorWiseData {
  color: string;
  poNo: string;
  sizes: SizeBreakdown[];
  inputTotal: number;
  outputTotal: number;
  lineWip: number;
  rejection: number;
}

interface LineDetailData {
  unit: string;
  line: string;
  item: string;
  colors: ColorWiseData[];
  grandTotal: {
    inputTotal: number;
    outputTotal: number;
    lineWip: number;
    rejection: number;
  };
}

export default function SewingInputOutputReportPage() {
  const [bookingNo, setBookingNo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [lines, setLines] = useState<LineData[]>([]);
  const [selectedLine, setSelectedLine] = useState<string | null>(null);
  const [lineDetail, setLineDetail] = useState<LineDetailData | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingNo.trim()) {
      setError('Please enter a booking number');
      return;
    }

    setIsLoading(true);
    setError('');
    setLines([]);
    setMeta(null);
    setSelectedLine(null);
    setLineDetail(null);

    try {
      const response = await fetch('/api/sewing-input-output', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingNo: bookingNo.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        setMeta(data.meta);
        setLines(data.lines);
        if (data.lines.length === 0) {
          setError('No lines found for this booking number');
        }
      } else {
        setError(data.message || 'Failed to fetch data');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLineSelect = async (line: string) => {
    setSelectedLine(line);
    setLineDetail(null);
    setIsLoadingDetail(true);

    try {
      const response = await fetch('/api/sewing-input-output', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingNo: bookingNo.trim(), lineNo: line }),
      });

      const data = await response.json();

      if (data.success && data.lineDetail) {
        setLineDetail(data.lineDetail);
      } else {
        setError('Failed to load line details');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-8 bg-slate-800 rounded-full"
                    animate={{ scaleY: [0.4, 1, 0.4], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
                  />
                ))}
              </div>
              <p className="text-sm font-medium text-slate-600">Fetching Lines...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center">
            <ChartBarIcon className="w-5 h-5 text-slate-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Sewing Input & Output Report</h1>
            <p className="text-xs text-slate-500">View line-wise sewing production data</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Search Form */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-lg border border-slate-200"
        >
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Search Booking</h2>
          </div>

          <form onSubmit={handleSubmit} className="p-4">
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Booking Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={bookingNo}
                onChange={(e) => { setBookingNo(e.target.value.toUpperCase()); setError(''); }}
                placeholder="e.g., 502/2600"
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 focus:bg-white transition-all placeholder:text-slate-400"
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="mb-4 text-sm text-red-600"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={isLoading || !bookingNo.trim()}
              whileTap={{ scale: 0.98 }}
              className={`w-full h-10 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all ${
                isLoading || !bookingNo.trim()
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-800 text-white hover:bg-slate-700'
              }`}
            >
              <MagnifyingGlassIcon className="w-4 h-4" />
              Search Lines
            </motion.button>
          </form>

          {/* Meta Information */}
          {meta && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-4 pb-4"
            >
              <div className="bg-slate-50 rounded-lg p-3 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 mb-2">Job Information</h3>
                <div className="space-y-1.5">
                  {[
                    { label: 'Job No', value: meta.jobNo },
                    { label: 'Style', value: meta.style },
                    { label: 'Buyer', value: meta.buyer },
                    { label: 'Item', value: meta.item },
                    { label: 'Job Qty', value: meta.jobQty },
                  ].map((item, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-slate-500">{item.label}:</span>
                      <span className="font-medium text-slate-700">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Lines List */}
        <div className="lg:col-span-2">
          {lines.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg border border-slate-200"
            >
              <div className="px-4 py-3 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-800">
                  Available Lines ({lines.length})
                </h2>
              </div>

              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {lines.map((line, idx) => (
                  <motion.button
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleLineSelect(line.line)}
                    className={`group relative p-4 rounded-xl border-2 transition-all text-left overflow-hidden ${
                      selectedLine === line.line
                        ? 'border-slate-800 bg-slate-50 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                    }`}
                  >
                    {/* Circular Line Badge */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`flex items-center justify-center w-14 h-14 rounded-full font-bold text-lg transition-all ${
                        selectedLine === line.line
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'
                      }`}>
                        {line.line}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-slate-500 truncate">{line.unit}</div>
                        <div className="text-sm font-semibold text-slate-700 truncate">{line.item}</div>
                      </div>
                      
                      {selectedLine === line.line && (
                        <CheckCircleIcon className="w-5 h-5 text-slate-800 flex-shrink-0" />
                      )}
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-blue-50 rounded-lg px-3 py-2">
                        <div className="text-blue-600 font-medium">Input</div>
                        <div className="text-slate-800 font-bold">{line.inputTotal.toLocaleString()}</div>
                      </div>
                      <div className="bg-green-50 rounded-lg px-3 py-2">
                        <div className="text-green-600 font-medium">Output</div>
                        <div className="text-slate-800 font-bold">{line.outputTotal.toLocaleString()}</div>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Line Detail */}
          {selectedLine && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 bg-white rounded-lg border border-slate-200"
            >
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  Line {selectedLine} - Details
                </h2>
                {isLoadingDetail && (
                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-6 bg-slate-800 rounded-full"
                        animate={{ scaleY: [0.4, 1, 0.4], opacity: [0.4, 1, 0.4] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {lineDetail && (
                <div className="p-4">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-4 gap-3 mb-6">
                    {[
                      { label: 'Input', value: lineDetail.grandTotal.inputTotal, color: 'blue' },
                      { label: 'Output', value: lineDetail.grandTotal.outputTotal, color: 'green' },
                      { label: 'WIP', value: lineDetail.grandTotal.lineWip, color: 'amber' },
                      { label: 'Rejection', value: lineDetail.grandTotal.rejection, color: 'red' },
                    ].map((item, i) => (
                      <div key={i} className="bg-slate-50 rounded-lg p-3">
                        <div className="text-xs text-slate-500 mb-1">{item.label}</div>
                        <div className="text-xl font-bold text-slate-800">
                          {item.value.toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Color-wise Breakdown */}
                  <div className="space-y-4">
                    {lineDetail.colors.map((color, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden">
                        <div className="bg-slate-100 px-4 py-2">
                          <div className="font-semibold text-sm text-slate-800">{color.color}</div>
                          <div className="text-xs text-slate-500">PO: {color.poNo}</div>
                        </div>
                        <div className="p-4">
                          <div className="grid grid-cols-4 gap-4 text-sm">
                            <div>
                              <div className="text-xs text-slate-500 mb-1">Input</div>
                              <div className="font-semibold text-slate-800">{color.inputTotal.toLocaleString()}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">Output</div>
                              <div className="font-semibold text-slate-800">{color.outputTotal.toLocaleString()}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">WIP</div>
                              <div className="font-semibold text-amber-600">{color.lineWip.toLocaleString()}</div>
                            </div>
                            <div>
                              <div className="text-xs text-slate-500 mb-1">Rejection</div>
                              <div className="font-semibold text-red-600">{color.rejection.toLocaleString()}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!lineDetail && !isLoadingDetail && (
                <div className="p-8 text-center text-slate-500 text-sm">
                  Failed to load details for this line
                </div>
              )}
            </motion.div>
          )}

          {lines.length === 0 && !isLoading && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-200 flex items-center justify-center">
                <MagnifyingGlassIcon className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm text-slate-600">
                Enter a booking number to search for sewing lines
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

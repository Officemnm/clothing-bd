'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChartBarIcon,
  MagnifyingGlassIcon,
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

interface FloorData {
  floor: string;
  lines: LineData[];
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

export default function SewingInputOutputReportPage() {
  const router = useRouter();
  const [bookingNo, setBookingNo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState<MetaData | null>(null);
  const [floors, setFloors] = useState<FloorData[]>([]);
  const [selectedFloor, setSelectedFloor] = useState<string | null>(null);
  const [selectedLine, setSelectedLine] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingNo.trim()) {
      setError('Please enter a booking number');
      return;
    }

    setIsLoading(true);
    setError('');
    setFloors([]);
    setMeta(null);
    setSelectedFloor(null);
    setSelectedLine(null);

    try {
      const response = await fetch('/api/sewing-input-output', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingNo: bookingNo.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        setMeta(data.meta);
        
        // Group lines by floor
        const linesData: LineData[] = data.lines;
        const floorMap = new Map<string, LineData[]>();
        
        linesData.forEach(line => {
          if (!floorMap.has(line.unit)) {
            floorMap.set(line.unit, []);
          }
          floorMap.get(line.unit)!.push(line);
        });
        
        const floorsData: FloorData[] = Array.from(floorMap.entries()).map(([floor, lines]) => ({
          floor,
          lines
        }));
        
        setFloors(floorsData);
        
        if (floorsData.length === 0) {
          setError('No floors found for this booking number');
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

  const handleLineSelect = (line: string) => {
    setSelectedLine(line);
    
    // Use Next.js router for client-side navigation (no page reload)
    const params = new URLSearchParams({
      bookingNo: bookingNo.trim(),
      lineNo: line,
    });
    
    router.push(`/sewing-input-output-preview?${params.toString()}`);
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

        {/* Floors & Lines List */}
        <div className="lg:col-span-2">
          {floors.length > 0 && !selectedFloor && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg border border-slate-200"
            >
              <div className="px-4 py-3 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-800">
                  Available Floors ({floors.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Select a floor to view its lines</p>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {floors.map((floor, idx) => (
                    <motion.button
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.08 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedFloor(floor.floor)}
                      className="group p-5 bg-gradient-to-br from-slate-50 to-slate-100 hover:from-slate-800 hover:to-slate-700 border border-slate-200 hover:border-slate-800 rounded-xl transition-all shadow-sm hover:shadow-md"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-white group-hover:bg-slate-900 flex items-center justify-center transition-colors">
                          <ChartBarIcon className="w-5 h-5 text-slate-700 group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-200 group-hover:bg-slate-900 text-slate-700 group-hover:text-white transition-colors">
                          {floor.lines.length} Lines
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-800 group-hover:text-white transition-colors text-left">
                        {floor.floor}
                      </h3>
                      <p className="text-xs text-slate-500 group-hover:text-slate-300 transition-colors text-left mt-1">
                        Click to view lines
                      </p>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {selectedFloor && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg border border-slate-200"
            >
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-800">
                    {selectedFloor}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {floors.find(f => f.floor === selectedFloor)?.lines.length} lines available
                  </p>
                </div>
                <button
                  onClick={() => setSelectedFloor(null)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-800 underline"
                >
                  ← Back to Floors
                </button>
              </div>

              <div className="p-6">
                <div className="flex flex-wrap gap-3">
                  {floors
                    .find(f => f.floor === selectedFloor)
                    ?.lines.map((line, idx) => (
                      <motion.button
                        key={idx}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.05 }}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleLineSelect(line.line)}
                        className="group relative"
                        title={`Input: ${line.inputTotal.toLocaleString()}, Output: ${line.outputTotal.toLocaleString()}`}
                      >
                        {/* Circular Badge */}
                        <div className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center shadow-md hover:shadow-lg transition-all">
                          <span className="text-white font-bold text-lg">{line.line}</span>
                        </div>
                        
                        {/* Hover Tooltip */}
                        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          <div className="bg-slate-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                            Line {line.line}
                          </div>
                        </div>
                      </motion.button>
                    ))}
                </div>
              </div>
            </motion.div>
          )}

          {floors.length === 0 && !isLoading && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-200 flex items-center justify-center">
                <MagnifyingGlassIcon className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm text-slate-600">
                Enter a booking number to search for sewing floors
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChartBarIcon,
  MagnifyingGlassIcon,
  BuildingOffice2Icon,
  ArrowLeftIcon,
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

        // Keep the existing ERP response grouping logic unchanged.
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

    // Keep the existing preview navigation and URL parameters unchanged.
    const params = new URLSearchParams({
      bookingNo: bookingNo.trim(),
      lineNo: line,
    });

    router.push(`/sewing-input-output-preview?${params.toString()}`);
  };

  return (
    <div className="max-w-xl mx-auto">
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
            <h1 className="text-xl font-bold text-slate-800">Sewing Input &amp; Output Report</h1>
            <p className="text-xs text-slate-500">View line-wise sewing production data</p>
          </div>
        </div>
      </motion.div>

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
      </motion.div>

      {meta && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 bg-white rounded-lg border border-slate-200"
        >
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Job Information</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 p-4">
            {[
              { label: 'Job No', value: meta.jobNo },
              { label: 'Style', value: meta.style },
              { label: 'Buyer', value: meta.buyer },
              { label: 'Item', value: meta.item },
              { label: 'Job Qty', value: meta.jobQty },
            ].map((item) => (
              <div key={item.label} className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-xs">
                <span className="text-slate-500">{item.label}</span>
                <span className="text-right font-medium text-slate-700">{item.value || '—'}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {floors.length > 0 && !selectedFloor && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 bg-white rounded-lg border border-slate-200"
        >
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Available Floors ({floors.length})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Select a floor to view its lines</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
            {floors.map((floor, idx) => (
              <motion.button
                key={floor.floor}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedFloor(floor.floor)}
                className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-left transition-all hover:border-slate-400 hover:bg-slate-100"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white">
                    <BuildingOffice2Icon className="h-5 w-5 text-slate-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-800">{floor.floor}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Click to view lines</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {floor.lines.length} Lines
                </span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {selectedFloor && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 bg-white rounded-lg border border-slate-200"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">{selectedFloor}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {floors.find(floor => floor.floor === selectedFloor)?.lines.length} lines available
              </p>
            </div>
            <button
              onClick={() => { setSelectedFloor(null); setSelectedLine(null); }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              Back to Floors
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 p-4">
            {floors.find(floor => floor.floor === selectedFloor)?.lines.map((line, idx) => (
              <motion.button
                key={`${line.line}-${idx}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleLineSelect(line.line)}
                className="group rounded-lg border border-slate-200 bg-slate-50 p-3 text-center transition-all hover:border-slate-400 hover:bg-slate-100"
                title={`Input: ${line.inputTotal.toLocaleString()}, Output: ${line.outputTotal.toLocaleString()}`}
              >
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-white transition-colors group-hover:bg-slate-700">
                  <span className="text-sm font-bold">{line.line}</span>
                </div>
                <p className="text-xs font-semibold text-slate-700">Line {line.line}</p>
                <div className="mt-2 space-y-1 border-t border-slate-200 pt-2 text-[10px]">
                  <div className="flex justify-between gap-1">
                    <span className="text-slate-500">Input</span>
                    <span className="font-semibold text-slate-700">{line.inputTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span className="text-slate-500">Output</span>
                    <span className="font-semibold text-slate-700">{line.outputTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span className="text-slate-500">WIP</span>
                    <span className="font-semibold text-slate-700">{line.lineWip.toLocaleString()}</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {!isLoading && floors.length === 0 && !meta && !error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-lg"
        >
          <p className="text-xs text-slate-600">
            Enter a booking number to search for available sewing floors and lines.
          </p>
        </motion.div>
      )}
    </div>
  );
}

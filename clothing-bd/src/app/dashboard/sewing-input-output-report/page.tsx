'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChartBarIcon,
  MagnifyingGlassIcon,
  BuildingOffice2Icon,
  Squares2X2Icon,
  ArrowLeftIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  CubeIcon,
  UserIcon,
  TagIcon,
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

const numberFormat = (value: number) => value.toLocaleString();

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

  const totalLines = floors.reduce((total, floor) => total + floor.lines.length, 0);
  const activeFloor = floors.find(floor => floor.floor === selectedFloor);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-slate-100 p-5 shadow-sm sm:p-7"
      >
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-slate-200/50 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/15">
              <ChartBarIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">Production Reports</p>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Sewing Input &amp; Output</h1>
              <p className="mt-1 text-sm text-slate-500">Explore sewing production by floor and line.</p>
            </div>
          </div>
          {meta && (
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircleIcon className="h-4 w-4" />
              Booking loaded
            </div>
          )}
        </div>
      </motion.header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[350px_minmax(0,1fr)]">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-4">
            <div className="flex items-center gap-2">
              <MagnifyingGlassIcon className="h-5 w-5 text-slate-700" />
              <h2 className="text-sm font-bold text-slate-900">Find a booking</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">Enter the booking reference to load available sewing lines.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <div>
              <label htmlFor="booking-number" className="mb-2 block text-xs font-semibold text-slate-700">
                Booking Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <ClipboardDocumentListIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  id="booking-number"
                  type="text"
                  value={bookingNo}
                  onChange={(e) => { setBookingNo(e.target.value.toUpperCase()); setError(''); }}
                  placeholder="e.g. 502/2600"
                  autoComplete="off"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-3 text-sm font-medium text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-500 focus:bg-white focus:ring-4 focus:ring-slate-100"
                />
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -4 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -4 }}
                  className="overflow-hidden"
                >
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={isLoading || !bookingNo.trim()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Searching ERP...
                </>
              ) : (
                <>
                  <MagnifyingGlassIcon className="h-4 w-4" />
                  Search Lines
                </>
              )}
            </button>
          </form>

          {meta && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="border-t border-slate-100 p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Job information</h3>
                <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">ERP</span>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Job No', value: meta.jobNo, icon: ClipboardDocumentListIcon },
                  { label: 'Style', value: meta.style, icon: TagIcon },
                  { label: 'Buyer', value: meta.buyer, icon: UserIcon },
                  { label: 'Item', value: meta.item, icon: CubeIcon },
                  { label: 'Job Qty', value: meta.jobQty, icon: ChartBarIcon },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-2.5">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div className="flex min-w-0 flex-1 items-start justify-between gap-3 text-xs">
                      <span className="text-slate-500">{item.label}</span>
                      <span className="break-words text-right font-semibold text-slate-800">{item.value || '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.section>

        <section className="min-w-0 space-y-5">
          {floors.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-2 gap-3 sm:grid-cols-3"
            >
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-slate-500">
                  <BuildingOffice2Icon className="h-4 w-4" />
                  <span className="text-[11px] font-semibold uppercase tracking-wide">Floors</span>
                </div>
                <p className="text-2xl font-bold tracking-tight text-slate-900">{floors.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-slate-500">
                  <Squares2X2Icon className="h-4 w-4" />
                  <span className="text-[11px] font-semibold uppercase tracking-wide">Lines</span>
                </div>
                <p className="text-2xl font-bold tracking-tight text-slate-900">{totalLines}</p>
              </div>
              <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:col-span-1">
                <div className="mb-2 flex items-center gap-2 text-slate-500">
                  <ClipboardDocumentListIcon className="h-4 w-4" />
                  <span className="text-[11px] font-semibold uppercase tracking-wide">Booking</span>
                </div>
                <p className="truncate text-base font-bold tracking-tight text-slate-900">{bookingNo.trim()}</p>
              </div>
            </motion.div>
          )}

          {!isLoading && floors.length === 0 && !error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex min-h-[330px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm"
            >
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                <ChartBarIcon className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Ready to explore production</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Search with a booking number. Available floors and sewing lines will appear here.
              </p>
            </motion.div>
          )}

          {floors.length > 0 && !selectedFloor && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Available floors</h2>
                  <p className="mt-1 text-xs text-slate-500">Choose a floor to see its sewing lines.</p>
                </div>
                <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{floors.length} floors found</span>
              </div>
              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
                {floors.map((floor, idx) => (
                  <motion.button
                    key={floor.floor}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setSelectedFloor(floor.floor)}
                    className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400 hover:bg-slate-50 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-slate-100"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition group-hover:bg-slate-700">
                      <BuildingOffice2Icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-slate-900">{floor.floor}</h3>
                      <p className="mt-1 text-xs text-slate-500">View available production lines</p>
                    </div>
                    <div className="text-right">
                      <span className="block text-lg font-bold text-slate-900">{floor.lines.length}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Lines</span>
                    </div>
                    <ChevronRightIcon className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-700" />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {activeFloor && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <BuildingOffice2Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Selected floor</p>
                    <h2 className="text-base font-bold text-slate-900">{activeFloor.floor}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">{activeFloor.lines.length} sewing lines available</p>
                  </div>
                </div>
                <button
                  onClick={() => { setSelectedFloor(null); setSelectedLine(null); }}
                  className="inline-flex h-9 w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5" />
                  All floors
                </button>
              </div>

              <div className="p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Select a line</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Choose a line to open its detailed report.</p>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{activeFloor.lines.length} available</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                  {activeFloor.lines.map((line, idx) => (
                    <motion.button
                      key={`${line.line}-${idx}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.035 }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleLineSelect(line.line)}
                      className={`group rounded-xl border p-4 text-left transition focus:outline-none focus:ring-4 focus:ring-slate-100 ${
                        selectedLine === line.line
                          ? 'border-slate-800 bg-slate-50'
                          : 'border-slate-200 bg-white hover:border-slate-400 hover:shadow-md'
                      }`}
                      title={`Input: ${numberFormat(line.inputTotal)}, Output: ${numberFormat(line.outputTotal)}`}
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-sm">
                            {line.line}
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Sewing line</p>
                            <h4 className="text-sm font-bold text-slate-900">Line {line.line}</h4>
                          </div>
                        </div>
                        <ChevronRightIcon className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-800" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-slate-50 px-3 py-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Input</p>
                          <p className="mt-1 text-sm font-bold text-slate-800">{numberFormat(line.inputTotal)}</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2.5">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Output</p>
                          <p className="mt-1 text-sm font-bold text-slate-800">{numberFormat(line.outputTotal)}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="text-slate-500">Line WIP</span>
                        <span className="font-semibold text-slate-700">{numberFormat(line.lineWip)}</span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </section>
      </div>

      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xl"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-slate-300 border-t-slate-900" />
              </div>
              <p className="text-sm font-bold text-slate-900">Fetching sewing lines</p>
              <p className="mt-1 text-xs text-slate-500">Please wait while ERP data is loading.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

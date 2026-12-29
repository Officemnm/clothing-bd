'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon,
  PrinterIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';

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

export default function SewingInputOutputPreviewPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [lineDetail, setLineDetail] = useState<LineDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const bookingNo = searchParams.get('bookingNo');
  const lineNo = searchParams.get('lineNo');

  useEffect(() => {
    if (!bookingNo || !lineNo) {
      router.push('/dashboard/sewing-input-output-report');
      return;
    }

    fetchLineDetail();
  }, [bookingNo, lineNo]);

  const fetchLineDetail = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/sewing-input-output', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingNo, lineNo }),
      });

      const data = await response.json();

      if (data.success && data.lineDetail) {
        setLineDetail(data.lineDetail);
      } else {
        setError(data.message || 'Failed to load line details');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleBack = () => {
    router.back();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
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
          <p className="text-sm font-medium text-slate-600">Loading Report...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !lineDetail) {
    return (
      <div className="max-w-2xl mx-auto mt-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-medium mb-4">{error || 'No data found'}</p>
          <button
            onClick={handleBack}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header - Hidden on print */}
      <div className="mb-6 print:hidden">
        <div className="flex items-center justify-between">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-800 transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            <span className="text-sm font-medium">Back to Search</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors text-sm"
            >
              <PrinterIcon className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg border border-slate-200 overflow-hidden"
      >
        {/* Title */}
        <div className="bg-slate-800 px-6 py-4 print:bg-white print:border-b print:border-slate-200">
          <h1 className="text-lg font-bold text-white print:text-slate-800">
            Sewing Input & Output Report
          </h1>
          <p className="text-sm text-slate-300 print:text-slate-500">
            Booking: {bookingNo} | Line: {lineNo}
          </p>
        </div>

        {/* Line Info */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-slate-500">Unit</div>
              <div className="font-semibold text-slate-800">{lineDetail.unit}</div>
            </div>
            <div>
              <div className="text-slate-500">Line</div>
              <div className="font-semibold text-slate-800">{lineDetail.line}</div>
            </div>
            <div>
              <div className="text-slate-500">Item</div>
              <div className="font-semibold text-slate-800">{lineDetail.item}</div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="px-6 py-6 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Summary</h2>
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Total Input', value: lineDetail.grandTotal.inputTotal, color: 'blue' },
              { label: 'Total Output', value: lineDetail.grandTotal.outputTotal, color: 'green' },
              { label: 'Total WIP', value: lineDetail.grandTotal.lineWip, color: 'amber' },
              { label: 'Total Rejection', value: lineDetail.grandTotal.rejection, color: 'red' },
            ].map((item, i) => (
              <div key={i} className="bg-slate-50 rounded-lg p-4 print:border print:border-slate-200">
                <div className="text-xs text-slate-500 mb-1">{item.label}</div>
                <div className="text-2xl font-bold text-slate-800">
                  {item.value.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Color-wise Breakdown */}
        <div className="px-6 py-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Color-wise Details</h2>
          <div className="space-y-6">
            {lineDetail.colors.map((color, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden print:break-inside-avoid">
                <div className="bg-slate-100 px-4 py-3">
                  <div className="font-semibold text-sm text-slate-800">{color.color}</div>
                  <div className="text-xs text-slate-500">PO Numbers: {color.poNo}</div>
                </div>
                
                <div className="p-4">
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div>
                      <div className="text-xs text-slate-500 mb-1">Input</div>
                      <div className="text-lg font-semibold text-slate-800">{color.inputTotal.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">Output</div>
                      <div className="text-lg font-semibold text-green-600">{color.outputTotal.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">WIP</div>
                      <div className="text-lg font-semibold text-amber-600">{color.lineWip.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">Rejection</div>
                      <div className="text-lg font-semibold text-red-600">{color.rejection.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Size breakdown if available */}
                  {color.sizes && color.sizes.length > 0 && (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-slate-50">
                            <th className="px-3 py-2 text-left font-medium text-slate-600">Size</th>
                            <th className="px-3 py-2 text-right font-medium text-slate-600">Color Qty</th>
                            <th className="px-3 py-2 text-right font-medium text-slate-600">Input</th>
                            <th className="px-3 py-2 text-right font-medium text-slate-600">Output</th>
                          </tr>
                        </thead>
                        <tbody>
                          {color.sizes.map((size, sIdx) => (
                            <tr key={sIdx} className="border-t border-slate-100">
                              <td className="px-3 py-2 font-medium">{size.size}</td>
                              <td className="px-3 py-2 text-right">{size.colorQty.toLocaleString()}</td>
                              <td className="px-3 py-2 text-right">{size.inputQty.toLocaleString()}</td>
                              <td className="px-3 py-2 text-right">{size.outputQty.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Footer - Hidden on print */}
      <div className="mt-6 text-center text-xs text-slate-500 print:hidden">
        Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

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
  meta?: {
    jobNo?: string;
    buyer?: string;
    style?: string;
  };
}

interface UserData {
  firstName: string;
  lastName: string;
  username: string;
  role: string;
}

export default function SewingInputOutputPreviewPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [lineDetail, setLineDetail] = useState<LineDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [user, setUser] = useState<UserData | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const bookingNo = searchParams.get('bookingNo');
  const lineNo = searchParams.get('lineNo');

  useEffect(() => {
    if (!bookingNo || !lineNo) {
      router.push('/dashboard/sewing-input-output-report');
      return;
    }

    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    setCurrentDate(`${day}-${month}-${year}`);
    setCurrentTime(`${hours}:${minutes}`);

    // Load user data
    const loadUser = async () => {
      try {
        const response = await fetch('/api/user', { cache: 'no-store', credentials: 'include' });
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
        }
      } catch { /* ignore */ }
    };
    loadUser();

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

  const handlePrint = () => window.print();
  const handleBack = () => router.back();

  const handleScreenshot = async () => {
    if (!reportRef.current || !lineDetail) return;
    
    setIsCapturing(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const dataUrl = await toPng(reportRef.current, {
        pixelRatio: 6,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
      
      const link = document.createElement('a');
      link.download = `Sewing-Input-Output-${bookingNo}-Line-${lineNo}-${currentDate}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Screenshot failed:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!reportRef.current || !lineDetail) return;
    
    setIsPdfGenerating(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const element = reportRef.current;
      const rect = element.getBoundingClientRect();
      
      const dataUrl = await toPng(element, {
        pixelRatio: 4,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 5;
      const contentWidth = pageWidth - (margin * 2);
      
      const imgRatio = rect.height / rect.width;
      const contentHeight = contentWidth * imgRatio;
      
      let finalWidth = contentWidth;
      let finalHeight = contentHeight;
      
      if (contentHeight > pageHeight - (margin * 2)) {
        finalHeight = pageHeight - (margin * 2);
        finalWidth = finalHeight / imgRatio;
      }
      
      const xOffset = (pageWidth - finalWidth) / 2;
      
      pdf.addImage(dataUrl, 'PNG', xOffset, margin, finalWidth, finalHeight);
      pdf.save(`Sewing-Input-Output-${bookingNo}-Line-${lineNo}-${currentDate}.pdf`);
    } catch (error) {
      console.error('PDF generation failed:', error);
    } finally {
      setIsPdfGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white/80 backdrop-blur-sm">
        <div className="relative w-12 h-12">
          <motion.div className="absolute inset-0 rounded-full border-[3px] border-slate-200" />
          <motion.div
            className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-rose-500"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute inset-1 rounded-full border-[3px] border-transparent border-b-pink-300"
            animate={{ rotate: -360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      </div>
    );
  }

  if (error || !lineDetail) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-screen flex items-center justify-center bg-white font-sans"
      >
        <div className="text-center p-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-200 flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-black mb-2">{error || 'No Report Data'}</h2>
          <p className="text-gray-600 mb-5 text-sm">Please try again or search for a different booking.</p>
          <button
            onClick={handleBack}
            className="px-6 py-2 text-sm font-medium text-white bg-gray-800 rounded hover:bg-gray-700"
          >
            Go Back
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 4mm; }
          .no-print { display: none !important; }
        }
      `}</style>
      
      <div className="min-h-screen bg-gray-50 p-2 font-sans">
        {/* Action Bar */}
        <div className="no-print max-w-6xl mx-auto mb-3 flex justify-end gap-3 p-3 bg-white rounded-xl shadow-md border border-gray-100">
          <button onClick={handleBack} className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gradient-to-b from-gray-50 to-gray-100 border border-gray-300 rounded-lg flex items-center gap-2 hover:from-gray-100 hover:to-gray-200 hover:shadow-sm transition-all duration-200">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <button 
            onClick={handleScreenshot} 
            disabled={isCapturing}
            title="Screenshot"
            className="p-2.5 text-white bg-gradient-to-b from-rose-500 to-rose-700 rounded-lg hover:from-rose-600 hover:to-rose-800 hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCapturing ? (
              <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            )}
          </button>
          <button 
            onClick={handleDownloadPdf} 
            disabled={isPdfGenerating}
            title="Download PDF"
            className="p-2.5 text-white bg-gradient-to-b from-red-500 to-red-700 rounded-lg hover:from-red-600 hover:to-red-800 hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPdfGenerating ? (
              <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
            )}
          </button>
          <button onClick={handlePrint} className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-b from-gray-700 to-gray-900 rounded-lg flex items-center gap-2 hover:from-gray-800 hover:to-black hover:shadow-md transition-all duration-200">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print Report
          </button>
        </div>

        {/* Report Container */}
        <div className="flex justify-center">
          <div ref={reportRef} className="w-full max-w-6xl bg-white rounded shadow-sm overflow-hidden">
            {/* Header */}
            <div className="text-center py-3 border-b-2 border-black">
              <h1 className="text-lg font-bold text-black uppercase tracking-wide">
                COTTON CLOTHING BD LTD
              </h1>
              <p className="text-xs text-black mt-0.5">
                SEWING LINE INPUT & OUTPUT REPORT
              </p>
              <p className="text-xs text-black mt-0.5 font-medium">
                Date: {currentDate}
              </p>
            </div>

            {/* Meta Info */}
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-300 bg-gray-50">
              <div className="flex gap-4">
                <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2 shadow-sm">
                  <p className="text-[10px] text-black uppercase tracking-wide font-medium">Unit</p>
                  <p className="text-sm text-black font-bold">{lineDetail.unit}</p>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2 shadow-sm">
                  <p className="text-[10px] text-black uppercase tracking-wide font-medium">Line</p>
                  <p className="text-sm text-black font-bold">{lineDetail.line}</p>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2 shadow-sm">
                  <p className="text-[10px] text-black uppercase tracking-wide font-medium">Item</p>
                  <p className="text-sm text-black font-bold">{lineDetail.item}</p>
                </div>
                {lineDetail.meta?.buyer && (
                  <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2 shadow-sm">
                    <p className="text-[10px] text-black uppercase tracking-wide font-medium">Buyer</p>
                    <p className="text-sm text-black font-bold">{lineDetail.meta.buyer}</p>
                  </div>
                )}
                {lineDetail.meta?.style && (
                  <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2 shadow-sm">
                    <p className="text-[10px] text-black uppercase tracking-wide font-medium">Style</p>
                    <p className="text-sm text-black font-bold">{lineDetail.meta.style}</p>
                  </div>
                )}
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2 shadow-sm text-right">
                <p className="text-[10px] text-black uppercase tracking-wide font-medium">Booking</p>
                <p className="text-sm text-black font-bold">{bookingNo}</p>
              </div>
            </div>

            {/* Summary Section */}
            <div className="p-4 border-b border-gray-300 bg-white">
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: 'Total Input', value: lineDetail.grandTotal.inputTotal, bg: 'bg-blue-50', border: 'border-blue-200' },
                  { label: 'Total Output', value: lineDetail.grandTotal.outputTotal, bg: 'bg-green-50', border: 'border-green-200' },
                  { label: 'Total WIP', value: lineDetail.grandTotal.lineWip, bg: 'bg-yellow-50', border: 'border-yellow-200' },
                  { label: 'Total Rejection', value: lineDetail.grandTotal.rejection, bg: 'bg-red-50', border: 'border-red-200' },
                ].map((item, i) => (
                  <div key={i} className={`${item.bg} border ${item.border} rounded-lg px-4 py-3 shadow-sm text-center`}>
                    <p className="text-[10px] text-black uppercase tracking-wide font-medium mb-1">{item.label}</p>
                    <p className="text-xl text-black font-bold">{item.value.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Color-wise Tables */}
            <div className="p-1">
              {lineDetail.colors.map((color, idx) => (
                <div key={idx} className="mb-1" style={{ border: '1px solid black', borderRadius: '2px', overflow: 'hidden' }}>
                  {/* Color Header */}
                  <div className="px-2 py-1 text-sm font-bold uppercase text-black" style={{ backgroundColor: '#fecaca', borderBottom: '1px solid black' }}>
                    {color.color}
                    <span className="text-xs font-normal ml-2 text-gray-700">
                      (PO: {color.poNo})
                    </span>
                  </div>

                  {/* Table */}
                  {color.sizes && color.sizes.length > 0 ? (
                    <table className="w-full" style={{ borderCollapse: 'collapse' }}>
                      <thead>
                        <tr className="bg-gray-200">
                          <th className="text-left font-bold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>SIZE</th>
                          {color.sizes.map((s, i) => (
                            <th key={i} className="text-center font-bold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>{s.size}</th>
                          ))}
                          <th className="text-center font-bold text-black bg-gray-300 text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>TOTAL</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Color Qty */}
                        <tr className="bg-gray-50">
                          <td className="font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>Color Qty</td>
                          {color.sizes.map((s, i) => (
                            <td key={i} className="text-center font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>{s.colorQty > 0 ? s.colorQty.toLocaleString() : '-'}</td>
                          ))}
                          <td className="text-center font-bold text-black bg-gray-100 text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>-</td>
                        </tr>
                        {/* Input Qty */}
                        <tr>
                          <td className="font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>Input Qty</td>
                          {color.sizes.map((s, i) => (
                            <td key={i} className="text-center font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>{s.inputQty > 0 ? s.inputQty.toLocaleString() : s.inputQty}</td>
                          ))}
                          <td className="text-center font-bold text-black bg-gray-50 text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>{color.inputTotal.toLocaleString()}</td>
                        </tr>
                        {/* Output Qty */}
                        <tr>
                          <td className="font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>Output Qty</td>
                          {color.sizes.map((s, i) => (
                            <td key={i} className="text-center font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>{s.outputQty > 0 ? s.outputQty.toLocaleString() : s.outputQty}</td>
                          ))}
                          <td className="text-center font-bold text-black bg-gray-50 text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>{color.outputTotal.toLocaleString()}</td>
                        </tr>
                        {/* WIP */}
                        <tr>
                          <td className="font-bold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>WIP</td>
                          {color.sizes.map((s, i) => (
                            <td key={i} className="text-center font-bold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>-</td>
                          ))}
                          <td className={`text-center font-bold text-black text-sm ${color.lineWip > 0 ? 'bg-yellow-200' : 'bg-gray-100'}`} style={{ border: '0.5px solid black', padding: '2px 4px' }}>{color.lineWip}</td>
                        </tr>
                        {/* Rejection */}
                        <tr>
                          <td className="font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>Rejection</td>
                          {color.sizes.map((s, i) => (
                            <td key={i} className="text-center font-semibold text-black text-sm" style={{ border: '0.5px solid black', padding: '2px 4px' }}>-</td>
                          ))}
                          <td className={`text-center font-bold text-black text-sm ${color.rejection > 0 ? 'bg-red-200' : 'bg-gray-50'}`} style={{ border: '0.5px solid black', padding: '2px 4px' }}>{color.rejection}</td>
                        </tr>
                      </tbody>
                    </table>
                  ) : (
                    <div className="p-4 bg-gray-50">
                      <div className="grid grid-cols-4 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-gray-600">Input</p>
                          <p className="font-bold text-black">{color.inputTotal.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">Output</p>
                          <p className="font-bold text-black">{color.outputTotal.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">WIP</p>
                          <p className="font-bold text-black">{color.lineWip}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">Rejection</p>
                          <p className="font-bold text-black">{color.rejection}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="text-center py-2 border-t border-gray-300 bg-gray-50">
              <p className="text-[10px] text-black">
                Generated by <span className="font-bold">
                  {user?.role === 'admin' || user?.role === 'moderator'
                    ? 'Mehedi Hasan'
                    : user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username : 'Loading...'}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

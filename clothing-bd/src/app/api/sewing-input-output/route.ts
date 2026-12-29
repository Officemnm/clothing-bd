import { NextRequest, NextResponse } from 'next/server';
import { fetchSewingInputOutputLines, fetchLineDetail } from '@/lib/sewing-input-output';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { bookingNo, lineNo } = body;

    if (!bookingNo) {
      return NextResponse.json(
        { success: false, message: 'Booking number is required' },
        { status: 400 }
      );
    }

    // If lineNo is provided, fetch detailed data for that line
    if (lineNo) {
      const lineDetail = await fetchLineDetail(bookingNo, lineNo);
      
      if (!lineDetail) {
        return NextResponse.json(
          { success: false, message: 'No data found for the selected line' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        lineDetail,
      });
    }

    // Otherwise, fetch line summary
    const result = await fetchSewingInputOutputLines(bookingNo);

    if (!result) {
      return NextResponse.json(
        { success: false, message: 'No data found for this booking number' },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('[API] Sewing I/O error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

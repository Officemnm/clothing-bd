/**
 * Sewing Input and Output Report Data Fetcher
 * 
 * Fetches line-wise sewing input/output data from ERP
 * Shows available lines and detailed data for selected line
 */

import * as cheerio from 'cheerio';
import { getValidERPCookie } from './erp-cookie';

interface LineData {
  unit: string;
  line: string;
  item: string;
  inputTotal: number;
  outputTotal: number;
  lineWip: number;
  rejection: number;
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

interface SewingInputOutputResult {
  success: boolean;
  bookingNo: string;
  meta: {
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
  };
  lines: LineData[];
  lineDetail?: LineDetailData;
}

/**
 * Get authenticated session cookie from ERP
 */
async function getAuthenticatedSession(): Promise<string | null> {
  return await getValidERPCookie();
}

/**
 * Clean text by removing commas and trimming
 */
function cleanText(text: string): string {
  return text.replace(/,/g, '').trim();
}

/**
 * Parse number from text, return 0 if invalid
 */
function parseNum(text: string): number {
  const cleaned = cleanText(text);
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

/**
 * Fetch sewing input/output report - Line Summary
 */
export async function fetchSewingInputOutputLines(bookingNo: string): Promise<SewingInputOutputResult | null> {
  const cookies = await getAuthenticatedSession();
  if (!cookies) {
    console.error('[Sewing I/O] No valid ERP cookie available');
    return null;
  }

  const reportUrl = process.env.ERP_SEWING_INPUT_OUTPUT_URL || 'http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php';

  // Try 2026 first, then 2025
  const years = ['2026', '2025'];

  for (const year of years) {
    try {
      console.log(`[Sewing I/O] Trying year ${year} for booking ${bookingNo}...`);
      
      const formData = new URLSearchParams();
      formData.append('action', 'generate_report');
      formData.append('cbo_company_name', '0');
      formData.append('cbo_year', year);
      formData.append('cbo_wo_company_name', '2');
      formData.append('txt_int_ref', bookingNo);
      formData.append('type', '1');
      formData.append('report_title', '❏ Sewing Input and Output Report');

      const response = await fetch(reportUrl, {
        method: 'POST',
        headers: {
          'Host': process.env.ERP_HOST || '180.92.235.190:8022',
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
          'Referer': process.env.ERP_SEWING_INPUT_OUTPUT_REFERER || 'http://180.92.235.190:8022/erp/production/reports/sewing_input_and_output_report.php?permission=1_1_1_1',
          'Cookie': cookies,
        },
        body: formData.toString(),
      });

      if (response.ok) {
        const text = await response.text();
        
        // Check if data exists
        if (text && (text.includes('Job No') || text.includes('Style'))) {
          const parsedData = parseLineSummary(text, bookingNo);
          if (parsedData && parsedData.lines.length > 0) {
            console.log(`[Sewing I/O] Found ${parsedData.lines.length} lines for year ${year}`);
            return parsedData;
          }
        }
      }
    } catch (error) {
      console.error(`[Sewing I/O] Error fetching year ${year}:`, error);
      continue;
    }
  }

  console.log('[Sewing I/O] No data found for any year');
  return null;
}

/**
 * Parse HTML response to extract line summary
 */
function parseLineSummary(htmlContent: string, bookingNo: string): SewingInputOutputResult | null {
  try {
    const $ = cheerio.load(htmlContent);
    
    // Extract meta information
    const meta = {
      jobNo: '',
      style: '',
      buyer: '',
      item: '',
      season: '',
      intRef: '',
      jobQty: '',
      planCutQty: '',
      cutPercentage: '',
      lastShipDate: '',
      cuttingClose: '',
      jobClose: '',
    };

    // Parse meta table (first table with Job No, Style, Buyer, etc.)
    $('table').first().find('tr').each((_, tr) => {
      const cells = $(tr).find('td');
      cells.each((i, td) => {
        const text = $(td).text().trim();
        const nextCell = cells.eq(i + 1);
        const nextText = nextCell.text().trim();

        if (text.includes('Job No')) meta.jobNo = nextText;
        if (text.includes('Style')) meta.style = nextText;
        if (text.includes('Buyer')) meta.buyer = nextText;
        if (text.includes('Item') && !text.includes('PO')) meta.item = nextText;
        if (text.includes('Season')) meta.season = nextText;
        if (text.includes('Int. Ref')) meta.intRef = nextText;
        if (text.includes('Job Qty')) meta.jobQty = nextText;
        if (text.includes('Plan Cut Qty')) {
          const lines = nextText.split('\n');
          meta.planCutQty = lines[0]?.trim() || '';
          meta.cutPercentage = lines[1]?.trim() || '';
        }
        if (text.includes('Last Pub. Ship Date')) meta.lastShipDate = nextText;
        if (text.includes('Cutting Close')) meta.cuttingClose = nextText;
        if (text.includes('Job Close')) meta.jobClose = nextText;
      });
    });

    // Find lines from main data table
    const lines: LineData[] = [];
    const seenLines = new Set<string>();

    // Look for rows with accordion class or data rows
    $('table.rpt_table tbody tr').each((_, tr) => {
      const $tr = $(tr);
      
      // Skip header rows and color info rows
      if ($tr.find('th').length > 0) return;
      if ($tr.attr('class')?.includes('panel')) return;
      if ($tr.text().includes('PO NO=')) return;
      if ($tr.text().includes('Color Qty')) return;
      if ($tr.text().includes('Qc Pass Qty')) return;
      if ($tr.text().includes('Color Total')) return;
      if ($tr.text().includes('Job Total')) return;

      const cells = $tr.find('td');
      if (cells.length < 10) return;

      // Extract unit, item, line
      let unit = $(cells[0]).text().trim();
      let item = $(cells[1]).text().trim();
      let line = $(cells[2]).text().trim();

      // Skip if no line number
      if (!line || line === '') return;
      
      // Clean line number (remove extra text)
      line = line.replace(/\s+/g, '').trim();
      
      // Create unique key
      const lineKey = `${unit}-${line}`;
      if (seenLines.has(lineKey)) return;

      // Find input total and output total
      // Structure: Unit | Item | Line | Send Qty | ...sizes... | Input Total | ...sizes... | Output Total | WIP | Rejection | Remarks
      let inputTotal = 0;
      let outputTotal = 0;
      let lineWip = 0;
      let rejection = 0;

      // Find the red-bordered cell (Input Total)
      cells.each((i, cell) => {
        const $cell = $(cell);
        const style = $cell.attr('style') || '';
        const text = $cell.text().trim();
        
        if (style.includes('border-right: 2px solid red')) {
          inputTotal = parseNum(text);
        }
      });

      // Output total is a few cells after input total
      // Try to find output total (should be bold and before WIP)
      let foundInputTotal = false;
      cells.each((i, cell) => {
        const $cell = $(cell);
        const style = $cell.attr('style') || '';
        
        if (style.includes('border-right: 2px solid red')) {
          foundInputTotal = true;
          return;
        }
        
        if (foundInputTotal && !outputTotal) {
          const nextCells = cells.slice(i, i + 10);
          nextCells.each((j, nextCell) => {
            const $next = $(nextCell);
            const text = $next.text().trim();
            const hasStrong = $next.find('strong').length > 0 || $next.html()?.includes('<strong>');
            
            if (hasStrong && text && !isNaN(parseNum(text)) && parseNum(text) > 0) {
              if (!outputTotal) {
                outputTotal = parseNum(text);
              } else if (!lineWip) {
                lineWip = parseNum(text);
              } else if (!rejection) {
                rejection = parseNum(text);
              }
            }
          });
          return false; // break
        }
      });

      // WIP and Rejection are the last 2 numeric cells
      const lastCells = cells.slice(-3);
      let nums: number[] = [];
      lastCells.each((_, cell) => {
        const text = $(cell).text().trim();
        const num = parseNum(text);
        if (!isNaN(num) && text !== '') {
          nums.push(num);
        }
      });
      
      if (nums.length >= 2) {
        lineWip = nums[nums.length - 2];
        rejection = nums[nums.length - 1];
      }

      if (inputTotal > 0 && outputTotal > 0) {
        lines.push({
          unit: unit || 'N/A',
          line: line,
          item: item || meta.item,
          inputTotal,
          outputTotal,
          lineWip,
          rejection,
        });
        seenLines.add(lineKey);
      }
    });

    if (lines.length === 0) {
      return null;
    }

    return {
      success: true,
      bookingNo,
      meta,
      lines,
    };
  } catch (error) {
    console.error('[Sewing I/O] Error parsing line summary:', error);
    return null;
  }
}

/**
 * Fetch detailed data for a specific line
 */
export async function fetchLineDetail(bookingNo: string, lineNo: string): Promise<LineDetailData | null> {
  // First get the full HTML
  const result = await fetchSewingInputOutputLines(bookingNo);
  if (!result) return null;

  const cookies = await getAuthenticatedSession();
  if (!cookies) return null;

  const reportUrl = process.env.ERP_SEWING_INPUT_OUTPUT_URL || 'http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php';

  // Try years again
  const years = ['2026', '2025'];

  for (const year of years) {
    try {
      const formData = new URLSearchParams();
      formData.append('action', 'generate_report');
      formData.append('cbo_company_name', '0');
      formData.append('cbo_year', year);
      formData.append('cbo_wo_company_name', '2');
      formData.append('txt_int_ref', bookingNo);
      formData.append('type', '1');
      formData.append('report_title', '❏ Sewing Input and Output Report');

      const response = await fetch(reportUrl, {
        method: 'POST',
        headers: {
          'Host': process.env.ERP_HOST || '180.92.235.190:8022',
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
          'Referer': process.env.ERP_SEWING_INPUT_OUTPUT_REFERER || 'http://180.92.235.190:8022/erp/production/reports/sewing_input_and_output_report.php?permission=1_1_1_1',
          'Cookie': cookies,
        },
        body: formData.toString(),
      });

      if (response.ok) {
        const text = await response.text();
        const detailData = parseLineDetail(text, lineNo);
        if (detailData) {
          return detailData;
        }
      }
    } catch (error) {
      console.error(`[Sewing I/O] Error fetching line detail year ${year}:`, error);
      continue;
    }
  }

  return null;
}

/**
 * Parse detailed data for a specific line from HTML
 */
function parseLineDetail(htmlContent: string, targetLine: string): LineDetailData | null {
  try {
    const $ = cheerio.load(htmlContent);
    
    let unit = '';
    let item = '';
    const colors: ColorWiseData[] = [];
    let currentColor: ColorWiseData | null = null;
    let sizes: string[] = [];

    // Find the target line and extract color-wise data
    $('table.rpt_table tbody tr').each((_, tr) => {
      const $tr = $(tr);
      const cells = $tr.find('td');

      // Skip irrelevant rows
      if ($tr.find('th').length > 0) return;
      if ($tr.attr('class')?.includes('panel')) return;

      // Check for PO NO row (new color block)
      const poText = $tr.text();
      if (poText.includes('PO NO=')) {
        if (currentColor) {
          colors.push(currentColor);
        }
        // Extract PO numbers
        const poMatch = poText.match(/PO NO=(.+)$/);
        currentColor = {
          color: '',
          poNo: poMatch ? poMatch[1].trim() : '',
          sizes: [],
          inputTotal: 0,
          outputTotal: 0,
          lineWip: 0,
          rejection: 0,
        };
        return;
      }

      // Check for color name row (rowspan with color name)
      if (cells.length > 0) {
        const firstCell = $(cells[0]);
        const rowspan = firstCell.attr('rowspan');
        if (rowspan === '3' || rowspan === '2') {
          const colorText = firstCell.text().trim();
          if (colorText && !colorText.includes('Size') && currentColor) {
            currentColor.color = colorText;
          }
        }
      }

      // Check for Size row (header for size breakdown)
      if (poText.includes('<b>Size</b>') || $tr.find('b').text().includes('Size')) {
        sizes = [];
        $tr.find('td').each((i, td) => {
          const text = $(td).find('b').text().trim();
          if (text && text !== 'Size' && text !== 'Total' && !isNaN(parseNum(text))) {
            sizes.push(text);
          }
        });
      }

      // Check for Color Qty row
      if (poText.includes('Color Qty') && currentColor) {
        const nums: number[] = [];
        cells.each((i, cell) => {
          const $cell = $(cell);
          if ($cell.find('b').length > 0) {
            const text = $cell.text().trim();
            const num = parseNum(text);
            if (!isNaN(num) && text) {
              nums.push(num);
            }
          }
        });
        
        // Map to sizes
        sizes.forEach((size, i) => {
          if (nums[i] !== undefined) {
            currentColor!.sizes.push({
              size,
              colorQty: nums[i],
              inputQty: 0,
              outputQty: 0,
            });
          }
        });
      }

      // Check for data row with line number matching
      const lineCell = $(cells[2]).text().trim().replace(/\s+/g, '');
      if (lineCell === targetLine.replace(/\s+/g, '')) {
        unit = $(cells[0]).text().trim();
        item = $(cells[1]).text().trim();

        // Extract input and output values
        const nums: number[] = [];
        let inputTotal = 0;
        let outputTotal = 0;
        let lineWip = 0;
        let rejection = 0;

        cells.each((i, cell) => {
          const $cell = $(cell);
          const style = $cell.attr('style') || '';
          const text = $cell.text().trim();
          const num = parseNum(text);

          if (style.includes('border-right: 2px solid red')) {
            inputTotal = num;
          }
        });

        // Find output total, wip, rejection
        const lastCells = cells.slice(-3);
        const lastNums: number[] = [];
        lastCells.each((_, cell) => {
          const text = $(cell).text().trim();
          const num = parseNum(text);
          if (!isNaN(num) && text !== '') {
            lastNums.push(num);
          }
        });

        if (lastNums.length >= 3) {
          outputTotal = lastNums[0];
          lineWip = lastNums[1];
          rejection = lastNums[2];
        }

        if (currentColor) {
          currentColor.inputTotal = inputTotal;
          currentColor.outputTotal = outputTotal;
          currentColor.lineWip = lineWip;
          currentColor.rejection = rejection;
        }
      }

      // Check for Color Total row
      if (poText.includes('Color Total') && currentColor) {
        colors.push({ ...currentColor });
        currentColor = null;
      }
    });

    if (colors.length === 0) {
      return null;
    }

    // Calculate grand total
    const grandTotal = {
      inputTotal: colors.reduce((sum, c) => sum + c.inputTotal, 0),
      outputTotal: colors.reduce((sum, c) => sum + c.outputTotal, 0),
      lineWip: colors.reduce((sum, c) => sum + c.lineWip, 0),
      rejection: colors.reduce((sum, c) => sum + c.rejection, 0),
    };

    return {
      unit: unit || 'N/A',
      line: targetLine,
      item: item || 'N/A',
      colors,
      grandTotal,
    };
  } catch (error) {
    console.error('[Sewing I/O] Error parsing line detail:', error);
    return null;
  }
}

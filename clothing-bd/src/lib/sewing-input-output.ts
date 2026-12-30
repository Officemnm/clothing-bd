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
  meta?: {
    jobNo: string;
    style: string;
    buyer: string;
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

    // Parse meta table - look for mst-part table
    $('table.mst-part tbody tr, table.rpt_table.mst-part tbody tr').each((_, tr) => {
      const $tr = $(tr);
      const cells = $tr.find('td');
      
      // Each row has: Label | Value | Label | Value pattern
      if (cells.length >= 2) {
        for (let i = 0; i < cells.length - 1; i += 2) {
          const label = $(cells[i]).text().trim().replace(':', '');
          const value = $(cells[i + 1]).text().trim();
          
          if (label.includes('Job No')) meta.jobNo = value;
          if (label.includes('Style')) meta.style = value;
          if (label.includes('Buyer')) meta.buyer = value;
          if (label.includes('Item') && !label.includes('PO')) meta.item = value;
          if (label.includes('Season')) meta.season = value;
          if (label.includes('Int. Ref')) meta.intRef = value;
          if (label.includes('Job Qty')) {
            // Extract just the number part before (Pcs)
            const match = value.match(/([0-9,]+)/);
            meta.jobQty = match ? match[1] : value.split('\n')[0].trim();
          }
          if (label.includes('Plan Cut Qty')) {
            const lines = value.split('\n').map(l => l.trim()).filter(l => l);
            meta.planCutQty = lines[0] || '';
            meta.cutPercentage = lines[1] || '';
          }
          if (label.includes('Last Pub. Ship Date')) meta.lastShipDate = value.split('\n')[0].trim();
          if (label.includes('Cutting Close')) meta.cuttingClose = value.split('\n')[0].trim();
          if (label.includes('Job Close')) meta.jobClose = value;
        }
      }
    });

    // Find lines from the line_wise section (more reliable)
    const lines: LineData[] = [];
    const seenLines = new Set<string>();

    // Look in the line_wise table (after <!-- for line wise excel -->)
    const lineWiseSection = htmlContent.split('<!-- ======================= for line wise excel ====================== -->')[1];
    
    if (lineWiseSection) {
      const $lineWise = cheerio.load(lineWiseSection);
      
      // Find all rows in table_bodys
      $lineWise('table#table_bodys tbody tr, table.rpt_table tbody tr').each((_, tr) => {
        const $tr = $lineWise(tr);
        
        // Skip header rows, color header rows, and summary rows
        if ($tr.text().includes('PO NO=')) return;
        if ($tr.text().includes('Color Qty')) return;
        if ($tr.text().includes('Color Total')) return;
        if ($tr.text().includes('Job Total')) return;
        if ($tr.text().includes('Grand Total')) return;
        if ($tr.find('th').length > 0) return;
        if ($tr.find('b').length > 2) return; // Color header rows have multiple <b> tags

        const cells = $tr.find('td');
        if (cells.length < 10) return;

        // Pattern: <td><p>&nbsp;UNIT</p></td><td>&nbsp;LINE</td><td></td>...numbers...
        const unit = $lineWise(cells[0]).text().trim();
        const lineCell = $lineWise(cells[1]).text().trim();
        
        // Skip if unit or line is empty
        if (!unit || !lineCell) return;
        
        // Clean line number (remove &nbsp; and extra spaces)
        const line = lineCell.replace(/\s+/g, '').replace(/&nbsp;/g, '').trim();
        
        // Skip if line doesn't look like a line number
        if (line.length === 0 || line.length > 5) return;
        
        // Create unique key
        const lineKey = `${unit}-${line}`;
        if (seenLines.has(lineKey)) return;

        // Find input total (cell with border-right: 2px solid red)
        let inputTotal = 0;
        let outputTotal = 0;
        let lineWip = 0;
        let rejection = 0;

        cells.each((i, cell) => {
          const $cell = $lineWise(cell);
          const style = $cell.attr('style') || '';
          const text = $cell.text().trim();
          
          if (style.includes('border-right: 2px solid red')) {
            inputTotal = parseNum(text);
          }
        });

        // Output total is the next <strong> cell after input total
        let foundInput = false;
        cells.each((i, cell) => {
          const $cell = $lineWise(cell);
          const style = $cell.attr('style') || '';
          
          if (style.includes('border-right: 2px solid red')) {
            foundInput = true;
            return;
          }
          
          if (foundInput) {
            const text = $cell.text().trim();
            const hasStrong = $cell.find('strong').length > 0 || $cell.html()?.includes('<strong>');
            
            if (hasStrong && text && !isNaN(parseNum(text)) && parseNum(text) >= 0) {
              if (!outputTotal && outputTotal === 0) {
                outputTotal = parseNum(text);
              } else if (lineWip === 0 && outputTotal > 0) {
                lineWip = parseNum(text);
                return false; // stop after WIP
              }
            }
          }
        });

        // WIP is the second-to-last numeric cell, Rejection is not shown per line in line_wise
        const lastCells = cells.slice(-2);
        const nums: number[] = [];
        lastCells.each((_, cell) => {
          const text = $lineWise(cell).text().trim();
          const num = parseNum(text);
          if (!isNaN(num) && text !== '') {
            nums.push(num);
          }
        });
        
        if (nums.length >= 1) {
          lineWip = nums[0];
        }

        // Only add if we have valid data
        if (inputTotal > 0 && line) {
          lines.push({
            unit: unit,
            line: line,
            item: meta.item || 'N/A',
            inputTotal,
            outputTotal,
            lineWip,
            rejection: 0, // Not available per line in summary
          });
          seenLines.add(lineKey);
        }
      });
    }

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
  // First get the full HTML to extract meta
  const result = await fetchSewingInputOutputLines(bookingNo);
  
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
          // Add meta data from result if available
          if (result?.meta) {
            detailData.meta = {
              jobNo: result.meta.jobNo,
              style: result.meta.style,
              buyer: result.meta.buyer,
            };
          }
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
 * Extracts data from MAIN TABLE (not line_wise section) for WIP and Rejection
 */
function parseLineDetail(htmlContent: string, targetLine: string): LineDetailData | null {
  try {
    // Split HTML into main table and line_wise sections
    const sections = htmlContent.split('<!-- ======================= for line wise excel ====================== -->');
    if (sections.length < 2) {
      console.error('[Sewing I/O] No line_wise section found');
      return null;
    }

    const mainTableHtml = sections[0]; // Main table has WIP and Rejection
    const lineWiseHtml = sections[1];  // Line_wise has only WIP

    const $ = cheerio.load(mainTableHtml); // Use MAIN TABLE for parsing
    
    let unit = '';
    let item = '';
    const colors: ColorWiseData[] = [];
    let currentColor: ColorWiseData | null = null;
    let colorQtyTotal = 0;
    let sizes: string[] = [];
    let poNo = '';

    // Parse MAIN TABLE (not line_wise) - has both WIP and Rejection columns
    $('table.rpt_table tbody tr, table#table_bodys tbody tr').each((_, tr) => {
      const $tr = $(tr);
      const cells = $tr.find('td');
      const rowText = $tr.text();

      // Skip header rows
      if ($tr.find('th').length > 0) return;

      // Check for color header row with PO NO
      // Example: <td colspan="2"><b>PINK</b> PO NO= 20568693-01</td>
      if (cells.length > 0) {
        const firstCell = $(cells[0]);
        const colspan = firstCell.attr('colspan');
        
        if (colspan === '2') {
          const cellHtml = firstCell.html() || '';
          const cellText = firstCell.text().trim();
          
          // Check if it has <b> tag and PO NO (color header)
          if (cellHtml.includes('<b>') && cellText.includes('PO NO=')) {
            // Save previous color if exists
            if (currentColor && (currentColor.inputTotal > 0 || currentColor.outputTotal > 0)) {
              colors.push({ ...currentColor });
            }
            
            // Extract color name (text inside <b> tag)
            const colorName = firstCell.find('b').text().trim();
            
            // Extract PO number
            const poMatch = cellText.match(/PO NO=\s*([^\s,]+)/);
            poNo = poMatch ? poMatch[1] : '';
            
            // Start new color
            currentColor = {
              color: colorName,
              poNo: poNo,
              sizes: [],
              inputTotal: 0,
              outputTotal: 0,
              lineWip: 0,
              rejection: 0,
            };
            
            // Reset
            colorQtyTotal = 0;
            sizes = [];
            
            return;
          }
          
          // Check if this is size header row (cells with <b> tags for sizes)
          // Example: <td colspan="2"></td><td><b>XS</b></td><td><b>S</b></td>...<td><b>Total</b></td>
          if (cells.length >= 3 && !cellText.includes('PO NO=')) {
            // This might be size header row - extract sizes
            sizes = [];
            for (let i = 2; i < cells.length; i++) {
              const $cell = $(cells[i]);
              const sizeText = $cell.find('b').text().trim();
              if (sizeText && sizeText !== 'Total' && sizeText !== 'Line WIP' && sizeText !== 'Sewing Rejection') {
                sizes.push(sizeText);
              }
            }
          }
        }
      }

      if (!currentColor) return;

      // Check for Color Qty row - extract Order Qty
      // Example: <td colspan="2">Color Qty</td><td><b>500</b></td>...<td><b>9,125</b></td>
      if (rowText.includes('Color Qty') || (cells.length >= 2 && $(cells[0]).attr('colspan') === '2' && rowText.includes('Color'))) {
        // Find the TOTAL column value (last <b> tag with numeric value before WIP/Rejection columns)
        const boldValues: number[] = [];
        
        cells.each((i, cell) => {
          const $cell = $(cell);
          const $bold = $cell.find('b');
          
          if ($bold.length > 0) {
            const text = $bold.text().trim();
            const num = parseNum(text);
            
            if (!isNaN(num) && text !== '') {
              boldValues.push(num);
            }
          }
        });
        
        // Order Qty is the LARGEST value (total column)
        if (boldValues.length > 0) {
          colorQtyTotal = Math.max(...boldValues);
          console.log(`[Main Table] ${currentColor.color} - Order Qty: ${colorQtyTotal}`);
        }
        
        return;
      }

      // Check for line data row
      // Example: <td><p>&nbsp;5TH FLR. L/B</p></td><td>&nbsp;08</td>...<td><strong>8,125</strong></td><td><strong>7,000</strong></td><td>10</td><td>20</td>
      // Pattern: Unit | Line | sizes... | Input Total (strong) | Output Total (strong) | WIP | Rejection
      
      const lineCell = cells.length >= 2 ? $(cells[1]).text().trim().replace(/\s+/g, '').replace(/&nbsp;/g, '') : '';
      const cleanTargetLine = targetLine.replace(/\s+/g, '');
      
      if (lineCell === cleanTargetLine && currentColor !== null) {
        // Found the target line row!
        unit = $(cells[0]).text().trim();
        
        // Extract Input Total and Output Total (in <strong> tags)
        const strongValues: number[] = [];
        const strongIndices: number[] = [];
        
        cells.each((i, cell) => {
          const $cell = $(cell);
          const $strong = $cell.find('strong');
          
          if ($strong.length > 0) {
            const text = $strong.text().trim();
            const num = parseNum(text);
            
            if (!isNaN(num)) {
              strongValues.push(num);
              strongIndices.push(i);
            }
          }
        });
        
        // We should have 2 strong values: Input Total and Output Total
        if (strongValues.length >= 2) {
          currentColor.inputTotal = strongValues[0];
          currentColor.outputTotal = strongValues[1];
          
          // WIP and Rejection are the next 2 cells after Output Total (second <strong>)
          const secondStrongIndex = strongIndices[1];
          
          if (secondStrongIndex + 1 < cells.length) {
            const wipText = $(cells[secondStrongIndex + 1]).text().trim();
            currentColor.lineWip = parseNum(wipText);
          }
          
          if (secondStrongIndex + 2 < cells.length) {
            const rejectionText = $(cells[secondStrongIndex + 2]).text().trim();
            currentColor.rejection = parseNum(rejectionText);
          }
          
          // Store Order Qty
          currentColor.sizes = [{ 
            size: 'Total', 
            colorQty: colorQtyTotal, 
            inputQty: currentColor.inputTotal, 
            outputQty: currentColor.outputTotal 
          }];
          
          console.log(`[Main Table] Line ${targetLine} - ${currentColor.color}: Order=${colorQtyTotal}, Input=${currentColor.inputTotal}, Output=${currentColor.outputTotal}, WIP=${currentColor.lineWip}, Rejection=${currentColor.rejection}`);
        }
        
        return;
      }

      // Check for Color Total row
      if (rowText.includes('Color Total')) {
        // Save current color
        if (currentColor && (currentColor.inputTotal > 0 || currentColor.outputTotal > 0)) {
          colors.push({ ...currentColor });
        }
        currentColor = null;
        colorQtyTotal = 0;
      }
    });

    // Save last color if exists
    if (currentColor !== null) {
      const color = currentColor as ColorWiseData;
      if (color.inputTotal > 0 || color.outputTotal > 0) {
        colors.push({ ...color });
      }
    }

    if (colors.length === 0) {
      console.error('[Sewing I/O] No colors found for line', targetLine);
      return null;
    }

    // Calculate grand total
    const grandTotal = {
      inputTotal: colors.reduce((sum, c) => sum + c.inputTotal, 0),
      outputTotal: colors.reduce((sum, c) => sum + c.outputTotal, 0),
      lineWip: colors.reduce((sum, c) => sum + c.lineWip, 0),
      rejection: colors.reduce((sum, c) => sum + c.rejection, 0),
    };

    console.log(`[Sewing I/O] Parsed ${colors.length} colors for line ${targetLine}:`, 
      colors.map(c => `${c.color}: Order=${c.sizes[0]?.colorQty}, Input=${c.inputTotal}, Output=${c.outputTotal}, WIP=${c.lineWip}, Rejection=${c.rejection}`));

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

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
 * Extracts data from the specific line's row in line_wise section
 */
function parseLineDetail(htmlContent: string, targetLine: string): LineDetailData | null {
  try {
    // Find line_wise section
    const lineWiseMatch = htmlContent.split('<!-- ======================= for line wise excel ====================== -->');
    if (lineWiseMatch.length < 2) {
      console.error('[Sewing I/O] No line_wise section found');
      return null;
    }

    const $ = cheerio.load(lineWiseMatch[1]);
    
    let unit = '';
    let item = '';
    const colors: ColorWiseData[] = [];
    let currentColor: ColorWiseData | null = null;
    let colorQtyTotal = 0;
    let sizes: string[] = [];
    let poNo = '';

    // Parse line_wise table
    $('table.rpt_table tbody tr, table#table_bodys tbody tr').each((_, tr) => {
      const $tr = $(tr);
      const cells = $tr.find('td');
      const rowText = $tr.text();

      // Skip header rows
      if ($tr.find('th').length > 0) return;

      // Check for PO NO row (new color block)
      if (rowText.includes('PO NO=')) {
        // Save previous color if it has data
        if (currentColor && (currentColor.inputTotal > 0 || currentColor.outputTotal > 0)) {
          colors.push({ ...currentColor });
        }
        
        // Extract PO number
        const poMatch = rowText.match(/PO NO=\s*([^\s,]+)/);
        poNo = poMatch ? poMatch[1] : '';
        
        // Reset for new color
        currentColor = null;
        colorQtyTotal = 0;
        sizes = [];
        return;
      }

      // Check for color name row (colspan=2)
      if (cells.length >= 2) {
        const firstCell = $(cells[0]);
        const colspan = firstCell.attr('colspan');
        
        if (colspan === '2' && cells.length >= 3) {
          const colorText = firstCell.find('b').text().trim() || firstCell.text().trim();
          
          if (colorText && !colorText.includes('Size') && !colorText.includes('Color Qty') && !colorText.includes('Total')) {
            // This is color name row
            currentColor = {
              color: colorText,
              poNo: poNo,
              sizes: [],
              inputTotal: 0,
              outputTotal: 0,
              lineWip: 0,
              rejection: 0,
            };
            
            // Extract sizes from this row
            sizes = [];
            for (let i = 2; i < cells.length; i++) {
              const $cell = $(cells[i]);
              if ($cell.find('b').length > 0) {
                const sizeText = $cell.find('b').text().trim();
                if (sizeText && sizeText !== 'Size' && sizeText !== 'Total' && sizeText !== 'Remarks') {
                  sizes.push(sizeText);
                }
              }
            }
          }
        }
      }

      if (!currentColor) return;

      // Check for Color Qty row - extract Order Qty from Total column
      if (rowText.includes('Color Qty')) {
        // In Color Qty row, all values are in <b> tags
        // Pattern: <b>Color Qty</b>, <b>size1</b>, <b>size2</b>, ..., <b>Total_Input</b>, <b>size1</b>, ..., <b>Total_Output</b>
        // We need the FIRST total (after input sizes)
        
        const boldValues: number[] = [];
        
        cells.each((i, cell) => {
          const $cell = $(cell);
          const $bold = $cell.find('b');
          
          if ($bold.length > 0) {
            const text = $bold.text().trim();
            const num = parseNum(text);
            
            // Skip "Color Qty" text, only collect numbers
            if (!isNaN(num) && text !== '' && text !== 'Color Qty') {
              boldValues.push(num);
            }
          }
        });
        
        // The Order Qty is at position = sizes.length (the Total after all size values)
        // But we need to account for the structure properly
        // Actually the last bold value in the first half is the Input Total (Order Qty)
        // Let's take the middle value: total values / 2 would be around the split point
        
        // Simple approach: If we have 2 sets of values (input + output), 
        // the Total is at the middle point
        const halfPoint = Math.floor(boldValues.length / 2);
        
        if (boldValues.length > sizes.length) {
          // Order Qty should be the value right after all input sizes
          // That's at index = sizes.length (0-indexed)
          colorQtyTotal = boldValues[sizes.length];
          console.log(`[Color Qty] Sizes: ${sizes.length}, Bold values: ${boldValues.length}, Order Qty position: ${sizes.length}, Value: ${colorQtyTotal}`);
          console.log(`[Color Qty] All bold values:`, boldValues);
        }
        
        return;
      }

      // Check for line data rows - THIS IS WHERE WE GET THE ACTUAL DATA
      const lineCell = cells.length >= 2 ? $(cells[1]).text().trim().replace(/\s+/g, '').replace(/&nbsp;/g, '') : '';
      const cleanTargetLine = targetLine.replace(/\s+/g, '');
      
      if (lineCell === cleanTargetLine && currentColor !== null) {
        // Found the target line row!
        unit = $(cells[0]).text().trim();
        
        // Find all <strong> tags in this row - they contain the totals
        const strongValues: number[] = [];
        
        cells.each((i, cell) => {
          const $cell = $(cell);
          const $strong = $cell.find('strong');
          if ($strong.length > 0) {
            const text = $strong.text().trim();
            const num = parseNum(text);
            if (!isNaN(num)) {
              strongValues.push(num);
            }
          }
        });
        
        // Pattern: First <strong> = Input Total, Second <strong> = Output Total
        // Then WIP is the next cell after output total (not in strong)
        if (strongValues.length >= 2) {
          const inputTotal = strongValues[0];
          const outputTotal = strongValues[1];
          
          // Find WIP - it's after the second <strong> tag
          let wip = 0;
          let foundSecondStrong = false;
          let strongCount = 0;
          
          cells.each((i, cell) => {
            const $cell = $(cell);
            if ($cell.find('strong').length > 0) {
              strongCount++;
              if (strongCount === 2) {
                foundSecondStrong = true;
                // Next cell should be WIP
                if (i + 1 < cells.length) {
                  const wipText = $(cells[i + 1]).text().trim();
                  wip = parseNum(wipText);
                }
                return false; // break
              }
            }
          });
          
          currentColor.inputTotal = inputTotal;
          currentColor.outputTotal = outputTotal;
          currentColor.lineWip = wip;
          currentColor.rejection = 0;
          
          // Store Order Qty
          currentColor.sizes = [{ 
            size: 'Total', 
            colorQty: colorQtyTotal, 
            inputQty: inputTotal, 
            outputQty: outputTotal 
          }];
          
          console.log(`[Sewing I/O] Line ${targetLine} - ${currentColor.color}: Order=${colorQtyTotal}, Input=${inputTotal}, Output=${outputTotal}, WIP=${wip}`);
        }
        
        return;
      }

      // If we see Color Total row - we can get rejection from here if needed
      if (rowText.includes('Color Total')) {
        const color = currentColor;
        if (color !== null) {
          // If this color has inputTotal > 0, it means we found data for our target line
          // Now extract WIP and rejection from Color Total row
          if (color.inputTotal > 0) {
            // Find all numbers in Color Total row (not in first 3 cells)
            const nums: number[] = [];
            
            cells.each((i, cell) => {
              if (i < 3) return; // Skip first 3 cells
              const $cell = $(cell);
              const text = $cell.text().trim();
              const num = parseNum(text);
              
              if (text !== '' && text !== 'Color Total' && !isNaN(num)) {
                nums.push(num);
              }
            });
            
            // Last 2 numbers should be WIP and Rejection (or just WIP if no rejection column)
            if (nums.length >= 2) {
              const potentialWip = nums[nums.length - 2];
              const potentialRejection = nums[nums.length - 1];
              
              // Check if last value could be rejection (usually smaller than WIP)
              // If WIP already set from line row, use that; otherwise use Color Total
              if (color.lineWip === 0) {
                color.lineWip = potentialWip;
              }
              color.rejection = potentialRejection;
            }
          }
          
          if (color.inputTotal > 0 || color.outputTotal > 0) {
            colors.push({ ...color });
          }
          currentColor = null;
          colorQtyTotal = 0;
        }
      }
    });

    // Save last color if exists
    if (currentColor !== null) {
      const lastColor = currentColor as ColorWiseData;
      if (lastColor.inputTotal > 0 || lastColor.outputTotal > 0) {
        colors.push({ ...lastColor });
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

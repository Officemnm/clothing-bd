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
        const boldNums: number[] = [];
        const isTotalColumn: boolean[] = [];
        
        cells.each((_, cell) => {
          const $cell = $(cell);
          if ($cell.find('b').length > 0) {
            const text = $cell.text().trim();
            const num = parseNum(text);
            if (!isNaN(num) && text) {
              boldNums.push(num);
              // Check if this cell says "Total"
              const prevCell = $cell.prev();
              isTotalColumn.push(prevCell.find('b').text().includes('Total'));
            }
          }
        });
        
        // Find Order Qty - it's the value where previous cell says "Total"
        // Pattern: ...sizes..., <b>Total</b>, <b>12218</b> (this is order qty)
        if (boldNums.length > sizes.length) {
          colorQtyTotal = boldNums[sizes.length]; // Position after size values
        }
        return;
      }

      // Check for line data rows - THIS IS WHERE WE GET THE ACTUAL DATA
      const lineCell = cells.length >= 2 ? $(cells[1]).text().trim().replace(/\s+/g, '').replace(/&nbsp;/g, '') : '';
      const cleanTargetLine = targetLine.replace(/\s+/g, '');
      
      // Log every row we see
      if (lineCell && lineCell.length > 0 && lineCell.length <= 5) {
        console.log(`[ROW] Line cell: "${lineCell}", target: "${cleanTargetLine}", match: ${lineCell === cleanTargetLine}, cells: ${cells.length}`);
      }
      
      if (lineCell === cleanTargetLine && currentColor !== null) {
        // Found the target line row!
        unit = $(cells[0]).text().trim();
        
        console.log(`\n========== MATCHED LINE ${lineCell} for ${currentColor.color} ==========`);
        console.log(`Total cells: ${cells.length}, Sizes count: ${sizes.length}`);
        
        // Print all cells
        cells.each((i, cell) => {
          const $cell = $(cell);
          const text = $cell.text().trim();
          const style = $cell.attr('style') || '';
          const hasRed = style.includes('border-right: 2px solid red') || style.includes('border-right:2px solid red');
          console.log(`Cell ${i}: "${text}" ${hasRed ? '← RED BORDER' : ''}`);
        });
        
        // Direct approach: Find Input Total by red border, then calculate positions
        let inputTotal = 0;
        let inputTotalCellIndex = -1;
        
        // Find the cell with red border (Input Total)
        cells.each((i, cell) => {
          const $cell = $(cell);
          const style = $cell.attr('style') || '';
          if (style.includes('border-right: 2px solid red') || style.includes('border-right:2px solid red')) {
            inputTotal = parseNum($cell.text().trim());
            inputTotalCellIndex = i;
            console.log(`\n✓ Input Total found at cell ${i}: ${inputTotal}`);
          }
        });
        
        if (inputTotalCellIndex > 0 && currentColor !== null) {
          // After Input Total cell, we have:
          // - Next 'sizes.length' cells: Output sizes
          // - Then Output Total cell
          // - Then WIP cell
          
          const outputTotalCellIndex = inputTotalCellIndex + 1 + sizes.length;
          const wipCellIndex = outputTotalCellIndex + 1;
          
          console.log(`\nCalculated positions:`);
          console.log(`- Output Total cell index: ${outputTotalCellIndex}`);
          console.log(`- WIP cell index: ${wipCellIndex}`);
          
          let outputTotal = 0;
          let wip = 0;
          
          if (outputTotalCellIndex < cells.length) {
            const outputText = $(cells[outputTotalCellIndex]).text().trim();
            outputTotal = parseNum(outputText);
            console.log(`- Output Total (cell ${outputTotalCellIndex}): "${outputText}" → ${outputTotal}`);
          } else {
            console.log(`- Output Total cell ${outputTotalCellIndex} is OUT OF BOUNDS!`);
          }
          
          if (wipCellIndex < cells.length) {
            const wipText = $(cells[wipCellIndex]).text().trim();
            wip = parseNum(wipText);
            console.log(`- WIP (cell ${wipCellIndex}): "${wipText}" → ${wip}`);
          } else {
            console.log(`- WIP cell ${wipCellIndex} is OUT OF BOUNDS!`);
          }
          
          currentColor.inputTotal = inputTotal;
          currentColor.outputTotal = outputTotal;
          currentColor.lineWip = wip;
          currentColor.rejection = 0; // Will be updated from Color Total if needed
          
          // Store Order Qty
          currentColor.sizes = [{ 
            size: 'Total', 
            colorQty: colorQtyTotal, 
            inputQty: inputTotal, 
            outputQty: outputTotal 
          }];
          
          console.log(`\n✓✓✓ FINAL: Order=${colorQtyTotal}, Input=${inputTotal}, Output=${outputTotal}, WIP=${wip}\n`);
        } else {
          console.log(`\n✗✗✗ ERROR: No red border cell found!\n`);
        }
        
        return;
      }

      // If we see Color Total row - we can get rejection from here if needed
      if (rowText.includes('Color Total')) {
        const color = currentColor;
        if (color !== null) {
          // If this color has inputTotal > 0, it means we found data for our target line
          // Now extract rejection from Color Total row
          if (color.inputTotal > 0) {
            // Extract all numbers from Color Total row
            const nums: number[] = [];
            cells.each((i, cell) => {
              const $cell = $(cell);
              const text = $cell.text().trim();
              const num = parseNum(text);
              
              // Skip non-numeric cells
              if (text === '' || text === 'Color Total' || isNaN(num)) return;
              
              nums.push(num);
            });

            // Pattern in Color Total row:
            // [Size values input...] INPUT_TOTAL [Size values output...] OUTPUT_TOTAL WIP [REJECTION]
            // Rejection might be the last value after WIP
            const numSizes = sizes.length;
            
            if (nums.length >= (numSizes * 2) + 3) {
              // Try to get rejection - it's after: numSizes inputs + input total + numSizes outputs + output total + WIP
              const rejectionIndex = numSizes + 1 + numSizes + 2; // +1 for input total, +2 for output total and WIP
              if (rejectionIndex < nums.length) {
                color.rejection = nums[rejectionIndex];
              }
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

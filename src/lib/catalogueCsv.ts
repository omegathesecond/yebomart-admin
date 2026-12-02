import type { BarcodeInput } from '../api/client';

export const catalogueColumns = ['barcode','name','brand','packLabel','category','markets','source','sourceUrl','imageUrl'];
export const catalogueTemplate = catalogueColumns.join(',') + '\r\n';

/** Preserve codes as text, including leading zeros; reject ambiguous files. */
export function parseCatalogueCsv(csv: string): BarcodeInput[] {
  if (csv.length > 2 * 1024 * 1024) throw new Error('Choose a CSV file smaller than 2 MB.');
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false, endedQuote = false;
  const endCell = () => { row.push(cell); cell = ''; endedQuote = false; };
  const endRow = () => { endCell(); if (row.some(c => c.trim())) rows.push(row); row = []; };
  const value = csv.replace(/^\uFEFF/, '');
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (quoted) {
      if (c === '"') {
        if (value[i + 1] === '"') { cell += '"'; i++; }
        else { quoted = false; endedQuote = true; }
      } else cell += c;
    } else if (c === '"') {
      if (cell || endedQuote) throw new Error('A CSV quote is misplaced. Export a standard comma-separated CSV.');
      quoted = true;
    } else if (c === ',') endCell();
    else if (c === '\n' || c === '\r') { endRow(); if (c === '\r' && value[i + 1] === '\n') i++; }
    else {
      if (endedQuote) throw new Error('Unexpected text after a closing CSV quote.');
      cell += c;
    }
  }
  if (quoted) throw new Error('A CSV quote is not closed.');
  if (cell || row.length || endedQuote) endRow();
  const headers = rows.shift()?.map(h => h.trim());
  if (!headers || !headers.includes('barcode') || !headers.includes('name') || !headers.includes('source'))
    throw new Error('The CSV needs barcode, name and source columns. Download the template.');
  if (new Set(headers).size !== headers.length || headers.some(h => !catalogueColumns.includes(h)))
    throw new Error('The CSV has duplicate or unknown columns. Use only the template columns.');
  if (!rows.length || rows.length > 500) throw new Error('Import between 1 and 500 products at a time.');
  const seen = new Set<string>();
  return rows.map((values, index) => {
    if (values.length !== headers.length) throw new Error(`Row ${index + 2} has the wrong number of columns.`);
    const data = Object.fromEntries(headers.map((h, i) => [h, values[i].trim()]));
    if (!/^\d{8}$|^\d{12,14}$/.test(data.barcode) || !data.name || !data.source)
      throw new Error(`Row ${index + 2} needs a barcode as digits, a name and a source. Keep barcode columns as text in spreadsheets.`);
    const key = data.barcode.padStart(14, '0');
    if (seen.has(key)) throw new Error(`Row ${index + 2} repeats a barcode in this file.`);
    seen.add(key);
    return {
      barcode: data.barcode, name: data.name, source: data.source,
      brand: data.brand || '', packLabel: data.packLabel || '', category: data.category || '',
      markets: data.markets ? data.markets.split('|').map(m => m.trim().toUpperCase()) : [],
      sourceUrl: data.sourceUrl || '', imageUrl: data.imageUrl || '',
    };
  });
}

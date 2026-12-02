import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalogueCsv } from '../src/lib/catalogueCsv.ts';
test('preserves leading zeros and quoted commas, quotes, CRLF and multiline fields',()=> {
 const [p]=parseCatalogueCsv('\uFEFFbarcode,name,source,markets\r\n0036000291452,"Name, ""variant""","Supplier\nlabel",SZ|ZA\r\n');
 assert.equal(p.barcode,'0036000291452'); assert.equal(p.name,'Name, "variant"'); assert.equal(p.source,'Supplier\nlabel'); assert.deepEqual(p.markets,['SZ','ZA']);
});
test('rejects duplicate equivalent UPC/EAN records',()=>assert.throws(()=>parseCatalogueCsv('barcode,name,source\n036000291452,A,Package\n0036000291452,B,Package'),/repeats/));
test('rejects prices, unknown or duplicate columns',()=> {
 for(const csv of ['barcode,name,source,costPrice\n036000291452,A,P,4','barcode,name,name,source\n036000291452,A,A,P']) assert.throws(()=>parseCatalogueCsv(csv),/unknown/);
});
test('rejects scientific notation, unclosed quotes and mismatched rows',()=> {
 for(const csv of ['barcode,name,source\n3.6e10,A,P','barcode,name,source\n036000291452,"A,P','barcode,name,source\n036000291452,A']) assert.throws(()=>parseCatalogueCsv(csv));
});
test('rejects files above the import limits',()=> {
 assert.throws(()=>parseCatalogueCsv('barcode,name,source\n'),/between/);
 assert.throws(()=>parseCatalogueCsv('x'.repeat(2*1024*1024+1)),/smaller/);
});

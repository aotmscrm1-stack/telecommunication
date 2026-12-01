import * as XLSX from 'xlsx';
import { numberToWords } from './numberToWords';

/**
 * Bulk Excel support for the Quotation and Tax Invoice generators.
 * One spreadsheet row = one line item. Rows sharing the same document number
 * are merged into a single document holding multiple items.
 */

export const QUOTATION_EXCEL_COLUMNS = [
  { key: 'doc_no', header: 'Quotation No *', required: true, width: 22, example: 'AOTMS-FEB-Q08', description: 'Unique quotation number. Repeat the same number on extra rows to add more items to one quotation.' },
  { key: 'doc_date', header: 'Quotation Date', required: false, width: 18, example: '20/02/2026', description: 'Date printed on the quotation (DD/MM/YYYY)' },
  { key: 'valid_till', header: 'Valid Till', required: false, width: 16, example: '02/03/2026', description: 'Date until which the quotation stays valid' },
  { key: 'client_name', header: 'Client Name *', required: true, width: 28, example: 'MODERN ACADEMY', description: 'Academy / company the quotation is addressed to' },
  { key: 'client_address', header: 'Client Address', required: false, width: 42, example: '40-7-31, Moghalrajpuram, Vijayawada - 520010', description: 'Client address printed under the name' },
  { key: 'client_mobile', header: 'Client Mobile', required: false, width: 18, example: '+91 95020 93357', description: 'Client contact number' },
  { key: 'client_email', header: 'Client Email', required: false, width: 26, example: 'info@modernacademy.in', description: 'Client email address' },
  { key: 'particulars', header: 'Particulars *', required: true, width: 34, example: 'Tally Workshop', description: 'Workshop / service being quoted' },
  { key: 'to_target', header: 'Target (To)', required: false, width: 14, example: 'B.com', description: 'Audience the workshop targets' },
  { key: 'days', header: 'Days', required: false, width: 12, example: 45, description: 'Duration in days' },
  { key: 'price_per_day', header: 'Price Per Day (INR)', required: false, width: 18, example: 2000, description: 'Rate charged per day' },
  { key: 'amount', header: 'Final Price (INR)', required: false, width: 18, example: 90000, description: 'Total for the line item. When left blank it is calculated as Days x Price Per Day.' },
  { key: 'payment_terms_1', header: 'Payment Term 1', required: false, width: 30, example: '50% Advance on Day 1', description: 'First payment term printed on the quotation' },
  { key: 'payment_terms_2', header: 'Payment Term 2', required: false, width: 30, example: '50% after Workshop completion', description: 'Second payment term' },
  { key: 'payment_note', header: 'Payment Note', required: false, width: 30, example: '*Note: GST & TDS Applicable*', description: 'Footnote printed below the payment terms' },
];

export const B2B_QUOTATION_EXCEL_COLUMNS = [
  { key: 'doc_no', header: 'Quotation No *', required: true, width: 22, example: 'AOTMS-B2B-Q08', description: 'Unique B2B quotation number. Repeat the same number on extra rows to add more items to one quotation.' },
  { key: 'doc_date', header: 'Quotation Date', required: false, width: 18, example: '20/02/2026', description: 'Date printed on the quotation (DD/MM/YYYY)' },
  { key: 'valid_till', header: 'Valid Till', required: false, width: 16, example: '02/03/2026', description: 'Date until which the quotation stays valid' },
  { key: 'client_name', header: 'Client Name *', required: true, width: 28, example: 'ACME TECHNOLOGIES PVT LTD', description: 'Company the quotation is addressed to' },
  { key: 'client_address', header: 'Client Address', required: false, width: 42, example: 'Plot 12, Gachibowli, Hyderabad - 500032', description: 'Client address printed under the name' },
  { key: 'client_mobile', header: 'Client Mobile', required: false, width: 18, example: '+91 95020 93357', description: 'Client contact number' },
  { key: 'client_email', header: 'Client Email', required: false, width: 26, example: 'purchase@acme.in', description: 'Client email address' },
  { key: 'particulars', header: 'Particulars *', required: true, width: 34, example: 'Annual Maintenance Contract', description: 'Product / service being quoted' },
  { key: 'quantity', header: 'Quantity', required: false, width: 12, example: 2, description: 'Units being quoted. Final Price is calculated as Quantity x Price when left blank.' },
  { key: 'price', header: 'Price (INR)', required: false, width: 16, example: 45000, description: 'Price per unit' },
  { key: 'amount', header: 'Final Price (INR)', required: false, width: 18, example: 90000, description: 'Total for the line item. When left blank it is calculated as Quantity x Price.' },
  { key: 'payment_terms_1', header: 'Payment Term 1', required: false, width: 30, example: '50% Advance on Order', description: 'First payment term printed on the quotation' },
  { key: 'payment_terms_2', header: 'Payment Term 2', required: false, width: 30, example: '50% after Delivery', description: 'Second payment term' },
  { key: 'payment_note', header: 'Payment Note', required: false, width: 30, example: '*Note: GST & TDS Applicable*', description: 'Footnote printed below the payment terms' },
];

export const INVOICE_EXCEL_COLUMNS = [
  { key: 'doc_no', header: 'Invoice No *', required: true, width: 22, example: 'AOTMS-AUGINV02', description: 'Unique invoice number. Repeat the same number on extra rows to add more items to one invoice.' },
  { key: 'doc_date', header: 'Invoice Date', required: false, width: 18, example: '5/8/2026', description: 'Date printed on the tax invoice' },
  { key: 'due_date', header: 'Due Date', required: false, width: 16, example: '10/8/2026', description: 'Payment due date' },
  { key: 'client_name', header: 'Client Name *', required: true, width: 30, example: 'Usharaama Educational Academy', description: 'Academy / company the invoice is billed to' },
  { key: 'client_address', header: 'Client Address', required: false, width: 42, example: 'NH-5, Near Gannavaram, Telaprolu, Vijayawada', description: 'Billing address printed on the invoice' },
  { key: 'client_mobile', header: 'Client Mobile', required: false, width: 18, example: '9876543210', description: 'Client contact number' },
  { key: 'client_email', header: 'Client Email', required: false, width: 26, example: 'billing@academy.in', description: 'Client email address' },
  { key: 'particulars', header: 'Particulars *', required: true, width: 34, example: 'Workshop - Intelligent AI Development', description: 'Service / workshop being invoiced' },
  { key: 'sac', header: 'SAC Code', required: false, width: 14, example: '999293', description: 'SAC / HSN code printed on the invoice' },
  { key: 'rate', header: 'Rate (INR)', required: false, width: 14, example: 7000, description: 'Rate per day / unit' },
  { key: 'per', header: 'Per (Unit/Days)', required: false, width: 16, example: '6Days', description: 'Quantity description, e.g. 6Days or 1Unit. A plain number becomes "6Days".' },
  { key: 'amount', header: 'Amount (INR)', required: false, width: 16, example: 42000, description: 'Line item total. When left blank it is calculated as Rate x quantity from Per.' },
  { key: 'cgst_rate', header: 'CGST %', required: false, width: 12, example: 9, description: 'CGST percentage (default 9)' },
  { key: 'sgst_rate', header: 'SGST %', required: false, width: 12, example: 9, description: 'SGST percentage (default 9)' },
  { key: 'payment_note', header: 'Payment Note', required: false, width: 30, example: 'Terms Of Payment - 5Days', description: 'Payment terms line printed on the invoice' },
];

export const B2B_INVOICE_EXCEL_COLUMNS = [
  { key: 'doc_no', header: 'Invoice No *', required: true, width: 22, example: 'AOTMS-B2B-INV08', description: 'Unique B2B invoice number. Repeat the same number on extra rows to add more items to one invoice.' },
  { key: 'doc_date', header: 'Invoice Date', required: false, width: 18, example: '5/8/2026', description: 'Date printed on the B2B tax invoice' },
  { key: 'due_date', header: 'Due Date', required: false, width: 16, example: '10/8/2026', description: 'Payment due date' },
  { key: 'client_name', header: 'Client Name *', required: true, width: 30, example: 'ACME TECHNOLOGIES PVT LTD', description: 'Company the invoice is billed to' },
  { key: 'client_address', header: 'Client Address', required: false, width: 42, example: 'Plot 12, Gachibowli, Hyderabad - 500032', description: 'Billing address printed on the invoice' },
  { key: 'client_mobile', header: 'Client Mobile', required: false, width: 18, example: '+91 95020 93357', description: 'Client contact number' },
  { key: 'client_email', header: 'Client Email', required: false, width: 26, example: 'purchase@acme.in', description: 'Client email address' },
  { key: 'particulars', header: 'Particulars *', required: true, width: 34, example: 'Workshop - Intelligent AI Development', description: 'Product / service being invoiced' },
  { key: 'quantity', header: 'Quantity', required: false, width: 12, example: 6, description: 'Units being invoiced. Final Price is calculated as Quantity x Price when left blank.' },
  { key: 'price', header: 'Price (INR)', required: false, width: 16, example: 7000, description: 'Price per unit' },
  { key: 'amount', header: 'Final Price (INR)', required: false, width: 18, example: 42000, description: 'Total for the line item. When left blank it is calculated as Quantity x Price.' },
  { key: 'cgst_rate', header: 'CGST %', required: false, width: 12, example: 9, description: 'CGST percentage (default 9)' },
  { key: 'sgst_rate', header: 'SGST %', required: false, width: 12, example: 9, description: 'SGST percentage (default 9)' },
  { key: 'payment_note', header: 'Payment Note', required: false, width: 30, example: 'Terms Of Payment - 5Days', description: 'Payment terms line printed on the invoice' },
];

const QUOTATION_HEADER_MAP = {
  quotationno: 'doc_no', quotationnumber: 'doc_no', quoteno: 'doc_no', quotenumber: 'doc_no', qno: 'doc_no',
  docno: 'doc_no', documentno: 'doc_no', refno: 'doc_no',
  quotationdate: 'doc_date', quotedate: 'doc_date', date: 'doc_date',
  validtill: 'valid_till', validity: 'valid_till', validupto: 'valid_till',
  clientname: 'client_name', client: 'client_name', customername: 'client_name', quotationto: 'client_name', quotedto: 'client_name', name: 'client_name',
  clientaddress: 'client_address', address: 'client_address',
  clientmobile: 'client_mobile', mobile: 'client_mobile', phone: 'client_mobile', contact: 'client_mobile',
  clientemail: 'client_email', email: 'client_email', mail: 'client_email',
  particulars: 'particulars', particular: 'particulars', description: 'particulars', service: 'particulars', item: 'particulars', workshop: 'particulars',
  target: 'to_target', to: 'to_target', totarget: 'to_target',
  days: 'days', duration: 'days', nofdays: 'days', totaldays: 'days',
  priceperday: 'price_per_day', perdayprice: 'price_per_day', perday: 'price_per_day', rate: 'price_per_day',
  priceperdayinr: 'price_per_day', rateinr: 'price_per_day',
  finalprice: 'amount', finalpriceinr: 'amount', amount: 'amount', amountinr: 'amount', total: 'amount', totalamount: 'amount', price: 'amount',
  paymentterm1: 'payment_terms_1', paymentterms1: 'payment_terms_1', term1: 'payment_terms_1',
  paymentterm2: 'payment_terms_2', paymentterms2: 'payment_terms_2', term2: 'payment_terms_2',
  paymentnote: 'payment_note', note: 'payment_note', terms: 'payment_note', paymentterms: 'payment_note',
};

const B2B_QUOTATION_HEADER_MAP = {
  quotationno: 'doc_no', quotationnumber: 'doc_no', quoteno: 'doc_no', quotenumber: 'doc_no', qno: 'doc_no',
  docno: 'doc_no', documentno: 'doc_no', refno: 'doc_no',
  quotationdate: 'doc_date', quotedate: 'doc_date', date: 'doc_date',
  validtill: 'valid_till', validity: 'valid_till', validupto: 'valid_till',
  clientname: 'client_name', client: 'client_name', customername: 'client_name', quotationto: 'client_name', quotedto: 'client_name', billedto: 'client_name', name: 'client_name',
  clientaddress: 'client_address', address: 'client_address',
  clientmobile: 'client_mobile', mobile: 'client_mobile', phone: 'client_mobile', contact: 'client_mobile',
  clientemail: 'client_email', email: 'client_email', mail: 'client_email',
  particulars: 'particulars', particular: 'particulars', description: 'particulars', service: 'particulars', item: 'particulars', product: 'particulars',
  quantity: 'quantity', qty: 'quantity', noofquantity: 'quantity', noofunits: 'quantity', units: 'quantity', nos: 'quantity',
  price: 'price', priceinr: 'price', unitprice: 'price', priceperunit: 'price', rate: 'price', rateinr: 'price',
  finalprice: 'amount', finalpriceinr: 'amount', amount: 'amount', amountinr: 'amount', total: 'amount', totalamount: 'amount',
  paymentterm1: 'payment_terms_1', paymentterms1: 'payment_terms_1', term1: 'payment_terms_1',
  paymentterm2: 'payment_terms_2', paymentterms2: 'payment_terms_2', term2: 'payment_terms_2',
  paymentnote: 'payment_note', note: 'payment_note', terms: 'payment_note', paymentterms: 'payment_note',
};

const INVOICE_HEADER_MAP = {
  invoiceno: 'doc_no', invoicenumber: 'doc_no', invno: 'doc_no', billno: 'doc_no',
  docno: 'doc_no', documentno: 'doc_no', refno: 'doc_no',
  invoicedate: 'doc_date', billdate: 'doc_date', date: 'doc_date',
  duedate: 'due_date', paymentduedate: 'due_date',
  clientname: 'client_name', client: 'client_name', customername: 'client_name', billedto: 'client_name', billto: 'client_name', name: 'client_name',
  clientaddress: 'client_address', address: 'client_address', billingaddress: 'client_address',
  clientmobile: 'client_mobile', mobile: 'client_mobile', phone: 'client_mobile', contact: 'client_mobile',
  clientemail: 'client_email', email: 'client_email', mail: 'client_email',
  particulars: 'particulars', particular: 'particulars', description: 'particulars', service: 'particulars', item: 'particulars',
  sac: 'sac', saccode: 'sac', hsn: 'sac', hsnsac: 'sac',
  rate: 'rate', rateinr: 'rate', priceperday: 'rate', rateperday: 'rate', perdayrate: 'rate',
  per: 'per', unit: 'per', quantity: 'per', qty: 'per', perunit: 'per', perunitdays: 'per',
  amount: 'amount', amountinr: 'amount', finalprice: 'amount', total: 'amount', totalamount: 'amount',
  cgst: 'cgst_rate', cgstpercent: 'cgst_rate', cgstrate: 'cgst_rate',
  sgst: 'sgst_rate', sgstpercent: 'sgst_rate', sgstrate: 'sgst_rate',
  paymentnote: 'payment_note', note: 'payment_note', terms: 'payment_note', paymentterms: 'payment_note',
};

const B2B_INVOICE_HEADER_MAP = {
  invoiceno: 'doc_no', invoicenumber: 'doc_no', invno: 'doc_no', billno: 'doc_no',
  docno: 'doc_no', documentno: 'doc_no', refno: 'doc_no',
  invoicedate: 'doc_date', billdate: 'doc_date', date: 'doc_date',
  duedate: 'due_date', paymentduedate: 'due_date',
  clientname: 'client_name', client: 'client_name', customername: 'client_name', billedto: 'client_name', billto: 'client_name', name: 'client_name',
  clientaddress: 'client_address', address: 'client_address', billingaddress: 'client_address',
  clientmobile: 'client_mobile', mobile: 'client_mobile', phone: 'client_mobile', contact: 'client_mobile',
  clientemail: 'client_email', email: 'client_email', mail: 'client_email',
  particulars: 'particulars', particular: 'particulars', description: 'particulars', service: 'particulars', item: 'particulars', product: 'particulars',
  quantity: 'quantity', qty: 'quantity', noofquantity: 'quantity', noofunits: 'quantity', units: 'quantity', nos: 'quantity',
  price: 'price', priceinr: 'price', unitprice: 'price', priceperunit: 'price', rate: 'price', rateinr: 'price',
  amount: 'amount', amountinr: 'amount', finalprice: 'amount', total: 'amount', totalamount: 'amount',
  cgst: 'cgst_rate', cgstpercent: 'cgst_rate', cgstrate: 'cgst_rate',
  sgst: 'sgst_rate', sgstpercent: 'sgst_rate', sgstrate: 'sgst_rate',
  paymentnote: 'payment_note', note: 'payment_note', terms: 'payment_note', paymentterms: 'payment_note',
};

const NUMERIC_FIELDS = new Set(['price_per_day', 'rate', 'amount', 'cgst_rate', 'sgst_rate', 'quantity', 'price']);
const DATE_FIELDS = new Set(['doc_date', 'valid_till', 'due_date']);

// Fields shared by every row of the same document (taken from the first non-empty cell)
const DOC_FIELDS = [
  'doc_date', 'valid_till', 'due_date', 'client_name', 'client_address', 'client_mobile',
  'client_email', 'payment_note', 'payment_terms_1', 'payment_terms_2', 'cgst_rate', 'sgst_rate',
];

const ROW_FIELDS = [
  'doc_no', 'doc_date', 'valid_till', 'due_date', 'client_name', 'client_address', 'client_mobile',
  'client_email', 'particulars', 'to_target', 'days', 'price_per_day', 'rate', 'sac', 'per',
  'amount', 'cgst_rate', 'sgst_rate', 'payment_note', 'payment_terms_1', 'payment_terms_2', 'quantity', 'price',
];

function normalizeHeader(str) {
  return String(str || '')
    .replace(/\(.*?\)/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function toNumber(val) {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(String(val).replace(/[^0-9.-]/g, ''));
  return Number.isNaN(num) ? 0 : num;
}

/**
 * Keeps dates as the printable text used on the documents (DD/MM/YYYY).
 */
function formatDateText(val) {
  if (val === '' || val === null || val === undefined) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const d = String(val.getDate()).padStart(2, '0');
    const m = String(val.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${val.getFullYear()}`;
  }
  if (typeof val === 'number' && val > 20000 && val < 60000) {
    const jsDate = new Date(Math.round((val - 25569) * 86400 * 1000));
    if (!Number.isNaN(jsDate.getTime())) {
      const d = String(jsDate.getUTCDate()).padStart(2, '0');
      const m = String(jsDate.getUTCMonth() + 1).padStart(2, '0');
      return `${d}/${m}/${jsDate.getUTCFullYear()}`;
    }
  }
  return String(val).trim();
}

function normalizeDaysText(val) {
  if (val === '' || val === null || val === undefined) return '';
  const digits = String(val).replace(/[^0-9.]/g, '');
  return digits ? `${digits} Days` : String(val).trim();
}

function normalizePerText(val, daysNum) {
  const str = String(val ?? '').trim();
  if (!str) return daysNum > 1 ? `${daysNum}Days` : '1Unit';
  return /^\d+(\.\d+)?$/.test(str) ? `${str}Days` : str;
}

function amountInWords(total) {
  const rounded = Math.round(Number(total) || 0);
  if (rounded <= 0) return 'INR Zero Only';
  const words = numberToWords(rounded).replace(/^Rupees\s+/i, '').replace(/\s+Only$/i, '').trim();
  return `INR ${words} Only`;
}

export function calculateQuotationTotal(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

export function calculateInvoiceTotals(items = [], cgstRate, sgstRate) {
  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const cRate = cgstRate === '' || cgstRate === undefined || cgstRate === null ? 9 : toNumber(cgstRate);
  const sRate = sgstRate === '' || sgstRate === undefined || sgstRate === null ? 9 : toNumber(sgstRate);
  const cgstAmount = Math.round(subtotal * (cRate / 100));
  const sgstAmount = Math.round(subtotal * (sRate / 100));
  const totalAmount = subtotal + cgstAmount + sgstAmount;

  return {
    subtotal,
    cgst_rate: cRate,
    cgst_amount: cgstAmount,
    sgst_rate: sRate,
    sgst_amount: sgstAmount,
    gst_amount: cgstAmount + sgstAmount,
    total_amount: totalAmount,
    net_earnings_in_words: amountInWords(totalAmount),
  };
}

function writeTemplateFile(columns, sheetName, sampleRows, filename) {
  const wb = XLSX.utils.book_new();

  const ws = XLSX.utils.aoa_to_sheet([columns.map((c) => c.header), ...sampleRows]);
  ws['!cols'] = columns.map((c) => ({ wch: c.width }));
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  XLSX.writeFile(wb, filename);
}

export function generateQuotationExcelTemplate() {
  writeTemplateFile(QUOTATION_EXCEL_COLUMNS, 'Quotation Data', quotationSampleRows(), 'AOTMS_Quotation_Bulk_Template.xlsx');
}

export function generateB2BQuotationExcelTemplate() {
  writeTemplateFile(B2B_QUOTATION_EXCEL_COLUMNS, 'Quotation Data', b2bQuotationSampleRows(), 'AOTMS_B2B_Quotation_Bulk_Template.xlsx');
}

function b2bQuotationSampleRows() {
  return [
    ['AOTMS-B2B-Q08', '20/02/2026', '02/03/2026', 'ACME TECHNOLOGIES PVT LTD', 'Plot 12, Gachibowli, Hyderabad - 500032', '+91 95020 93357', 'purchase@acme.in', 'Annual Maintenance Contract', 2, 45000, 90000, '50% Advance on Order', '50% after Delivery', '*Note: GST & TDS Applicable*'],
    ['AOTMS-B2B-Q09', '22/02/2026', '06/03/2026', 'NOVA INDUSTRIES', 'Benz Circle, Vijayawada - 520010', '+91 98480 11223', 'office@novaindustries.in', 'Corporate Training Program', 30, 2500, 75000, '50% Advance on Order', '50% after Delivery', '*Note: GST & TDS Applicable*'],
    ['AOTMS-B2B-Q09', '', '', '', '', '', '', 'Onboarding Workshop', 5, 6000, 30000, '', '', ''],
  ];
}

function quotationSampleRows() {
  return [
    ['AOTMS-FEB-Q08', '20/02/2026', '02/03/2026', 'MODERN ACADEMY', '40-7-31, Moghalrajpuram, Vijayawada - 520010', '+91 95020 93357', 'info@modernacademy.in', 'Tally Workshop', 'B.com', 45, 2000, 90000, '50% Advance on Day 1', '50% after Workshop completion', '*Note: GST & TDS Applicable*'],
    ['AOTMS-FEB-Q09', '22/02/2026', '06/03/2026', 'SRI CHAITANYA JUNIOR COLLEGE', 'Benz Circle, Vijayawada - 520010', '+91 98480 11223', 'office@srichaitanya.in', 'Full Stack Web Development Workshop', 'B.Tech / MCA', 30, 2500, 75000, '50% Advance on Day 1', '50% after Workshop completion', '*Note: GST & TDS Applicable*'],
    ['AOTMS-FEB-Q09', '', '', '', '', '', '', 'Placement Readiness Bootcamp', 'Final Year', 10, 3000, 30000, '', '', ''],
  ];
}

export function generateInvoiceExcelTemplate() {
  writeTemplateFile(INVOICE_EXCEL_COLUMNS, 'Invoice Data', invoiceSampleRows(), 'AOTMS_Invoice_Bulk_Template.xlsx');
}

export function generateB2BInvoiceExcelTemplate() {
  writeTemplateFile(B2B_INVOICE_EXCEL_COLUMNS, 'Invoice Data', b2bInvoiceSampleRows(), 'AOTMS_B2B_Invoice_Bulk_Template.xlsx');
}

function b2bInvoiceSampleRows() {
  return [
    ['AOTMS-B2B-INV08', '5/8/2026', '10/8/2026', 'ACME TECHNOLOGIES PVT LTD', 'Plot 12, Gachibowli, Hyderabad - 500032', '+91 95020 93357', 'purchase@acme.in', 'Workshop - Intelligent AI Development', 6, 7000, 42000, 9, 9, 'Terms Of Payment - 5Days'],
    ['AOTMS-B2B-INV09', '12/8/2026', '17/8/2026', 'NOVA INDUSTRIES', 'Benz Circle, Vijayawada - 520010', '+91 98480 11223', 'office@novaindustries.in', 'Annual Maintenance Contract', 1, 90000, 90000, 9, 9, 'Terms Of Payment - 5Days'],
  ];
}

function invoiceSampleRows() {
  return [
    ['AOTMS-AUGINV02', '5/8/2026', '10/8/2026', 'Usharaama Educational Academy', 'NH-5, Near Gannavaram, Telaprolu, Unguturu, Krishna, AP-521109', '', 'anusid.1517@gmail.com', 'Workshop - Intelligent AI Development', '999293', 7000, '6Days', 42000, 9, 9, 'Terms Of Payment - 5Days'],
    ['AOTMS-AUGINV03', '12/8/2026', '17/8/2026', 'Modern Academy', '40-7-31, Moghalrajpuram, Vijayawada - 520010', '+91 95020 93357', 'info@modernacademy.in', 'Tally Workshop', '999293', 2000, '45Days', 90000, 9, 9, 'Terms Of Payment - 5Days'],
  ];
}

function buildRowObject(rawRow, headerMap, rowNumber) {
  const rowObj = {};
  ROW_FIELDS.forEach((field) => { rowObj[field] = ''; });
  rowObj.rowNumber = rowNumber;

  Object.keys(headerMap).forEach((colIdx) => {
    const field = headerMap[colIdx];
    const rawVal = rawRow[colIdx];

    if (DATE_FIELDS.has(field)) {
      rowObj[field] = formatDateText(rawVal);
    } else if (NUMERIC_FIELDS.has(field)) {
      rowObj[field] = rawVal === '' || rawVal === null || rawVal === undefined ? '' : toNumber(rawVal);
    } else if (field === 'doc_no') {
      rowObj[field] = String(rawVal ?? '').trim();
    } else {
      rowObj[field] = String(rawVal ?? '').trim();
    }
  });

  return rowObj;
}

function buildQuotationItem(row, index) {
  const errors = [];
  const particulars = String(row.particulars || '').trim();
  const daysNum = toNumber(row.days);
  const price = toNumber(row.price_per_day);
  let amount = toNumber(row.amount);

  if (!particulars) errors.push(`Row ${row.rowNumber}: Particulars is required`);

  if (!amount && price > 0 && daysNum > 0) amount = price * daysNum;

  if (!(amount > 0)) {
    errors.push(`Row ${row.rowNumber}: Enter a Final Price or Price Per Day and Days`);
  }

  return {
    errors,
    item: {
      sno: index + 1,
      particulars,
      to_target: String(row.to_target || '').trim(),
      days: normalizeDaysText(row.days),
      price_per_day: price,
      amount,
    },
  };
}

function buildB2BQuotationItem(row, index) {
  const errors = [];
  const particulars = String(row.particulars || '').trim();
  const quantity = toNumber(row.quantity) || 0;
  const price = toNumber(row.price);
  let amount = toNumber(row.amount);

  if (!particulars) errors.push(`Row ${row.rowNumber}: Particulars is required`);

  if (!amount && price > 0) amount = (quantity > 0 ? quantity : 1) * price;

  if (!(amount > 0)) {
    errors.push(`Row ${row.rowNumber}: Enter a Final Price or Quantity and Price`);
  }

  return {
    errors,
    item: {
      sno: index + 1,
      particulars,
      quantity: quantity > 0 ? quantity : 1,
      price,
      amount,
    },
  };
}

function buildInvoiceItem(row, index) {
  const errors = [];
  const particulars = String(row.particulars || '').trim();
  const rate = toNumber(row.rate);
  const daysNum = toNumber(row.per) || toNumber(row.days) || 1;
  let amount = toNumber(row.amount);

  if (!particulars) errors.push(`Row ${row.rowNumber}: Particulars is required`);
  if (!amount && rate > 0) amount = rate * daysNum;
  if (!(amount > 0)) errors.push(`Row ${row.rowNumber}: Enter an Amount or Rate`);

  return {
    errors,
    item: {
      sno: index + 1,
      particulars,
      sac: String(row.sac || '').trim(),
      rate,
      per: normalizePerText(row.per, daysNum),
      amount,
    },
  };
}

function buildB2BInvoiceItem(row, index) {
  const errors = [];
  const particulars = String(row.particulars || '').trim();
  const quantity = toNumber(row.quantity) || 0;
  const price = toNumber(row.price);
  let amount = toNumber(row.amount);

  if (!particulars) errors.push(`Row ${row.rowNumber}: Particulars is required`);

  if (!amount && price > 0) amount = (quantity > 0 ? quantity : 1) * price;

  if (!(amount > 0)) {
    errors.push(`Row ${row.rowNumber}: Enter a Final Price or Quantity and Price`);
  }

  return {
    errors,
    item: {
      sno: index + 1,
      particulars,
      quantity: quantity > 0 ? quantity : 1,
      price,
      amount,
    },
  };
}

/**
 * Groups spreadsheet rows into documents and validates each document.
 */
function buildDocuments(rawRows, docType) {
  const isB2BQuotation = docType === 'b2b_quotation';
  const isB2BInvoice = docType === 'b2b_invoice';
  const isQuotation = docType === 'quotation' || isB2BQuotation;
  const groups = new Map();
  const allRows = [];
  const validRows = [];
  const invalidRows = [];
  let lineItemCount = 0;

  rawRows.forEach((row) => {
    if (!row.doc_no) {
      allRows.push({
        rowNumber: row.rowNumber,
        isValid: false,
        isDuplicate: false,
        errors: [`Row ${row.rowNumber}: ${isQuotation ? 'Quotation' : 'Invoice'} No is required`],
        data: { invoice_number: '', client_name: row.client_name, invoice_date: row.doc_date, items_count: 0, total_amount: 0 },
        calculated: { total_amount: 0 },
      });
      return;
    }

    const key = row.doc_no.toLowerCase();
    if (!groups.has(key)) {
      const group = { doc_no: row.doc_no, firstRowNumber: row.rowNumber, rows: [] };
      DOC_FIELDS.forEach((field) => { group[field] = ''; });
      groups.set(key, group);
    }

    const group = groups.get(key);
    DOC_FIELDS.forEach((field) => {
      if ((group[field] === '' || group[field] === undefined) && row[field] !== '') {
        group[field] = row[field];
      }
    });
    group.rows.push(row);
  });

  groups.forEach((group) => {
    const errors = [];
    const items = [];

    group.rows.forEach((row) => {
      let built;
      if (isB2BQuotation) built = buildB2BQuotationItem(row, items.length);
      else if (isB2BInvoice) built = buildB2BInvoiceItem(row, items.length);
      else if (isQuotation) built = buildQuotationItem(row, items.length);
      else built = buildInvoiceItem(row, items.length);
      errors.push(...built.errors);
      if (built.item.particulars) items.push(built.item);
    });

    if (!String(group.client_name || '').trim()) {
      errors.push(`Row ${group.firstRowNumber}: Client Name is required`);
    }
    if (items.length === 0) {
      errors.push(`Row ${group.firstRowNumber}: At least one valid line item is required`);
    }

    const totals = isQuotation
      ? { total_amount: calculateQuotationTotal(items) }
      : calculateInvoiceTotals(items, group.cgst_rate, group.sgst_rate);

    const doc = isQuotation
      ? {
        doc_type: docType,
        type: docType,
        invoice_number: group.doc_no,
        invoice_date: group.doc_date,
        valid_till: group.valid_till,
        client_name: String(group.client_name || '').trim(),
        client_address: group.client_address,
        client_mobile: group.client_mobile,
        client_email: group.client_email,
        items,
        total_amount: totals.total_amount,
        payment_terms_1: group.payment_terms_1,
        payment_terms_2: group.payment_terms_2,
        payment_note: group.payment_note,
      }
      : {
        doc_type: docType,
        type: docType,
        invoice_number: group.doc_no,
        invoice_date: group.doc_date,
        due_date: group.due_date,
        client_name: String(group.client_name || '').trim(),
        client_address: group.client_address,
        client_mobile: group.client_mobile,
        client_email: group.client_email,
        items,
        ...totals,
        payment_note: group.payment_note,
      };

    const isValid = errors.length === 0;
    lineItemCount += items.length;

    allRows.push({
      rowNumber: group.firstRowNumber,
      isValid,
      isDuplicate: false,
      errors,
      data: {
        invoice_number: group.doc_no,
        client_name: group.client_name,
        invoice_date: group.doc_date,
        items_count: items.length,
        total_amount: totals.total_amount,
      },
      calculated: { total_amount: totals.total_amount },
    });

    if (isValid) {
      validRows.push(doc);
    } else {
      invalidRows.push({ rowNumber: group.firstRowNumber, data: group.doc_no, errors });
    }
  });

  allRows.sort((a, b) => a.rowNumber - b.rowNumber);

  return {
    totalRows: allRows.length,
    validCount: validRows.length,
    invalidCount: invalidRows.length,
    duplicateCount: 0,
    lineItemCount,
    validRows,
    invalidRows,
    allRows,
  };
}

function parseDocumentExcel(file, docType) {
  const isB2BQuotationType = docType === 'b2b_quotation';
  const isB2BInvoiceType = docType === 'b2b_invoice';
  const isQuotationType = docType === 'quotation' || isB2BQuotationType;
  const headerMapForType = isB2BQuotationType
    ? B2B_QUOTATION_HEADER_MAP
    : (isB2BInvoiceType ? B2B_INVOICE_HEADER_MAP : (isQuotationType ? QUOTATION_HEADER_MAP : INVOICE_HEADER_MAP));
  const requiredLabel = isQuotationType ? 'Quotation No' : 'Invoice No';

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames.find((s) => s.toLowerCase().includes('data')) || workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        if (!worksheet) throw new Error('No valid sheet found in uploaded Excel file');

        const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
        if (!rawRows || rawRows.length < 2) throw new Error('Uploaded Excel file contains no data rows');

        // Identify the header row (first row with at least 3 populated cells)
        let headerRowIndex = 0;
        for (let i = 0; i < Math.min(rawRows.length, 5); i++) {
          const nonEmptyCells = (rawRows[i] || []).filter((c) => String(c).trim() !== '').length;
          if (nonEmptyCells >= 3) {
            headerRowIndex = i;
            break;
          }
        }

        const headerMap = {};
        (rawRows[headerRowIndex] || []).forEach((header, colIdx) => {
          const field = headerMapForType[normalizeHeader(header)];
          if (field) headerMap[colIdx] = field;
        });

        if (!Object.values(headerMap).includes('doc_no')) {
          throw new Error(`Missing essential column: ${requiredLabel}. Please use the downloadable template.`);
        }
        if (!Object.values(headerMap).includes('client_name')) {
          throw new Error('Missing essential column: Client Name. Please use the downloadable template.');
        }
        if (!Object.values(headerMap).includes('particulars')) {
          throw new Error('Missing essential column: Particulars. Please use the downloadable template.');
        }

        const rawData = [];
        for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
          const rowData = rawRows[r] || [];
          if (!rowData.some((c) => String(c).trim() !== '')) continue;
          rawData.push(buildRowObject(rowData, headerMap, r + 1));
        }

        if (rawData.length === 0) throw new Error('Uploaded Excel file contains no data rows');

        resolve(buildDocuments(rawData, docType));
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => reject(new Error('Failed to read the Excel file'));
    reader.readAsArrayBuffer(file);
  });
}

export function parseAndValidateQuotationExcel(file) {
  return parseDocumentExcel(file, 'quotation');
}

export function parseAndValidateB2BQuotationExcel(file) {
  return parseDocumentExcel(file, 'b2b_quotation');
}

export function parseAndValidateInvoiceExcel(file) {
  return parseDocumentExcel(file, 'invoice');
}

export function parseAndValidateB2BInvoiceExcel(file) {
  return parseDocumentExcel(file, 'b2b_invoice');
}

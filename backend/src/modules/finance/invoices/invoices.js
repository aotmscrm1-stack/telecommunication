const express = require('express');
const router = express.Router();
const Invoice = require('../../../database/models/Invoice');
const { protect } = require('../../../core/middleware/auth');
const { numberToWords } = require('../../../core/utils/numberToWords');

function amountInWords(total) {
  const rounded = Math.round(Number(total) || 0);
  if (rounded <= 0) return 'INR Zero Only';
  const words = numberToWords(rounded).replace(/^Rupees\s+/i, '').replace(/\s+Only$/i, '').trim();
  return `INR ${words} Only`;
}

/**
 * Recomputes line-item totals and GST breakdown for a document payload.
 */
function computeDocumentTotals(docType, items, cgstRate, sgstRate) {
  const safeItems = (Array.isArray(items) ? items : []).filter((it) => it && String(it.particulars || '').trim());
  const subtotal = safeItems.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);

  if (docType === 'quotation' || docType === 'b2b_quotation') {
    return { items: safeItems, subtotal, total_amount: subtotal };
  }

  const cRate = cgstRate === '' || cgstRate === undefined || cgstRate === null ? 9 : Number(cgstRate) || 0;
  const sRate = sgstRate === '' || sgstRate === undefined || sgstRate === null ? 9 : Number(sgstRate) || 0;
  const cgstAmount = Math.round(subtotal * (cRate / 100));
  const sgstAmount = Math.round(subtotal * (sRate / 100));
  const totalAmount = subtotal + cgstAmount + sgstAmount;

  return {
    items: safeItems,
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

// ── GET /api/invoices (List all saved invoices) ─────────────────────────────
router.get('/', protect, async (req, res) => {
  try {
    const { search, page = 1, limit = 100, doc_type } = req.query;
    const query = {};

    if (doc_type) {
      query.doc_type = doc_type;
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { client_name: regex },
        { student_name: regex },
        { invoice_number: regex },
        { receipt_number: regex },
        { designation: regex },
        { email: regex },
        { phone: regex },
        { mobile_number: regex },
        { course_name: regex },
        { place: regex },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Invoice.countDocuments(query);
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    res.json({
      ok: true,
      invoices,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)) || 1,
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// ── POST /api/invoices (Create new invoice) ──────────────────────────────────
router.post('/', protect, async (req, res) => {
  try {
    const body = req.body || {};
    
    // Auto-generate invoice/receipt number if missing
    if (!body.invoice_number && !body.receipt_number) {
      const count = await Invoice.countDocuments();
      if (body.doc_type === 'fee_receipt') {
        body.invoice_number = `AOTMSINV${String(count + 1).padStart(3, '0')}`;
      } else if (body.doc_type === 'b2b_quotation' || body.doc_type === 'b2b_invoice') {
        body.invoice_number = `AOTMS-B2B-${String(count + 1).padStart(3, '0')}`;
      } else {
        body.invoice_number = `AOTMS-INV-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;
      }
    }

    // Number to words calculation
    if (body.net_earnings_annual && !body.net_earnings_in_words) {
      body.net_earnings_in_words = numberToWords(body.net_earnings_annual);
    }

    const invoice = new Invoice({
      ...body,
      createdBy: req.user?._id,
    });

    await invoice.save();
    res.status(201).json({ ok: true, invoice, message: 'Saved successfully' });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// ── POST /api/invoices/bulk (Bulk create quotations / invoices from Excel) ────
router.post('/bulk', protect, async (req, res) => {
  try {
    const { invoices = [], doc_type: defaultDocType = 'invoice' } = req.body || {};
    if (!Array.isArray(invoices) || invoices.length === 0) {
      return res.status(400).json({ ok: false, message: 'No records provided in payload' });
    }

    const createdRecords = [];
    const errors = [];

    for (let i = 0; i < invoices.length; i++) {
      const item = invoices[i] || {};
      const rowNum = i + 1;

      try {
        const docType = item.doc_type || defaultDocType;
        const docNumber = String(item.invoice_number || item.receipt_number || '').trim();
        const clientName = String(item.client_name || '').trim();
        const items = (Array.isArray(item.items) ? item.items : []).filter((it) => it && String(it.particulars || '').trim());

        if (!docNumber) throw new Error(`Row ${rowNum}: Document number is required`);
        if (!clientName) throw new Error(`Row ${rowNum}: Client name is required`);
        if (items.length === 0) throw new Error(`Row ${rowNum}: At least one line item is required`);

        const duplicate = await Invoice.findOne({ invoice_number: docNumber }).select('_id').lean();
        if (duplicate) throw new Error(`Row ${rowNum}: Document number "${docNumber}" already exists`);

        const totals = computeDocumentTotals(docType, items, item.cgst_rate, item.sgst_rate);

        const doc = await Invoice.create({
          ...item,
          ...totals,
          doc_type: docType,
          invoice_number: docNumber,
          client_name: clientName,
          createdBy: req.user?._id,
        });

        createdRecords.push(doc);
      } catch (rowErr) {
        errors.push({ index: i, error: rowErr.message });
      }
    }

    if (createdRecords.length === 0 && errors.length > 0) {
      return res.status(400).json({
        ok: false,
        message: 'Failed to create any records due to validation errors',
        errors,
      });
    }

    res.status(201).json({
      ok: true,
      message: `Successfully generated and saved ${createdRecords.length} document(s)${errors.length > 0 ? ` (${errors.length} skipped)` : ''}`,
      invoices: createdRecords,
      savedCount: createdRecords.length,
      errorsCount: errors.length,
      errors,
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// ── PUT /api/invoices/:id (Update a saved document) ──────────────────────────
router.put('/:id', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ ok: false, message: 'Invoice not found' });

    const body = { ...(req.body || {}) };
    delete body._id;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.createdBy;
    delete body.__v;

    const docType = body.doc_type || invoice.doc_type;
    const items = body.items !== undefined ? body.items : invoice.items;
    const totals = computeDocumentTotals(docType, items, body.cgst_rate ?? invoice.cgst_rate, body.sgst_rate ?? invoice.sgst_rate);

    Object.assign(invoice, body, totals, { doc_type: docType });
    await invoice.save();

    res.json({ ok: true, invoice, message: 'Updated successfully' });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// ── GET /api/invoices/:id (Fetch single invoice) ─────────────────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ ok: false, message: 'Invoice not found' });
    res.json({ ok: true, invoice });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// ── DELETE /api/invoices/:id (Delete invoice) ────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) return res.status(404).json({ ok: false, message: 'Invoice not found' });
    res.json({ ok: true, message: 'Invoice deleted successfully' });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;

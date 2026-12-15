'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var reports = require('../lib/reports');

function billedOrder(items, coupon, id) {
  var totals = pricing.computeTotals(items, coupon || '');
  return {
    id: id || 1,
    date: '01/02/2022',
    customer: 'In-memory customer',
    status: 'completed',
    coupon: coupon || '',
    items: items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total
  };
}

test('Invoice GST and total match billing when stored lines contain HSN but no gstRate', function () {
  var order = billedOrder([
    { id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 640, qty: 1 }
  ]);
  var billed = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { gstPercent: figures.rows[0].gstPercent, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
    { gstPercent: billed.lines[0].gstPercent, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total }
  );
  assert.equal(figures.total, 672);
});

test('Invoice uses the same capped SAVE10 discount and HSN GST as billing', function () {
  var order = billedOrder([
    { id: 2, name: 'Rice', sku: 'RICE-2', hsn: '1006', price: 2000, qty: 1 }
  ], 'SAVE10');
  var billed = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { discount: figures.discount, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
    { discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total }
  );
  assert.deepEqual(
    { discount: figures.discount, tax: figures.tax, total: figures.total },
    { discount: 150, tax: 92.5, total: 1942.5 }
  );
});

test('Invoice HTML shows separate billed CGST and SGST and no false mismatch notice', function () {
  var order = billedOrder([
    { id: 3, name: 'Rice', sku: 'RICE-3', hsn: '1006', price: 640, qty: 1 }
  ]);
  var html = invoice.render(order);

  assert.match(html, /<td>CGST<\/td><td class="r">₹16\.00<\/td>/);
  assert.match(html, /<td>SGST<\/td><td class="r">₹16\.00<\/td>/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹672\.00/);
  assert.doesNotMatch(html, /differs from Order Ledger recorded total/);
});

test('GST reconciliation matches billed invoice figures and still skips cancelled orders', function () {
  var activeOrder = billedOrder([
    { id: 4, name: 'Rice', sku: 'RICE-4', hsn: '1006', price: 640, qty: 1 }
  ], '', 4);
  var cancelledOrder = billedOrder([
    { id: 5, name: 'Rice', sku: 'RICE-5', hsn: '1006', price: 640, qty: 1 }
  ], '', 5);
  cancelledOrder.status = 'cancelled';

  var result = reports.getGstReconciliation({ orders: [activeOrder, cancelledOrder] });

  assert.equal(result.totalChecked, 1);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
  assert.equal(result.rows[0].orderId, 4);
  assert.equal(result.rows[0].ledgerTotal, 672);
  assert.equal(result.rows[0].invoiceTotal, 672);
  assert.equal(result.rows[0].matched, true);
});
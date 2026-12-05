'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

// These are in-memory order lines. Do not load or write data/db.json here.

test('invoice uses the checkout HSN GST slab and totals', function () {
  const items = [
    { id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 640, qty: 1 }
  ];
  const billed = pricing.computeTotals(items, '');
  const printed = invoice.computeInvoiceFigures({ items: items, coupon: '' });

  assert.deepEqual(
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total },
    { subtotal: 640, discount: 0, tax: 32, cgst: 16, sgst: 16, total: 672 }
  );
  assert.deepEqual(
    { subtotal: printed.subtotal, discount: printed.discount, tax: printed.tax, cgst: printed.cgst, sgst: printed.sgst, total: printed.total },
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total }
  );
  assert.equal(printed.rows[0].gstPercent, 5);
  assert.equal(printed.rows[0].taxable, 640);
  assert.equal(printed.rows[0].lineTax, 32);
});

test('invoice uses the checkout coupon cap and discounted taxable value', function () {
  const items = [
    { id: 5, sku: 'OIL-2', name: 'Groundnut Oil', hsn: '1508', price: 1120, qty: 2 }
  ];
  const billed = pricing.computeTotals(items, 'SAVE10');
  const printed = invoice.computeInvoiceFigures({ items: items, coupon: 'SAVE10' });

  assert.deepEqual(
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total },
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  );
  assert.deepEqual(
    { subtotal: printed.subtotal, discount: printed.discount, tax: printed.tax, cgst: printed.cgst, sgst: printed.sgst, total: printed.total },
    { subtotal: billed.subtotal, discount: billed.discount, tax: billed.tax, cgst: billed.cgst, sgst: billed.sgst, total: billed.total }
  );
  assert.equal(printed.rows[0].gstPercent, 5);
  assert.equal(printed.rows[0].taxable, 2090);
  assert.equal(printed.rows[0].lineTax, 104.5);
});

test('invoice presents CGST and SGST separately with checkout amounts', function () {
  const order = {
    id: 7,
    date: '01/01/2022',
    items: [{ id: 1, name: 'Rice', sku: 'RICE-1', hsn: '1006', price: 640, qty: 1 }],
    coupon: '',
    total: 672
  };

  const html = invoice.render(order);

  assert.match(html, /<td>CGST<\/td><td class="r">₹16\.00<\/td>/);
  assert.match(html, /<td>SGST<\/td><td class="r">₹16\.00<\/td>/);
  assert.match(html, /<th class="r">Taxable Value<\/th>/);
  assert.doesNotMatch(html, /CGST \+ SGST \(Total GST\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEnquiry,
  formatEnquiryReference,
  getNextSlideIndex,
  getSlideTrackTransform,
  type EnquiryPayload,
} from './concierge';

const validPayload: EnquiryPayload = {
  fullName: 'Tariq Mahmood',
  email: 'tariq@example.com',
  phone: '+92 300 5550199',
  district: 'Clifton Block 5',
  preferredDate: '2026-12-22',
  serviceType: 'Private Dining & Hospitality',
  notes: 'Evening business dinner reservation for four guests around 8:00 PM.',
};

test('validateEnquiry accepts complete, properly formatted enquiry', () => {
  const result = validateEnquiry(validPayload);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('validateEnquiry flags empty fields and malformed email/phone', () => {
  const result = validateEnquiry({
    fullName: 'A',
    email: 'not-an-email',
    phone: '123',
    district: '',
    preferredDate: '',
    serviceType: '',
    notes: 'Short',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.fullName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.district);
  assert.ok(result.errors.preferredDate);
  assert.ok(result.errors.serviceType);
  assert.ok(result.errors.notes);
});

test('formatEnquiryReference produces deterministic code and summary', () => {
  const formatted = formatEnquiryReference(validPayload, 1797453699999);
  assert.equal(formatted.referenceCode, 'KLC-99999');
  assert.equal(
    formatted.summaryLine,
    'Private Dining & Hospitality in Clifton Block 5 on 2026-12-22'
  );
});

test('getNextSlideIndex wraps cleanly forward, backward, and handles zero total', () => {
  assert.equal(getNextSlideIndex(0, 1, 4), 1);
  assert.equal(getNextSlideIndex(3, 1, 4), 0);
  assert.equal(getNextSlideIndex(0, -1, 4), 3);
  assert.equal(getNextSlideIndex(2, -1, 4), 1);
  assert.equal(getNextSlideIndex(0, 1, 0), 0);
});

test('getSlideTrackTransform computes normalized percentage offset', () => {
  assert.equal(getSlideTrackTransform(0, 4), 'translate3d(-0%, 0, 0)');
  assert.equal(getSlideTrackTransform(2, 4), 'translate3d(-200%, 0, 0)');
  assert.equal(getSlideTrackTransform(4, 4), 'translate3d(-0%, 0, 0)');
  assert.equal(getSlideTrackTransform(1, 0), 'translate3d(-0%, 0, 0)');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRole, isPlacementRole } from './api.js';

test('normalizeRole maps student to student', () => {
  assert.equal(normalizeRole('student'), 'student');
  assert.equal(normalizeRole('STUDENT'), 'student');
  assert.equal(normalizeRole(' student '), 'student');
});

test('normalizeRole maps placement and aliases to placement_officer', () => {
  assert.equal(normalizeRole('placement'), 'placement_officer');
  assert.equal(normalizeRole('placement_officer'), 'placement_officer');
  assert.equal(normalizeRole('PLACEMENT'), 'placement_officer');
  assert.equal(normalizeRole('PLACEMENT_OFFICER'), 'placement_officer');
  assert.equal(normalizeRole('officer'), 'placement_officer');
});

test('normalizeRole defaults null or undefined to student', () => {
  assert.equal(normalizeRole(null), 'student');
  assert.equal(normalizeRole(undefined), 'student');
  assert.equal(normalizeRole(''), 'student');
  assert.equal(normalizeRole('unknown_role'), 'student');
});

test('isPlacementRole accurately distinguishes roles', () => {
  assert.equal(isPlacementRole('placement'), true);
  assert.equal(isPlacementRole('placement_officer'), true);
  assert.equal(isPlacementRole('student'), false);
  assert.equal(isPlacementRole(null), false);
});

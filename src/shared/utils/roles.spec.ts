import { describe, expect, it } from 'vitest';

import { accountRoles, hasLegacyRole, isAdminRoles, marketplaceRole, withMarketplaceRole } from './roles';

describe('accountRoles', () => {
  it('reads the roles list', () => {
    expect(accountRoles({ roles: ['teacher', 'admin'] })).toEqual(['teacher', 'admin']);
  });

  it('folds the old single role into the list', () => {
    expect(accountRoles({ role: 'teacher', roles: [] })).toEqual(['teacher']);
    expect(accountRoles({ role: 'admin', roles: [] })).toEqual(['student', 'admin']);
    expect(accountRoles({ role: 'student', roles: ['admin'] })).toEqual(['student', 'admin']);
  });

  it('prefers the roles list over the old role field', () => {
    expect(accountRoles({ role: 'teacher', roles: ['student'] })).toEqual(['student']);
  });

  it('always has exactly one marketplace role', () => {
    expect(accountRoles({})).toEqual(['student']);
    expect(accountRoles(null)).toEqual(['student']);
    expect(accountRoles({ roles: ['admin'] })).toEqual(['student', 'admin']);
    expect(accountRoles({ roles: ['student', 'teacher'] })).toEqual(['teacher']);
  });

  it('drops unknown values', () => {
    expect(accountRoles({ roles: ['owner', 'teacher'] })).toEqual(['teacher']);
  });
});

describe('role helpers', () => {
  it('finds the marketplace side', () => {
    expect(marketplaceRole(['teacher', 'admin'])).toBe('teacher');
    expect(marketplaceRole(['student'])).toBe('student');
  });

  it('switches side and keeps admin', () => {
    expect(withMarketplaceRole(['student', 'admin'], 'teacher')).toEqual(['teacher', 'admin']);
    expect(withMarketplaceRole(['teacher'], 'student')).toEqual(['student']);
  });

  it('detects admins and old documents', () => {
    expect(isAdminRoles(['teacher', 'admin'])).toBe(true);
    expect(isAdminRoles(['student'])).toBe(false);
    expect(hasLegacyRole({ role: 'teacher' })).toBe(true);
    expect(hasLegacyRole({ roles: ['teacher'] })).toBe(false);
  });
});

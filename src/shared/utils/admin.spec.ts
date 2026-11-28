import { describe, expect, it } from 'vitest';

import { isAdminSession } from './admin';

describe('isAdminSession', () => {
  it('only treats an explicit admin flag on the session as admin', () => {
    expect(isAdminSession({ isAdmin: true })).toBe(true);
    expect(isAdminSession({ isAdmin: false })).toBe(false);
    expect(isAdminSession({})).toBe(false);
    expect(isAdminSession(null)).toBe(false);
  });
});

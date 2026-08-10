import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
describe('authentication token contract', () => {
  it('creates a verifiable token with role data', () => {
    const t = jwt.sign({ id: 'user_123', email: 'admin@erp.com', role: 'ADMIN' }, 'test-secret', {
      expiresIn: '1h',
    });
    expect(jwt.verify(t, 'test-secret')).toMatchObject({ id: 'user_123', role: 'ADMIN' });
  });
  it('rejects an invalid token', () =>
    expect(() => jwt.verify('not-a-token', 'test-secret')).toThrow());
});

import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema } from '@validators/auth.dto';

describe('registerSchema', () => {
  const valid = {
    name: 'Ada Lovelace',
    username: 'ada_lovelace',
    email: 'ada@example.com',
    password: 'Password123',
    role: 'designer',
  };

  it('accepts a valid registration payload', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a password without an uppercase letter', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'password123' }).success).toBe(false);
  });

  it('rejects a password without a number', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'PasswordOnly' }).success).toBe(false);
  });

  it('rejects a password shorter than 8 characters', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'Pw1' }).success).toBe(false);
  });

  it('rejects an invalid email', () => {
    expect(registerSchema.safeParse({ ...valid, email: 'not-an-email' }).success).toBe(false);
  });

  it('rejects an invalid username (uppercase/special characters)', () => {
    expect(registerSchema.safeParse({ ...valid, username: 'Ada-Lovelace!' }).success).toBe(false);
  });

  it('rejects role "admin" — public registration cannot create admin accounts', () => {
    expect(registerSchema.safeParse({ ...valid, role: 'admin' }).success).toBe(false);
  });

  it('lowercases the email and username', () => {
    const result = registerSchema.safeParse({
      ...valid,
      email: 'ADA@EXAMPLE.COM',
      username: 'ADA_LOVELACE',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('ada@example.com');
      expect(result.data.username).toBe('ada_lovelace');
    }
  });
});

describe('loginSchema', () => {
  it('accepts valid credentials', () => {
    const result = loginSchema.safeParse({ email: 'ada@example.com', password: 'anything' });
    expect(result.success).toBe(true);
  });

  it('rejects an empty password', () => {
    const result = loginSchema.safeParse({ email: 'ada@example.com', password: '' });
    expect(result.success).toBe(false);
  });

  it('rejects a missing email', () => {
    const result = loginSchema.safeParse({ password: 'anything' });
    expect(result.success).toBe(false);
  });
});

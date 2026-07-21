import { describe, it, expect, vi } from 'vitest';
import { requireActiveMembership, assertGroupManager, assertGroupOwner } from '@services/messaging/permissions';
import { ApiError } from '@utils/ApiError';
import { createMockMemberRepo, makeMember } from '@services/messaging/test-mocks';

describe('messaging permissions', () => {
  it('returns the membership row when the user is an active member', async () => {
    const member = makeMember({ role: 'owner' });
    const repo = createMockMemberRepo({
      findByConversationAndUser: vi.fn().mockResolvedValue(member),
    });
    await expect(requireActiveMembership(repo, 'conv', 'user')).resolves.toBe(member);
  });

  it('404s (not 403) when the user is not a member — no membership probing', async () => {
    const repo = createMockMemberRepo();
    await expect(requireActiveMembership(repo, 'conv', 'user')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('404s when the member has left the conversation', async () => {
    const repo = createMockMemberRepo({
      findByConversationAndUser: vi.fn().mockResolvedValue(makeMember({ leftAt: new Date() })),
    });
    await expect(requireActiveMembership(repo, 'conv', 'user')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('assertGroupManager allows owner/admin and blocks a plain member', () => {
    expect(() => assertGroupManager(makeMember({ role: 'owner' }))).not.toThrow();
    expect(() => assertGroupManager(makeMember({ role: 'admin' }))).not.toThrow();
    expect(() => assertGroupManager(makeMember({ role: 'member' }))).toThrow(ApiError);
  });

  it('assertGroupOwner allows only the owner', () => {
    expect(() => assertGroupOwner(makeMember({ role: 'owner' }))).not.toThrow();
    expect(() => assertGroupOwner(makeMember({ role: 'admin' }))).toThrow(ApiError);
  });
});

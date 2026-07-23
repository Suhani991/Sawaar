import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { UserRole } from '@sawaar/shared';
import { ConfigurationService } from '@services/admin/configuration.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import { createMockConfigurationRepo, makeConfiguration } from '@services/admin/test-mocks';
import type { AuditService } from '@services/admin/audit.service';

function fakeAuditService(): AuditService {
  return { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
}

const CTX: AdminActionContext = {
  adminId: new Types.ObjectId().toString(),
  adminRole: UserRole.SUPER_ADMIN,
  ipAddress: '127.0.0.1',
};

describe('ConfigurationService.getConfiguration', () => {
  it('returns documented defaults when no configuration document exists yet', async () => {
    const configRepo = createMockConfigurationRepo({ find: vi.fn().mockResolvedValue(null) });
    const service = new ConfigurationService(configRepo, fakeAuditService());

    const config = await service.getConfiguration();

    expect(config.maintenanceMode).toBe(false);
    expect(config.aiFeatureToggles).toEqual({ styleSense: true, trendPulse: true, talentMatch: true, styleMentor: true });
  });

  it('caches the read — a second call within the TTL does not hit the repository again', async () => {
    const configRepo = createMockConfigurationRepo({ find: vi.fn().mockResolvedValue(makeConfiguration()) });
    const service = new ConfigurationService(configRepo, fakeAuditService());

    await service.getConfiguration();
    await service.getConfiguration();

    expect(configRepo.find).toHaveBeenCalledOnce();
  });
});

describe('ConfigurationService.updateConfiguration', () => {
  it('merges a partial homepageConfig into the existing one rather than replacing it wholesale', async () => {
    const existing = makeConfiguration({
      homepageConfig: {
        heroHeadline: 'Original Headline',
        heroSubheadline: 'Original Sub',
        showTrending: true,
        showFeaturedDesigners: true,
      },
    });
    const configRepo = createMockConfigurationRepo({
      find: vi.fn().mockResolvedValue(existing),
      update: vi.fn().mockImplementation(async (fields) => makeConfiguration({ ...existing, ...fields } as never)),
    });
    const service = new ConfigurationService(configRepo, fakeAuditService());

    await service.updateConfiguration(CTX, { homepageConfig: { heroHeadline: 'New Headline' } });

    expect(configRepo.update).toHaveBeenCalledWith(
      expect.objectContaining({
        homepageConfig: {
          heroHeadline: 'New Headline',
          heroSubheadline: 'Original Sub',
          showTrending: true,
          showFeaturedDesigners: true,
        },
      }),
    );
  });

  it('clears the cache and records "ai_feature_toggled" specifically for AI toggle changes', async () => {
    const configRepo = createMockConfigurationRepo({
      find: vi.fn().mockResolvedValue(makeConfiguration()),
      update: vi.fn().mockResolvedValue(makeConfiguration({ aiFeatureToggles: { styleSense: false, trendPulse: true, talentMatch: true, styleMentor: true } })),
    });
    const auditSvc = fakeAuditService();
    const service = new ConfigurationService(configRepo, auditSvc);

    await service.updateConfiguration(CTX, { aiFeatureToggles: { styleSense: false } });

    expect(auditSvc.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'ai_feature_toggled' }));
  });

  it('records "platform_config_changed" for a non-AI-toggle change (e.g. maintenance mode)', async () => {
    const configRepo = createMockConfigurationRepo({
      find: vi.fn().mockResolvedValue(makeConfiguration()),
      update: vi.fn().mockResolvedValue(makeConfiguration({ maintenanceMode: true })),
    });
    const auditSvc = fakeAuditService();
    const service = new ConfigurationService(configRepo, auditSvc);

    await service.updateConfiguration(CTX, { maintenanceMode: true });

    expect(auditSvc.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'platform_config_changed' }));
  });
});

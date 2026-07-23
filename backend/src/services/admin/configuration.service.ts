import { Types } from 'mongoose';
import type {
  IAiFeatureToggles,
  IHomepageConfig,
  PlatformConfigurationDocument,
} from '@models/platform-configuration.model';
import type {
  IPlatformConfigurationRepository,
  PlatformConfigurationFields,
} from '@interfaces/platform-configuration-repository.interface';
import { platformConfigurationRepository } from '@repositories/platform-configuration.repository';
import { auditService, type AuditService } from '@services/admin/audit.service';
import type { AdminActionContext } from '@services/admin/admin-user.service';
import { TtlCache } from '@utils/ttl-cache';

const CACHE_KEY = 'platform-configuration';
const CACHE_TTL_MS = 60 * 1000;

export interface PlatformConfigurationDto {
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  featuredDesignerIds: string[];
  featuredPortfolioProjectIds: string[];
  trendingCategoryOverrides: string[];
  homepageConfig: IHomepageConfig;
  aiFeatureToggles: IAiFeatureToggles;
  updatedAt: Date;
}

function toDto(doc: PlatformConfigurationDocument): PlatformConfigurationDto {
  return {
    maintenanceMode: doc.maintenanceMode,
    maintenanceMessage: doc.maintenanceMessage,
    featuredDesignerIds: doc.featuredDesignerIds.map((id) => id.toString()),
    featuredPortfolioProjectIds: doc.featuredPortfolioProjectIds.map((id) => id.toString()),
    trendingCategoryOverrides: doc.trendingCategoryOverrides,
    homepageConfig: doc.homepageConfig,
    aiFeatureToggles: doc.aiFeatureToggles,
    updatedAt: doc.updatedAt,
  };
}

const DEFAULTS: PlatformConfigurationDto = {
  maintenanceMode: false,
  maintenanceMessage: null,
  featuredDesignerIds: [],
  featuredPortfolioProjectIds: [],
  trendingCategoryOverrides: [],
  homepageConfig: {
    heroHeadline: 'Where Fashion Talent Meets Opportunity',
    heroSubheadline: 'Discover designers, portfolios, and jobs shaping the industry.',
    showTrending: true,
    showFeaturedDesigners: true,
  },
  aiFeatureToggles: { styleSense: true, trendPulse: true, talentMatch: true, styleMentor: true },
  updatedAt: new Date(0),
};

export interface UpdatePlatformConfigurationInput {
  maintenanceMode?: boolean;
  maintenanceMessage?: string | null;
  featuredDesignerIds?: string[];
  featuredPortfolioProjectIds?: string[];
  trendingCategoryOverrides?: string[];
  homepageConfig?: Partial<IHomepageConfig>;
  aiFeatureToggles?: Partial<IAiFeatureToggles>;
}

/**
 * The one "System Settings" singleton — see `platform-configuration.model.ts`'s
 * module doc for why this replaces the spec's separate `AdminSettings`
 * collection. Fronted with `TtlCache` because, unlike every other admin
 * screen, this document is read on ~every request (maintenance-mode /
 * feature-toggle checks), not just admin traffic.
 */
export class ConfigurationService {
  private readonly cache = new TtlCache<PlatformConfigurationDto>(CACHE_TTL_MS);

  constructor(
    private readonly configRepo: IPlatformConfigurationRepository = platformConfigurationRepository,
    private readonly auditSvc: AuditService = auditService,
  ) {}

  async getConfiguration(): Promise<PlatformConfigurationDto> {
    return this.cache.getOrCompute(CACHE_KEY, async () => {
      const doc = await this.configRepo.find();
      return doc ? toDto(doc) : DEFAULTS;
    });
  }

  async updateConfiguration(
    ctx: AdminActionContext,
    input: UpdatePlatformConfigurationInput,
  ): Promise<PlatformConfigurationDto> {
    const previous = await this.getConfiguration();

    const fields: PlatformConfigurationFields = {
      ...(input.maintenanceMode !== undefined ? { maintenanceMode: input.maintenanceMode } : {}),
      ...(input.maintenanceMessage !== undefined ? { maintenanceMessage: input.maintenanceMessage } : {}),
      ...(input.featuredDesignerIds
        ? { featuredDesignerIds: input.featuredDesignerIds.map((id) => new Types.ObjectId(id)) }
        : {}),
      ...(input.featuredPortfolioProjectIds
        ? { featuredPortfolioProjectIds: input.featuredPortfolioProjectIds.map((id) => new Types.ObjectId(id)) }
        : {}),
      ...(input.trendingCategoryOverrides ? { trendingCategoryOverrides: input.trendingCategoryOverrides } : {}),
      ...(input.homepageConfig ? { homepageConfig: { ...previous.homepageConfig, ...input.homepageConfig } } : {}),
      ...(input.aiFeatureToggles
        ? { aiFeatureToggles: { ...previous.aiFeatureToggles, ...input.aiFeatureToggles } }
        : {}),
      updatedBy: new Types.ObjectId(ctx.adminId),
    };

    const updated = await this.configRepo.update(fields);
    this.cache.clear();

    const isAiToggleChange = Boolean(input.aiFeatureToggles);
    await this.auditSvc.record({
      adminId: new Types.ObjectId(ctx.adminId),
      action: isAiToggleChange ? 'ai_feature_toggled' : 'platform_config_changed',
      entityType: 'platformConfiguration',
      entityId: updated._id,
      previousValue: previous,
      newValue: toDto(updated),
      ipAddress: ctx.ipAddress,
    });

    return toDto(updated);
  }
}

export const configurationService = new ConfigurationService();

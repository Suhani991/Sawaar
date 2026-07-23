import type { IPlatformConfiguration, PlatformConfigurationDocument } from '@models/platform-configuration.model';

export type PlatformConfigurationFields = Partial<Omit<IPlatformConfiguration, 'scope' | 'createdAt' | 'updatedAt'>>;

export interface IPlatformConfigurationRepository {
  find(): Promise<PlatformConfigurationDocument | null>;
  /** Upserts the single platform-wide document — creates it with schema defaults on first write. */
  update(fields: PlatformConfigurationFields): Promise<PlatformConfigurationDocument>;
}

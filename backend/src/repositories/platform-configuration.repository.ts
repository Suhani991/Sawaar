import {
  PlatformConfigurationModel,
  type PlatformConfigurationDocument,
} from '@models/platform-configuration.model';
import type {
  IPlatformConfigurationRepository,
  PlatformConfigurationFields,
} from '@interfaces/platform-configuration-repository.interface';

export class PlatformConfigurationRepository implements IPlatformConfigurationRepository {
  async find(): Promise<PlatformConfigurationDocument | null> {
    return PlatformConfigurationModel.findOne({ scope: 'platform' });
  }

  async update(fields: PlatformConfigurationFields): Promise<PlatformConfigurationDocument> {
    const updated = await PlatformConfigurationModel.findOneAndUpdate(
      { scope: 'platform' },
      { $set: fields },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!updated) {
      throw new Error('Upsert unexpectedly returned no document');
    }
    return updated;
  }
}

export const platformConfigurationRepository = new PlatformConfigurationRepository();

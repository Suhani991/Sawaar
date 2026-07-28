import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Input } from '@components/ui/Input';
import { Skeleton, Toggle } from '@design-system/components';
import { adminApi } from '@/api/admin.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AiFeatureToggles, PlatformConfiguration } from '@/types/admin.types';

const AI_TOGGLE_LABELS: Record<keyof AiFeatureToggles, string> = {
  styleSense: 'StyleSense',
  trendPulse: 'TrendPulse',
  talentMatch: 'TalentMatch',
  styleMentor: 'Style Mentor',
};

export function AdminSettingsPage() {
  const [config, setConfig] = useState<PlatformConfiguration | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getConfiguration()
      .then(setConfig)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load platform settings.')))
      .finally(() => setIsLoading(false));
  }, []);

  async function save(partial: Parameters<typeof adminApi.updateConfiguration>[0]): Promise<void> {
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await adminApi.updateConfiguration(partial);
      setConfig(updated);
      setMessage('Settings saved.');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not save settings.'));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (!config) {
    return <p className="text-sm text-terracotta">{error ?? 'Could not load platform settings.'}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">Platform Settings</h1>
      </div>
      {message && <p className="text-sm text-sage">{message}</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}

      <Card>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg text-charcoal">Maintenance Mode</h2>
            <p className="mt-1 text-xs text-stone">
              When enabled, non-admin traffic should be shown the maintenance message below (enforcement is a
              frontend/infra concern outside this panel).
            </p>
          </div>
          <Toggle
            checked={config.maintenanceMode}
            onChange={(checked) => save({ maintenanceMode: checked })}
            disabled={isSaving}
          />
        </div>
        <div className="mt-4">
          <Input
            name="maintenanceMessage"
            label="Maintenance Message"
            value={config.maintenanceMessage ?? ''}
            onChange={(e) => setConfig({ ...config, maintenanceMessage: e.target.value })}
            onBlur={() => save({ maintenanceMessage: config.maintenanceMessage })}
          />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg text-charcoal">AI Feature Toggles</h2>
        <div className="mt-4 flex flex-col divide-y divide-beige">
          {(Object.keys(AI_TOGGLE_LABELS) as Array<keyof AiFeatureToggles>).map((key) => (
            <div key={key} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
              <span className="text-sm text-charcoal">{AI_TOGGLE_LABELS[key]}</span>
              <Toggle
                checked={config.aiFeatureToggles[key]}
                onChange={(checked) => save({ aiFeatureToggles: { [key]: checked } })}
                disabled={isSaving}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg text-charcoal">Homepage Configuration</h2>
        <div className="mt-4 flex flex-col gap-3">
          <Input
            name="heroHeadline"
            label="Hero Headline"
            value={config.homepageConfig.heroHeadline}
            onChange={(e) => setConfig({ ...config, homepageConfig: { ...config.homepageConfig, heroHeadline: e.target.value } })}
            onBlur={() => save({ homepageConfig: { heroHeadline: config.homepageConfig.heroHeadline } })}
          />
          <Input
            name="heroSubheadline"
            label="Hero Subheadline"
            value={config.homepageConfig.heroSubheadline}
            onChange={(e) =>
              setConfig({ ...config, homepageConfig: { ...config.homepageConfig, heroSubheadline: e.target.value } })
            }
            onBlur={() => save({ homepageConfig: { heroSubheadline: config.homepageConfig.heroSubheadline } })}
          />
        </div>
      </Card>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Spinner } from '@components/ui/Spinner';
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
    return <Spinner label="Loading platform settings…" />;
  }

  if (!config) {
    return <p className="text-sm text-red-400">{error ?? 'Could not load platform settings.'}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl text-ivory-50">Platform Settings</h1>
      {message && <p className="text-sm text-emerald-400">{message}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      <Card>
        <h2 className="font-display text-lg text-gold-400">Maintenance Mode</h2>
        <p className="mt-1 text-xs text-ivory-600">
          When enabled, non-admin traffic should be shown the maintenance message below (enforcement is a
          frontend/infra concern outside this panel).
        </p>
        <div className="mt-3 flex items-center gap-3">
          <Button
            variant={config.maintenanceMode ? 'danger' : 'secondary'}
            isLoading={isSaving}
            onClick={() => save({ maintenanceMode: !config.maintenanceMode })}
          >
            {config.maintenanceMode ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}
          </Button>
        </div>
        <div className="mt-3">
          <Input
            label="Maintenance Message"
            value={config.maintenanceMessage ?? ''}
            onChange={(e) => setConfig({ ...config, maintenanceMessage: e.target.value })}
            onBlur={() => save({ maintenanceMessage: config.maintenanceMessage })}
          />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg text-gold-400">AI Feature Toggles</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(AI_TOGGLE_LABELS) as Array<keyof AiFeatureToggles>).map((key) => (
            <Button
              key={key}
              variant={config.aiFeatureToggles[key] ? 'secondary' : 'ghost'}
              isLoading={isSaving}
              onClick={() => save({ aiFeatureToggles: { [key]: !config.aiFeatureToggles[key] } })}
            >
              {AI_TOGGLE_LABELS[key]}: {config.aiFeatureToggles[key] ? 'On' : 'Off'}
            </Button>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg text-gold-400">Homepage Configuration</h2>
        <div className="mt-3 flex flex-col gap-3">
          <Input
            label="Hero Headline"
            value={config.homepageConfig.heroHeadline}
            onChange={(e) => setConfig({ ...config, homepageConfig: { ...config.homepageConfig, heroHeadline: e.target.value } })}
            onBlur={() => save({ homepageConfig: { heroHeadline: config.homepageConfig.heroHeadline } })}
          />
          <Input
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

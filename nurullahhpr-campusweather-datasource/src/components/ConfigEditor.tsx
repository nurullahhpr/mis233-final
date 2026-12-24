import React, { ChangeEvent, useEffect } from 'react';
import { DataSourcePluginOptionsEditorProps } from '@grafana/data';
import { InlineField, Input } from '@grafana/ui';
import { DEFAULT_URL, WeatherOptions } from '../types';

export function ConfigEditor({ options, onOptionsChange }: DataSourcePluginOptionsEditorProps<WeatherOptions>) {
  // Fill in the public API address when a new data source is created.
  useEffect(() => {
    if (!options.url) {
      onOptionsChange({ ...options, url: DEFAULT_URL });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <InlineField label="API address" labelWidth={16} tooltip="No API key is needed for Open-Meteo">
        <Input
          id="config-editor-url"
          value={options.url}
          placeholder={DEFAULT_URL}
          width={50}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            onOptionsChange({ ...options, url: event.target.value.trim() })
          }
        />
      </InlineField>
      <p>Developed by Nurullah Esat Heper, Fall 2026. Weather data by Open-Meteo.com.</p>
    </>
  );
}

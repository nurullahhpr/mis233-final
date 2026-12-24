import React from 'react';
import { QueryEditorProps } from '@grafana/data';
import { Combobox, InlineField, Stack } from '@grafana/ui';
import { DataSource } from '../datasource';
import { LOCATIONS, OPERATIONS, VARIABLES, WeatherOptions, WeatherQuery } from '../types';

type Props = QueryEditorProps<DataSource, WeatherQuery, WeatherOptions>;

function toOptions<Id extends string>(items: Record<Id, { label: string; description?: string }>) {
  return (Object.keys(items) as Id[]).map((id) => ({
    value: id,
    label: items[id].label,
    description: items[id].description,
  }));
}

export function QueryEditor({ query, onChange, onRunQuery }: Props) {
  const update = (change: Partial<WeatherQuery>) => {
    onChange({ ...query, ...change });
    onRunQuery();
  };

  return (
    <Stack gap={1} wrap="wrap">
      <InlineField label="Campus">
        <Combobox
          id="query-editor-location"
          width={24}
          options={toOptions(LOCATIONS)}
          value={query.location}
          onChange={({ value }) => update({ location: value })}
        />
      </InlineField>
      <InlineField label="Measure">
        <Combobox
          id="query-editor-variable"
          width={24}
          options={toOptions(VARIABLES)}
          value={query.variable}
          onChange={({ value }) => update({ variable: value })}
        />
      </InlineField>
      <InlineField label="Operation">
        <Combobox
          id="query-editor-operation"
          width={24}
          options={toOptions(OPERATIONS)}
          value={query.operation}
          onChange={({ value }) => update({ operation: value })}
        />
      </InlineField>
    </Stack>
  );
}

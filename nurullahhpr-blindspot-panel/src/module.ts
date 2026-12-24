import { FieldConfigProperty, PanelPlugin } from '@grafana/data';
import { BlindspotPanel } from './components/BlindspotPanel';
import { BlindspotOptions } from './types';

export const plugin = new PanelPlugin<BlindspotOptions>(BlindspotPanel)
  .useFieldConfig({
    disableStandardOptions: [
      FieldConfigProperty.Color,
      FieldConfigProperty.Mappings,
      FieldConfigProperty.Thresholds,
      FieldConfigProperty.Links,
    ],
  })
  .setPanelOptions((builder) =>
    builder
      .addRadio({
        path: 'strictness',
        name: 'Alarm level',
        description: 'Sensitive finds smaller faults but also raises more false alarms',
        defaultValue: 4,
        settings: {
          options: [
            { value: 3, label: 'Sensitive' },
            { value: 4, label: 'Normal' },
            { value: 6, label: 'Relaxed' },
          ],
        },
      })
      .addSliderInput({
        path: 'historyLength',
        name: 'History length',
        description: 'How many previous points the monitor looks at. 24 is one day for hourly data',
        defaultValue: 24,
        settings: { min: 4, max: 48, step: 2 },
      })
      .addRadio({
        path: 'visiblePart',
        name: 'Visible part',
        defaultValue: 'test',
        settings: {
          options: [
            { value: 'test', label: 'Test zone' },
            { value: 'all', label: 'All data' },
          ],
        },
      })
      .addColorPicker({ path: 'lineColor', name: 'Line color', defaultValue: 'blue' })
      .addBooleanSwitch({
        path: 'showComparison',
        name: 'Show comparison table',
        description: 'Compare the neural network with two simple methods',
        defaultValue: true,
      })
  );

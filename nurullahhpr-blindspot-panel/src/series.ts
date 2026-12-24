import { DataFrame, dateTime, FieldType, formattedValueToString, getFieldDisplayName } from '@grafana/data';

export interface Series {
  name: string;
  times: number[];
  values: number[];
  format: (value: number) => string;
}

/** Longer series are cut to the newest points, so training stays fast. */
const MAX_POINTS = 3000;

/** Takes the first numeric field that has a time field next to it. */
export function readSeries(frames: DataFrame[]): Series | null {
  for (const frame of frames) {
    const timeField = frame.fields.find((field) => field.type === FieldType.time);
    const valueField = frame.fields.find((field) => field.type === FieldType.number);
    if (!timeField || !valueField) {
      continue;
    }

    const times: number[] = [];
    const values: number[] = [];
    for (let i = 0; i < frame.length; i++) {
      const value = valueField.values[i];
      if (Number.isFinite(value)) {
        times.push(dateTime(timeField.values[i]).valueOf());
        values.push(value);
      }
    }

    return {
      name: getFieldDisplayName(valueField, frame, frames),
      times: times.slice(-MAX_POINTS),
      values: values.slice(-MAX_POINTS),
      format: (value) =>
        valueField.display ? formattedValueToString(valueField.display(value)) : String(Math.round(value * 100) / 100),
    };
  }
  return null;
}

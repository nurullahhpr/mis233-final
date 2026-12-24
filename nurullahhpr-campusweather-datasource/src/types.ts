import { DataSourceJsonData } from '@grafana/data';
import { DataQuery } from '@grafana/schema';

export type LocationId = 'south' | 'kandilli' | 'kilyos';
export type VariableId =
  | 'temperature_2m'
  | 'relative_humidity_2m'
  | 'surface_pressure'
  | 'wind_speed_10m'
  | 'precipitation';
export type OperationId = 'raw' | 'change' | 'average24' | 'daily';

export interface WeatherQuery extends DataQuery {
  location: LocationId;
  variable: VariableId;
  operation: OperationId;
}

export const DEFAULT_QUERY: Partial<WeatherQuery> = {
  location: 'south',
  variable: 'temperature_2m',
  operation: 'raw',
};

export const DEFAULT_URL = 'https://api.open-meteo.com';

/** There are no extra settings, the API address is the standard data source URL. */
export type WeatherOptions = DataSourceJsonData;

/** The part of the Open-Meteo answer that we use. */
export interface ForecastResponse {
  hourly: { time: number[] } & Partial<Record<VariableId, Array<number | null>>>;
}

/** Approximate coordinates, the weather model grid is several kilometers wide anyway. */
export const LOCATIONS: Record<LocationId, { label: string; latitude: number; longitude: number }> = {
  south: { label: 'South Campus', latitude: 41.084, longitude: 29.051 },
  kandilli: { label: 'Kandilli Campus', latitude: 41.063, longitude: 29.062 },
  kilyos: { label: 'Kilyos Campus', latitude: 41.246, longitude: 29.013 },
};

/** The units are Grafana unit ids, so panels can format the values. */
export const VARIABLES: Record<VariableId, { label: string; unit: string }> = {
  temperature_2m: { label: 'Temperature', unit: 'celsius' },
  relative_humidity_2m: { label: 'Humidity', unit: 'percent' },
  surface_pressure: { label: 'Pressure', unit: 'pressurehpa' },
  wind_speed_10m: { label: 'Wind speed', unit: 'velocitykmh' },
  precipitation: { label: 'Precipitation', unit: 'lengthmm' },
};

export const OPERATIONS: Record<OperationId, { label: string; description: string }> = {
  raw: { label: 'Hourly values', description: 'The values as they come from the API' },
  change: { label: 'Hourly change', description: 'Difference from the previous hour' },
  average24: { label: '24 hour average', description: 'Average of the last 24 hours, removes the day and night cycle' },
  daily: { label: 'Daily average', description: 'One point per day (UTC)' },
};

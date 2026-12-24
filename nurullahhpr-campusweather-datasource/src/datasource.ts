import { lastValueFrom } from 'rxjs';
import {
  CoreApp,
  createDataFrame,
  DataFrame,
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  FieldType,
  TimeRange,
} from '@grafana/data';
import { getBackendSrv, isFetchError } from '@grafana/runtime';
import { applyOperation, Point } from './operations';
import { DEFAULT_QUERY, ForecastResponse, LOCATIONS, VARIABLES, WeatherOptions, WeatherQuery } from './types';

export class DataSource extends DataSourceApi<WeatherQuery, WeatherOptions> {
  private url?: string;

  constructor(instanceSettings: DataSourceInstanceSettings<WeatherOptions>) {
    super(instanceSettings);
    // This is Grafana's proxy address, Grafana forwards the request to the real API.
    this.url = instanceSettings.url;
  }

  getDefaultQuery(_: CoreApp): Partial<WeatherQuery> {
    return DEFAULT_QUERY;
  }

  async query(request: DataQueryRequest<WeatherQuery>): Promise<DataQueryResponse> {
    const targets = request.targets.filter((target) => !target.hide);
    const data = await Promise.all(targets.map((target) => this.runQuery(target, request.range)));
    return { data };
  }

  private async runQuery(target: WeatherQuery, range: TimeRange): Promise<DataFrame> {
    const query = { ...DEFAULT_QUERY, ...target } as WeatherQuery;
    const location = LOCATIONS[query.location];
    const variable = VARIABLES[query.variable];

    const response = await this.fetchForecast({
      latitude: location.latitude,
      longitude: location.longitude,
      hourly: query.variable,
      start_date: range.from.utc().format('YYYY-MM-DD'),
      end_date: range.to.utc().format('YYYY-MM-DD'),
      timeformat: 'unixtime',
    });

    const values = response.hourly[query.variable] ?? [];
    const points: Point[] = response.hourly.time.flatMap((seconds, i) => {
      const time = seconds * 1000;
      const value = values[i];
      // The API returns whole days, keep only the hours inside the dashboard range.
      const isInRange = time >= range.from.valueOf() && time <= range.to.valueOf();
      return isInRange && typeof value === 'number' ? [{ time, value }] : [];
    });
    const result = applyOperation(points, query.operation);

    return createDataFrame({
      refId: target.refId,
      fields: [
        { name: 'Time', type: FieldType.time, values: result.map((point) => point.time) },
        {
          name: `${location.label} ${variable.label.toLowerCase()}`,
          type: FieldType.number,
          values: result.map((point) => point.value),
          config: { unit: variable.unit },
        },
      ],
    });
  }

  private async fetchForecast(params: Record<string, string | number>): Promise<ForecastResponse> {
    if (!this.url) {
      throw new Error('The API address is empty. Set it in the data source settings.');
    }
    try {
      const response = await lastValueFrom(
        getBackendSrv().fetch<ForecastResponse>({ url: `${this.url}/v1/forecast`, params, showErrorAlert: false })
      );
      if (!Array.isArray(response.data?.hourly?.time)) {
        throw new Error('This address did not return weather data. Check the API address.');
      }
      return response.data;
    } catch (error) {
      throw new Error(describeError(error));
    }
  }

  /** Called by the "Save & test" button. */
  async testDatasource() {
    const { latitude, longitude } = LOCATIONS.south;
    try {
      await this.fetchForecast({ latitude, longitude, hourly: 'temperature_2m', forecast_days: 1 });
      return { status: 'success', message: 'Connected to the weather API' };
    } catch (error) {
      return { status: 'error', message: describeError(error) };
    }
  }
}

export function describeError(error: unknown): string {
  if (isFetchError(error)) {
    // Open-Meteo explains bad requests in "reason", for example a date that is too old.
    if (error.data?.reason) {
      return `Weather API: ${error.data.reason}`;
    }
    return error.status === 502 || error.status === 504 || !error.status
      ? 'Cannot reach the weather API. Check the API address and your internet connection.'
      : `Weather API returned ${error.status} ${error.statusText ?? ''}`.trim();
  }
  return error instanceof Error ? error.message : 'Unknown error';
}

import { of, throwError } from 'rxjs';
import { DataQueryRequest, DataSourceInstanceSettings, dateTime } from '@grafana/data';
import { DataSource } from './datasource';
import { WeatherOptions, WeatherQuery } from './types';

const mockFetch = jest.fn();

jest.mock('@grafana/runtime', () => ({
  getBackendSrv: () => ({ fetch: mockFetch }),
  isFetchError: (error: unknown) => typeof error === 'object' && error !== null && 'status' in error,
}));

const HOUR = 3600;

function createDataSource(url = '/proxy') {
  return new DataSource({ url } as DataSourceInstanceSettings<WeatherOptions>);
}

function createRequest(): DataQueryRequest<WeatherQuery> {
  const from = dateTime(1 * HOUR * 1000);
  const to = dateTime(3 * HOUR * 1000);
  return {
    range: { from, to, raw: { from, to } },
    targets: [{ refId: 'A', location: 'kilyos', variable: 'temperature_2m', operation: 'raw' }],
  } as unknown as DataQueryRequest<WeatherQuery>;
}

describe('DataSource', () => {
  beforeEach(() => mockFetch.mockReset());

  it('converts the API answer to a time series inside the range', async () => {
    mockFetch.mockReturnValue(
      of({ data: { hourly: { time: [0, HOUR, 2 * HOUR, 3 * HOUR, 4 * HOUR], temperature_2m: [1, 2, null, 4, 5] } } })
    );

    const { data } = await createDataSource().query(createRequest());

    expect(data[0].fields[0].values).toEqual([HOUR * 1000, 3 * HOUR * 1000]);
    expect(data[0].fields[1].values).toEqual([2, 4]);
    expect(data[0].fields[1].name).toBe('Kilyos Campus temperature');
    expect(data[0].fields[1].config.unit).toBe('celsius');
    expect(mockFetch.mock.calls[0][0].params).toMatchObject({ latitude: 41.246, start_date: '1970-01-01' });
  });

  it('shows the reason given by the API', async () => {
    mockFetch.mockReturnValue(throwError(() => ({ status: 400, data: { reason: 'Date is out of range' } })));
    await expect(createDataSource().query(createRequest())).rejects.toThrow('Weather API: Date is out of range');
  });

  it('explains when the API cannot be reached', async () => {
    mockFetch.mockReturnValue(throwError(() => ({ status: 502, data: {} })));
    expect(await createDataSource().testDatasource()).toEqual({
      status: 'error',
      message: 'Cannot reach the weather API. Check the API address and your internet connection.',
    });
  });

  it('explains when the address is not the weather API', async () => {
    mockFetch.mockReturnValue(of({ data: '<html></html>' }));
    const result = await createDataSource().testDatasource();
    expect(result.message).toContain('did not return weather data');
  });

  it('asks for an address when it is empty', async () => {
    const result = await createDataSource('').testDatasource();
    expect(result.message).toContain('API address is empty');
  });
});

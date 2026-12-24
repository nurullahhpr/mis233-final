/**
 * Repeats the self test outside Grafana on 90 days of real weather for the three campuses.
 * Run with: npx tsx scripts/experiment.ts
 */
import { analyse } from '../src/ai/monitor';
import { FaultType } from '../src/ai/faults';

const CAMPUSES = { South: [41.084, 29.051], Kandilli: [41.063, 29.062], Kilyos: [41.246, 29.013] };
const VARIABLES = ['temperature_2m', 'relative_humidity_2m', 'surface_pressure', 'wind_speed_10m'];

async function main() {
  const rows: Array<Record<string, string | number>> = [];
  for (const [campus, [latitude, longitude]] of Object.entries(CAMPUSES)) {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&hourly=${VARIABLES.join(',')}&past_days=90&forecast_days=0`;
    const { hourly } = (await (await fetch(url)).json()) as { hourly: Record<string, Array<number | null>> };

    for (const variable of VARIABLES) {
      const values = hourly[variable].filter((value): value is number => value !== null);
      for (const { monitor, alarms, blindspots } of analyse(values, 24, 4).reports) {
        const limit = (type: FaultType) => blindspots[type].limit?.toFixed(1) ?? 'none';
        rows.push({
          campus,
          variable,
          method: monitor.name,
          spike: limit('spike'),
          shift: limit('shift'),
          drift: limit('drift'),
          alarms: alarms.length,
        });
      }
    }
  }
  console.table(rows);
}

main();

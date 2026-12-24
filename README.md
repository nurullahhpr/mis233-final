# Blindspot: Grafana Plugin

MIS 233.01 Advanced Web Development, Final Project, Fall 2026
Developed by **Nurullah Esat Heper** (individual project)

![The plugin running in Grafana](docs/screenshot.png)

- Source code: https://github.com/nurullahhpr/mis233-final
- Demo video: [docs/demo.webm](docs/demo.webm)

A monitoring tool shows you the problems it finds, but not the ones it misses. This panel puts fake faults into your data and shows the smallest fault it can catch.

The project has two plugins:

- `nurullahhpr-blindspot-panel`: the panel plugin (required part)
- `nurullahhpr-campusweather-datasource`: a data source plugin (bonus) that gets hourly weather for Boğaziçi campuses from the Open-Meteo API

## Install and run

You need Node.js 24.5 or newer. First build both plugins:

```bash
cd nurullahhpr-blindspot-panel && npm install && npm run build && cd ..
cd nurullahhpr-campusweather-datasource && npm install && npm run build && cd ..
```

Then start Grafana with Docker:

```bash
docker compose up
```

Or without Docker: download Grafana 13.4.1 from https://grafana.com/grafana/download, unpack it into a folder named `.grafana` here, and run:

```bash
./run-grafana.sh
```

Open http://localhost:3000/d/mis233-final. The dashboard and data sources are added automatically. Tested on macOS without Docker.

## How to use it

- The blue line is the data. Points outside the gray band raise an alarm (red).
- Click the chart to add your own fault, or use the Random button. The panel says if it was caught or missed.
- There are three faults: spike (one wrong value), shift (jumps and stays for 12 points) and drift (slowly moves away).
- Panel options: alarm level, history length, visible part, line color, comparison table.

## How it works

1. A small neural network in the browser learns from the first 60% of the data. It looks at the last 24 values and predicts the next one.
2. The next 20% is used to set the alarm limit (4 times the usual prediction error).
3. In the last 20%, the panel adds fake faults of different sizes and counts how many are caught. The result is the smallest size caught at least 90% of the time.
4. Two simple methods take the same test, so the results can be compared.

Smallest spike caught at South Campus, 90 days of data, alarms without a fault in parentheses:

| Data | Neural network | Last value | Rolling mean |
| --- | --- | --- | --- |
| Temperature (°C) | 1.9 (11) | 1.9 (31) | 10.2 (1) |
| Humidity (%) | 16.9 (7) | 20.0 (12) | 50.7 (0) |
| Pressure (hPa) | 2.1 (1) | 2.8 (0) | 14.9 (0) |
| Wind (km/h) | 7.7 (5) | 7.7 (5) | 26.3 (0) |

The network is as good as or better than the simple methods for spikes here. All three are weak at slow drift: for temperature the network only catches a drift of 15.3 °C, because its prediction follows the recent values.

The test can be repeated with `npx tsx scripts/experiment.ts` in the panel folder. The faults are artificial, and the weather comes from a weather model, not from a sensor on campus.

## Tests

In each plugin folder: `npm run test:ci` for unit tests, `npm run e2e` for browser tests (Grafana must be running).

## Bonus

| Category | Where |
| --- | --- |
| Datasource usage | TestData in the second panel |
| Datasource ops | Hourly change, 24 hour average, daily average |
| Datasource add | Campus Weather plugin, with error messages |
| Panel ops | Click to add faults, hover details, five options, comparison table, small screen layout |
| AI | Neural network that tests itself |
| GitHub | Public repository |
| Documentation | README, screenshot, video |
| Good code | TypeScript and ESLint |
| Test | Unit and browser tests |

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). Started with Grafana's `@grafana/create-plugin` tool.

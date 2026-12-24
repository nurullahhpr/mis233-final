import React, { useMemo, useState } from 'react';
import { css } from '@emotion/css';
import { GrafanaTheme2, PanelProps } from '@grafana/data';
import { PanelDataErrorView } from '@grafana/runtime';
import { Button, RadioButtonGroup, useStyles2, useTheme2 } from '@grafana/ui';
import { applyFault, faultLength, FAULTS, FaultType } from '../ai/faults';
import { analyse, Analysis, isFaultCaught, minimumPoints } from '../ai/monitor';
import { readSeries, Series } from '../series';
import { BlindspotOptions } from '../types';
import { Chart } from './Chart';
import { ComparisonTable } from './ComparisonTable';

const HEADER_HEIGHT = 60;
const FOOTER_HEIGHT = 20;
const TABLE_HEIGHT = 104;
const MIN_CHART_HEIGHT = 120;
/** Below this width the controls move under the title. */
const WRAP_WIDTH = 780;
const MIN_TABLE_WIDTH = 520;

/** The fault the user made. The time is stored because indexes move when the data refreshes. */
interface UserFault {
  time: number;
  size: number;
}

export function BlindspotPanel(props: PanelProps<BlindspotOptions>) {
  const { data, options, width, height, fieldConfig, id } = props;
  const styles = useStyles2(getStyles);
  const series = useMemo(() => readSeries(data.series), [data.series]);
  const needed = minimumPoints(options.historyLength);
  const analysis = useMemo(
    () =>
      series && series.values.length >= needed
        ? analyse(series.values, options.historyLength, options.strictness)
        : null,
    [series, needed, options.historyLength, options.strictness]
  );

  if (!series) {
    return <PanelDataErrorView panelId={id} fieldConfig={fieldConfig} data={data} needsTimeField needsNumberField />;
  }

  return (
    <div className={styles.panel} style={{ width, height }}>
      {analysis ? (
        <SelfTest {...props} series={series} analysis={analysis} height={height - FOOTER_HEIGHT} />
      ) : (
        <div className={styles.message}>
          Blindspot needs at least {needed} points to learn, but this query returned {series.values.length}. Choose a
          longer time range.
        </div>
      )}
      <div className={styles.footer}>Developed by Nurullah Esat Heper, Fall 2026</div>
    </div>
  );
}

interface SelfTestProps extends PanelProps<BlindspotOptions> {
  series: Series;
  analysis: Analysis;
}

function SelfTest({ series, analysis, options, width, height, timeZone }: SelfTestProps) {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const [faultType, setFaultType] = useState<FaultType>('spike');
  const [fault, setFault] = useState<UserFault | null>(null);

  const { times, values, format } = series;
  const { reports, testStart, trainEnd } = analysis;
  const neural = reports[0];

  const faultStart = fault ? times.indexOf(fault.time) : -1;
  const hasFault = fault !== null && faultStart >= testStart;
  const shownValues = useMemo(
    () => (hasFault ? applyFault(values, faultType, faultStart, fault.size) : values),
    [hasFault, values, faultType, faultStart, fault]
  );
  const caught = hasFault
    ? reports.map((report) =>
        isFaultCaught(report.monitor, values, faultType, faultStart, fault.size, new Set(report.alarms))
      )
    : null;

  const addRandomFault = () => {
    const { sizes } = neural.blindspots[faultType];
    const start = testStart + Math.floor(Math.random() * (values.length - faultLength(faultType) - testStart + 1));
    const size = sizes[Math.floor(Math.random() * sizes.length)] * (Math.random() < 0.5 ? -1 : 1);
    setFault({ time: times[start], size });
  };

  const headerHeight = width < WRAP_WIDTH ? HEADER_HEIGHT * 1.8 : HEADER_HEIGHT;
  const showTable =
    options.showComparison && width >= MIN_TABLE_WIDTH && height - headerHeight - TABLE_HEIGHT >= MIN_CHART_HEIGHT;
  const chartHeight = Math.max(60, height - headerHeight - (showTable ? TABLE_HEIGHT : 0));
  const { limit, sizes } = neural.blindspots[faultType];
  const ability =
    limit === null
      ? `misses every ${faultType} up to ${format(sizes[sizes.length - 1])}`
      : `reliably catches a ${faultType} of ${format(limit)} or more`;

  return (
    <>
      <div className={styles.header} style={{ height: headerHeight }}>
        <div>
          <div className={styles.verdict} data-testid="blindspot-verdict">
            {caught ? (caught[0] ? 'Caught' : 'Missed') : limit === null ? 'Blind' : format(limit)}
          </div>
          <div className={styles.caption} aria-live="polite">
            {hasFault ? `Your ${faultType}: ${format(fault.size)}. ` : ''}
            The neural network {ability}.{hasFault ? '' : ' Click the chart to try your own.'}
          </div>
        </div>
        <div className={styles.controls}>
          <RadioButtonGroup
            size="sm"
            options={FAULTS.map(({ type, label, description }) => ({ value: type, label, description }))}
            value={faultType}
            onChange={setFaultType}
          />
          <Button size="sm" variant="secondary" onClick={addRandomFault}>
            Random {faultType}
          </Button>
          <Button size="sm" variant="secondary" fill="text" disabled={!hasFault} onClick={() => setFault(null)}>
            Clear
          </Button>
        </div>
      </div>
      <Chart
        width={width}
        height={chartHeight}
        series={series}
        shownValues={shownValues}
        faultRange={hasFault ? [faultStart, Math.min(values.length, faultStart + faultLength(faultType))] : null}
        monitor={neural.monitor}
        firstVisible={options.visiblePart === 'all' ? 0 : testStart}
        trainEnd={trainEnd}
        testStart={testStart}
        lineColor={theme.visualization.getColorByName(options.lineColor)}
        timeZone={timeZone}
        onPick={(index, value) => setFault({ time: times[index], size: value - values[index] })}
      />
      {showTable && <ComparisonTable reports={reports} faultType={faultType} format={format} caught={caught} />}
    </>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  panel: css({ position: 'relative', overflow: 'hidden' }),
  header: css({
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing(0.5, 2),
    overflow: 'hidden',
  }),
  verdict: css({ fontSize: theme.typography.h3.fontSize, fontWeight: theme.typography.fontWeightMedium, lineHeight: 1.2 }),
  caption: css({ color: theme.colors.text.secondary, fontSize: theme.typography.bodySmall.fontSize }),
  controls: css({ display: 'flex', alignItems: 'center', gap: theme.spacing(1) }),
  message: css({ padding: theme.spacing(2), color: theme.colors.text.secondary }),
  footer: css({
    position: 'absolute',
    bottom: 0,
    right: 0,
    height: FOOTER_HEIGHT,
    lineHeight: `${FOOTER_HEIGHT}px`,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.bodySmall.fontSize,
  }),
});

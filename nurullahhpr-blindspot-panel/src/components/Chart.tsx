import React, { MouseEvent, useMemo, useState } from 'react';
import { css } from '@emotion/css';
import { dateTimeFormat, dateTimeForTimeZone, GrafanaTheme2 } from '@grafana/data';
import { TimeZone } from '@grafana/schema';
import { useStyles2, useTheme2 } from '@grafana/ui';
import { isAlarm, Monitor } from '../ai/monitor';
import { Series } from '../series';
import { linearScale, nearestIndex, niceTicks, timeTicks } from './scales';

interface Props {
  width: number;
  height: number;
  series: Series;
  /** Same as series.values, or a copy with the fake fault in it. */
  shownValues: number[];
  /** Points changed by the fake fault: [start, end). */
  faultRange: [number, number] | null;
  monitor: Monitor;
  firstVisible: number;
  trainEnd: number;
  testStart: number;
  lineColor: string;
  timeZone: TimeZone;
  onPick: (index: number, value: number) => void;
}

const MARGIN = { top: 18, right: 12, bottom: 22 };
const AXIS_CHARACTER_WIDTH = 7;
const TIME_LABEL_WIDTH = 110;

export function Chart(props: Props) {
  const { width, height, series, shownValues, faultRange, monitor, firstVisible, trainEnd, testStart } = props;
  const { times, values, format } = series;
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const [hovered, setHovered] = useState<number | null>(null);

  const last = times.length - 1;
  const bottom = height - MARGIN.bottom;

  // The band moves with the data, because the monitor only looks at recent points.
  const expected = useMemo(
    () => shownValues.map((_, index) => (index >= testStart ? monitor.predict(shownValues, index) : null)),
    [shownValues, monitor, testStart]
  );
  const alarms = useMemo(
    () => shownValues.flatMap((_, index) => (index >= testStart && isAlarm(monitor, shownValues, index) ? [index] : [])),
    [shownValues, monitor, testStart]
  );

  const visible = Array.from({ length: last - firstVisible + 1 }, (_, i) => firstVisible + i);
  const tested = visible.filter((index) => index >= testStart);

  let min = Infinity;
  let max = -Infinity;
  for (const index of visible) {
    const guess = expected[index];
    min = Math.min(min, values[index], shownValues[index], guess === null ? Infinity : guess - monitor.threshold);
    max = Math.max(max, values[index], shownValues[index], guess === null ? -Infinity : guess + monitor.threshold);
  }
  const padding = (max - min || 1) * 0.08;

  const valueTicks = niceTicks(min - padding, max + padding, Math.max(2, Math.floor(height / 60)));
  // Long labels such as "100.0 %" need more room on the left.
  const left = 12 + AXIS_CHARACTER_WIDTH * Math.max(...valueTicks.map((tick) => format(tick).length));

  const x = linearScale([times[firstVisible], times[last]], [left, width - MARGIN.right]);
  const y = linearScale([min - padding, max + padding], [bottom, MARGIN.top]);

  const line = (indexes: number[], source: number[]) =>
    indexes.map((i, n) => `${n ? 'L' : 'M'}${x.toPixel(times[i]).toFixed(1)},${y.toPixel(source[i]).toFixed(1)}`).join('');
  const bandEdge = (indexes: number[], offset: number) =>
    indexes.map((i) => `${x.toPixel(times[i]).toFixed(1)},${y.toPixel(expected[i]! + offset).toFixed(1)}`);
  const band = [...bandEdge(tested, monitor.threshold), ...bandEdge([...tested].reverse(), -monitor.threshold)].join(' ');

  const timeAxis = timeTicks(
    times[firstVisible],
    times[last],
    Math.max(1, Math.floor((width - left - MARGIN.right) / TIME_LABEL_WIDTH)),
    dateTimeForTimeZone(props.timeZone, times[last]).utcOffset() * 60 * 1000
  );
  // A label is centered on its tick, so skip the ones that would be cut off at the right edge.
  const timeLabels = timeAxis.ticks.filter((tick) => x.toPixel(tick) < width - TIME_LABEL_WIDTH / 3);
  const formatTime = (time: number, pattern: string) =>
    dateTimeFormat(time, { format: pattern, timeZone: props.timeZone });

  const zones = [
    { label: 'Training', from: 0, to: trainEnd },
    { label: 'Calibration', from: trainEnd, to: testStart },
    { label: 'Test zone', from: testStart, to: last },
  ].filter((zone) => zone.to > firstVisible);

  const locate = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The panel can be scaled by the browser, so convert screen pixels to chart pixels.
    const pixelX = ((event.clientX - box.left) / box.width) * width;
    const pixelY = ((event.clientY - box.top) / box.height) * height;
    const index = Math.max(firstVisible, nearestIndex(times, x.toValue(pixelX)));
    return { index, value: y.toValue(pixelY) };
  };

  // After a refresh the series can be shorter than the hovered index.
  const hover = hovered !== null && hovered >= firstVisible && hovered <= last ? hovered : null;
  const hoverGuess = hover === null ? null : expected[hover];

  return (
    <div className={styles.wrapper} style={{ width, height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`${series.name}: ${alarms.length} alarms in the test zone`}
        className={styles.svg}
        onMouseMove={(event) => setHovered(locate(event).index)}
        onMouseLeave={() => setHovered(null)}
        onClick={(event) => {
          const { index, value } = locate(event);
          if (index >= testStart) {
            props.onPick(index, value);
          }
        }}
        data-testid="blindspot-chart"
      >
        {valueTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={width - MARGIN.right}
              y1={y.toPixel(tick)}
              y2={y.toPixel(tick)}
              stroke={theme.colors.border.weak}
            />
            <text x={left - 6} y={y.toPixel(tick)} dy="0.32em" textAnchor="end" className={styles.axis}>
              {format(tick)}
            </text>
          </g>
        ))}
        {timeLabels.map((tick) => (
          <text key={tick} x={x.toPixel(tick)} y={height - 6} textAnchor="middle" className={styles.axis}>
            {formatTime(tick, timeAxis.showHours ? 'MMM D HH:mm' : 'MMM D')}
          </text>
        ))}

        {zones.map((zone) => {
          const start = x.toPixel(times[Math.max(zone.from, firstVisible)]);
          return (
            <g key={zone.label}>
              {zone.from > firstVisible && (
                <line x1={start} x2={start} y1={MARGIN.top} y2={bottom} stroke={theme.colors.border.strong} />
              )}
              <text x={start + 4} y={12} className={styles.axis}>
                {zone.label}
              </text>
            </g>
          );
        })}

        <polygon points={band} fill={theme.colors.text.secondary} opacity={0.22} data-testid="blindspot-band" />
        <path d={line(visible, values)} fill="none" stroke={props.lineColor} strokeWidth={1.5} />

        {faultRange && (
          <path
            d={line(
              visible.filter((index) => index >= faultRange[0] - 1 && index <= faultRange[1]),
              shownValues
            )}
            fill="none"
            stroke={theme.colors.warning.main}
            strokeWidth={2}
            strokeDasharray="5 3"
            data-testid="blindspot-fault"
          />
        )}
        {alarms.map((index) => (
          <circle
            key={index}
            cx={x.toPixel(times[index])}
            cy={y.toPixel(shownValues[index])}
            r={4}
            fill={theme.colors.error.main}
            stroke={theme.colors.background.primary}
          />
        ))}
        {hover !== null && (
          <line
            x1={x.toPixel(times[hover])}
            x2={x.toPixel(times[hover])}
            y1={MARGIN.top}
            y2={bottom}
            stroke={theme.colors.text.secondary}
            strokeDasharray="2 2"
          />
        )}
      </svg>

      {hover !== null && (
        <div
          className={styles.tooltip}
          style={
            x.toPixel(times[hover]) < width / 2
              ? { left: x.toPixel(times[hover]) + 10 }
              : { right: width - x.toPixel(times[hover]) + 10 }
          }
        >
          <div>{formatTime(times[hover], 'YYYY-MM-DD HH:mm')}</div>
          <strong>{format(shownValues[hover])}</strong>
          {hoverGuess !== null && (
            <div>
              No alarm between {format(hoverGuess - monitor.threshold)} and {format(hoverGuess + monitor.threshold)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  wrapper: css({ position: 'relative' }),
  svg: css({ display: 'block', cursor: 'crosshair' }),
  axis: css({
    fill: theme.colors.text.secondary,
    fontSize: theme.typography.bodySmall.fontSize,
    fontVariantNumeric: 'tabular-nums',
  }),
  tooltip: css({
    position: 'absolute',
    top: MARGIN.top + 4,
    padding: theme.spacing(0.5, 1),
    background: theme.colors.background.elevated,
    border: `1px solid ${theme.colors.border.medium}`,
    borderRadius: theme.shape.radius.default,
    fontSize: theme.typography.bodySmall.fontSize,
    pointerEvents: 'none',
  }),
});

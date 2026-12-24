import React from 'react';
import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';
import { useStyles2 } from '@grafana/ui';
import { FaultType } from '../ai/faults';
import { MonitorReport } from '../ai/monitor';

interface Props {
  reports: MonitorReport[];
  faultType: FaultType;
  format: (value: number) => string;
  /** For each report: did it catch the fault the user made? null = there is no fault. */
  caught: boolean[] | null;
}

export function ComparisonTable({ reports, faultType, format, caught }: Props) {
  const styles = useStyles2(getStyles);

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Method</th>
          <th>Smallest {faultType} it catches</th>
          <th>Alarms without a fault</th>
          <th>Your {faultType}</th>
        </tr>
      </thead>
      <tbody>
        {reports.map((report, i) => {
          const { limit, sizes } = report.blindspots[faultType];
          return (
            <tr key={report.monitor.name}>
              <td>{report.monitor.name}</td>
              <td>{limit === null ? `None up to ${format(sizes[sizes.length - 1])}` : format(limit)}</td>
              <td>{report.alarms.length}</td>
              <td className={caught?.[i] ? styles.caught : styles.missed}>
                {caught === null ? '' : caught[i] ? 'Caught' : 'Missed'}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  table: css({
    width: '100%',
    fontSize: theme.typography.bodySmall.fontSize,
    fontVariantNumeric: 'tabular-nums',
    'th, td': { padding: theme.spacing(0.25, 1), borderTop: `1px solid ${theme.colors.border.weak}` },
    th: { color: theme.colors.text.secondary, fontWeight: theme.typography.fontWeightRegular, borderTop: 'none' },
  }),
  caught: css({ color: theme.colors.success.text }),
  missed: css({ color: theme.colors.error.text }),
});

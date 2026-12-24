import React from 'react';
import { createDataFrame, FieldType, LoadingState, PanelProps } from '@grafana/data';
import { fireEvent, render, screen } from '@testing-library/react';
import { BlindspotOptions } from '../types';
import { BlindspotPanel } from './BlindspotPanel';

function createProps(pointCount: number): PanelProps<BlindspotOptions> {
  const indexes = Array.from({ length: pointCount }, (_, i) => i);
  const frame = createDataFrame({
    fields: [
      { name: 'Time', type: FieldType.time, values: indexes.map((i) => i * 3600 * 1000) },
      { name: 'Value', type: FieldType.number, values: indexes.map((i) => Math.sin(i / 4) + Math.sin(i * 7) * 0.05) },
    ],
  });
  return {
    id: 1,
    width: 800,
    height: 500,
    timeZone: 'utc',
    data: { series: [frame], state: LoadingState.Done },
    options: { strictness: 4, historyLength: 24, visiblePart: 'test', lineColor: 'blue', showComparison: true },
  } as unknown as PanelProps<BlindspotOptions>;
}

describe('BlindspotPanel', () => {
  it('shows the student name and the comparison table', () => {
    render(<BlindspotPanel {...createProps(300)} />);
    expect(screen.getByText('Developed by Nurullah Esat Heper, Fall 2026')).toBeInTheDocument();
    expect(screen.getByText('Neural network')).toBeInTheDocument();
  });

  it('adds and clears a fault', () => {
    render(<BlindspotPanel {...createProps(300)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Random spike' }));
    expect(screen.getByText(/^Your spike:/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/^Your spike:/)).not.toBeInTheDocument();
  });

  it('still shows the name when there is not enough data', () => {
    render(<BlindspotPanel {...createProps(20)} />);
    expect(screen.getByText(/needs at least 96 points/)).toBeInTheDocument();
    expect(screen.getByText('Developed by Nurullah Esat Heper, Fall 2026')).toBeInTheDocument();
  });
});

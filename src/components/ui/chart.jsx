import * as React from 'react';
import * as Recharts from 'recharts';

// Versi ringkas komponen chart ala shadcn/ui (API sama: ChartContainer, ChartTooltip,
// ChartTooltipContent, ChartLegend, ChartLegendContent) berbasis recharts v2.
const cn = (...a) => a.filter(Boolean).join(' ');
const Ctx = React.createContext({ config: {} });
export const useChart = () => React.useContext(Ctx);

// config: { key: { label, color } } -> CSS variable --color-<key>
export function ChartContainer({ id, config = {}, className, children }) {
  const uid = React.useId().replace(/:/g, '');
  const cid = `chart-${id || uid}`;
  const css = Object.entries(config)
    .filter(([, v]) => v.color)
    .map(([k, v]) => `--color-${k}:${v.color};`).join('');
  return (
    <Ctx.Provider value={{ config }}>
      <div data-chart={cid} className={cn('rc w-full', className)}>
        <style>{`[data-chart="${cid}"]{${css}}`}</style>
        <Recharts.ResponsiveContainer>{children}</Recharts.ResponsiveContainer>
      </div>
    </Ctx.Provider>
  );
}

export const ChartTooltip = Recharts.Tooltip;
export const ChartLegend = Recharts.Legend;

export function ChartTooltipContent({ active, payload, label, formatter, hideLabel }) {
  const { config } = useChart();
  if (!active || !payload?.length) return null;
  return (
    <div className="rc-tip">
      {!hideLabel && label != null && label !== '' && <div className="rc-tip-h">{label}</div>}
      {payload.map((p, i) => {
        const key = p.dataKey ?? p.name;
        const cfg = config[p.payload?.key] || config[key] || {};
        const color = p.payload?.fill || p.color;
        return (
          <div key={i} className="rc-tip-r">
            <i style={{ background: color }} />
            <span>{cfg.label || p.name}</span>
            <b>{formatter ? formatter(p.value, p) : Number(p.value).toLocaleString('id-ID')}</b>
          </div>
        );
      })}
    </div>
  );
}

export function ChartLegendContent({ payload }) {
  const { config } = useChart();
  return (
    <div className="rc-legend">
      {(payload || []).map((p, i) => (
        <span key={i}><i style={{ background: p.color }} />{config[p.payload?.key]?.label || config[p.dataKey]?.label || p.value}</span>
      ))}
    </div>
  );
}

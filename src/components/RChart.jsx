import { Pie, PieChart, Cell, Label, Bar, BarChart, XAxis, YAxis, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from './ui/chart.jsx';
import { DB, L, X, rp } from '../core.js';

// Chart React bergaya shadcn. Dipasang ke <div data-rchart="..."> hasil rslot() di core.js
// lewat portal (lihat Dashboard.jsx). Menambah chart baru: tambah komponen + daftarkan di MAP.
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function Card({ title, children }) {
  return (
    <>
      <div className="ch"><h3>{title}</h3></div>
      <div className="cv">{children}</div>
    </>
  );
}

function ManpowerStatus() {
  const data = L.mp.map((name, i) => ({ key: slug(name), name, value: DB.manpower.filter((r) => r.status === name).length, fill: COLORS[i % 5] }));
  const total = data.reduce((a, d) => a + d.value, 0);
  const config = Object.fromEntries(data.map((d) => [d.key, { label: d.name, color: d.fill }]));
  return (
    <Card title="Status Pengajuan Manpower">
      <ChartContainer config={config}>
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={3} strokeWidth={0} cornerRadius={6}>
            {data.map((d) => <Cell key={d.key} fill={d.fill} />)}
            <Label content={({ viewBox }) => (viewBox && 'cx' in viewBox) ? (
              <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                <tspan x={viewBox.cx} y={viewBox.cy - 4} className="rc-big">{total}</tspan>
                <tspan x={viewBox.cx} y={viewBox.cy + 16} className="rc-sub">pengajuan</tspan>
              </text>) : null} />
          </Pie>
          <ChartLegend content={<ChartLegendContent />} />
        </PieChart>
      </ChartContainer>
    </Card>
  );
}

function HonorStatus() {
  const data = L.hon.map((name, i) => ({ key: slug(name), name, total: X['h' + i] || 0, fill: COLORS[i % 5] }));
  const config = { total: { label: 'Total', color: 'var(--chart-1)' } };
  return (
    <Card title="Total Honor per Status (Rp)">
      <ChartContainer config={config}>
        <BarChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} width={52} tickFormatter={(v) => (v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + ' jt' : v)} />
          <ChartTooltip cursor={{ fill: 'var(--rowhov)' }} content={<ChartTooltipContent hideLabel formatter={(v) => rp(v)} />} />
          <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={56}>
            {data.map((d) => <Cell key={d.key} fill={d.fill} />)}
          </Bar>
        </BarChart>
      </ChartContainer>
    </Card>
  );
}

const MAP = { mp: ManpowerStatus, honor: HonorStatus };
export default function RChart({ kind }) {
  const C = MAP[kind];
  return C ? <C /> : null;
}

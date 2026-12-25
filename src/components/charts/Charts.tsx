import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatShortDate } from '@/utils/format'
import { skillLabel } from '@/utils/labels'

const axis = { stroke: 'var(--muted-foreground)', fontSize: 12, tickLine: false, axisLine: false } as const
const tooltipStyle = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, boxShadow: 'var(--shadow-soft)' },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 4 },
  cursor: { fill: 'var(--muted)', opacity: 0.6 },
}

export function ActivityBars({ data, height = 180 }: { data: { date: string; minutes: number; sessions: number }[]; height?: number }) {
  const rows = data.map((d) => ({ ...d, label: new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' }) }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tooltipStyle} formatter={(v) => [`${v} min`, 'Practice']} />
        <Bar dataKey="minutes" fill="var(--chart-1)" radius={[6, 6, 2, 2]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ScoreTrend({ data, height = 240 }: { data: { dateUtc: string; score: number }[]; height?: number }) {
  const rows = data.map((d) => ({ ...d, label: formatShortDate(d.dateUtc) }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axis} minTickGap={24} />
        <YAxis domain={[0, 100]} {...axis} />
        <Tooltip {...tooltipStyle} formatter={(v) => [`${Math.round(Number(v))}`, 'Score']} />
        <Area type="monotone" dataKey="score" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#scoreFill)" dot={{ r: 3, fill: 'var(--chart-1)' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function WeeklyTrend({ data, height = 240 }: { data: { weekStart: string; minutes: number; averageScore: number | null }[]; height?: number }) {
  const rows = data.map((d) => ({ ...d, label: formatShortDate(d.weekStart) }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tooltipStyle} formatter={(v) => [`${v} min`, 'Practice']} labelFormatter={(l) => `Week of ${l}`} />
        <Bar dataKey="minutes" fill="var(--chart-2)" radius={[6, 6, 2, 2]} maxBarSize={32} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function SkillRadar({ data, height = 280 }: { data: { skill: string; score: number }[]; height?: number }) {
  const rows = data.map((d) => ({ skill: skillLabel(d.skill), score: Math.round(d.score) }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={rows} outerRadius="72%">
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar dataKey="score" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.22} strokeWidth={2} />
        <Tooltip {...tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

const seriesColors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

export function SkillLines({ series, height = 260 }: { series: { skill: string; points: { dateUtc: string; score: number }[] }[]; height?: number }) {
  const map = new Map<string, Record<string, number | string>>()
  for (const s of series) for (const p of s.points) {
    const key = p.dateUtc.slice(0, 10)
    const row = map.get(key) ?? { date: key, label: formatShortDate(key) }
    row[s.skill] = Math.round(p.score)
    map.set(key, row)
  }
  const rows = [...map.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axis} minTickGap={24} />
        <YAxis domain={[0, 100]} {...axis} />
        <Tooltip {...tooltipStyle} />
        {series.slice(0, 5).map((s, i) => (
          <Line key={s.skill} type="monotone" dataKey={s.skill} name={skillLabel(s.skill)} stroke={seriesColors[i]} strokeWidth={2} dot={false} connectNulls />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

export function DailyUsageArea({ data, dataKey, height = 220, color = 'var(--chart-1)' }: { data: Record<string, unknown>[]; dataKey: string; height?: number; color?: string }) {
  const rows = data.map((d) => ({ ...d, label: formatShortDate(String(d.date)) }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
        <XAxis dataKey="label" {...axis} minTickGap={20} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={color} fillOpacity={0.15} strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

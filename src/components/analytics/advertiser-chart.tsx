"use client";

import {
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type DailyMetric = {
  date: string;
  views: number;
  likes: number;
  clicks: number;
};

export type AdvertisementMetric = {
  id: string;
  title: string;
  status: string;
  views: number;
  likes: number;
  clicks: number;
};

const colors = {
  views: "#386B55",
  likes: "#E7A45B",
  clicks: "#777F79",
};

export function DailyMetricsChart({ data }: { data: DailyMetric[] }) {
  return (
    <div className="h-72 w-full" aria-label="Views, likes, and clicks over time">
      <ResponsiveContainer height="100%" width="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="#E9E8E1" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" axisLine={false} tick={{ fill: "#777F79", fontSize: 11 }} tickLine={false} tickFormatter={(value) => String(value).slice(5)} />
          <YAxis axisLine={false} tick={{ fill: "#777F79", fontSize: 11 }} tickLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{ border: "1px solid #E9E8E1", borderRadius: 12, boxShadow: "0 8px 24px rgba(32,37,34,.08)" }}
            labelFormatter={(label) => String(label)}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="views" stroke={colors.views} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="likes" stroke={colors.likes} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="clicks" stroke={colors.clicks} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdvertisementComparisonChart({ data }: { data: AdvertisementMetric[] }) {
  const chartData = data.slice(0, 8).map((item) => ({
    name: item.title.length > 18 ? `${item.title.slice(0, 18)}…` : item.title,
    views: item.views,
    likes: item.likes,
    clicks: item.clicks,
  }));

  return (
    <div className="h-72 w-full" aria-label="Advertisement comparison chart">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 24, left: -18 }}>
          <CartesianGrid stroke="#E9E8E1" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" axisLine={false} tick={{ fill: "#777F79", fontSize: 10 }} tickLine={false} interval={0} angle={-18} textAnchor="end" />
          <YAxis axisLine={false} tick={{ fill: "#777F79", fontSize: 11 }} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={{ border: "1px solid #E9E8E1", borderRadius: 12, boxShadow: "0 8px 24px rgba(32,37,34,.08)" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="views" fill={colors.views} radius={[4, 4, 0, 0]} />
          <Bar dataKey="likes" fill={colors.likes} radius={[4, 4, 0, 0]} />
          <Bar dataKey="clicks" fill={colors.clicks} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

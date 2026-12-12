import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from "recharts";

function ForecastChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#43d3a3" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#43d3a3" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid stroke="#263344" strokeDasharray="4 4" vertical={false} />

        <XAxis
          dataKey="label"
          stroke="#8293a5"
          tick={{ fontSize: 11 }}
          minTickGap={25}
        />

        <YAxis stroke="#8293a5" tick={{ fontSize: 11 }} />

        <Tooltip
          contentStyle={{
            background: "#142131",
            border: "1px solid #314557",
            borderRadius: 9,
            color: "#edf4f1"
          }}
          formatter={(value) => [value, "US AQI"]}
        />

        <ReferenceLine y={100} stroke="#e6b85b" strokeDasharray="4 4" />

        <Area
          type="monotone"
          dataKey="aqi"
          stroke="#43d3a3"
          strokeWidth={3}
          fill="url(#aqiGradient)"
          activeDot={{ r: 6 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default ForecastChart;

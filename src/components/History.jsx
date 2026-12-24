
import { useEffect, useState } from "react";
import { useCurrencyContext } from "../currency_context";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { getHistoricalRates } from "../services/CurrencyApi";

const timeframes = [
  { label: "1W", days: 7 },
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "1Y", days: 365 },
  { label: "5Y", days: 1826 },
];

function getDateString(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function StatCard({ label, value, color = "text-white" }) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-[#202022] bg-[#171719] px-4 py-4 sm:px-5">
      <p className="mb-3 font-mono text-xs tracking-[0.15em] text-[#A3A3A3]">
        {label}
      </p>
      <p className={`whitespace-nowrap font-mono text-lg ${color}`}>
        {value}
      </p>
    </div>
  );
}

export default function History() {
  const {baseCurrency, quoteCurrency} = useCurrencyContext();
  const [timeframe, setTimeframe] = useState("1M");
  const [chartData, setChartData] = useState([]);
  const [latestRate, setLatestRate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setChartData([]);
      setLatestRate(null);

      try {
        const selected = timeframes.find(
          (item) => item.label === timeframe
        );

        const endDate = new Date();
        const startDate = new Date(endDate);

        startDate.setDate(
          startDate.getDate() - selected.days
        );

        const [historyResponse, latestResponse] =
          await Promise.all([
            getHistoricalRates(
              baseCurrency,
              quoteCurrency,
              getDateString(startDate),
              getDateString(endDate)
            ),
            fetch(
              `https://api.frankfurter.dev/v2/rate/${encodeURIComponent(baseCurrency)}/${encodeURIComponent(quoteCurrency)}`
            ).then(async (response) => {
              if (!response.ok) {
                throw new Error("Unable to fetch latest rate.");
              }
              return response.json();
            }),
          ]);

        if (cancelled) return;

        setChartData(historyResponse);
        setLatestRate(Number(latestResponse.rate));
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Could not load exchange rates."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [timeframe, baseCurrency, quoteCurrency]);

  const firstRate = chartData[0]?.rate;
  const lastHistoricalRate =
    chartData[chartData.length - 1]?.rate;

  const change =
    firstRate != null && lastHistoricalRate != null
      ? lastHistoricalRate - firstRate
      : null;

  const percentChange =
    change != null && firstRate !== 0
      ? (change / firstRate) * 100
      : null;

  const formatRate = (value) =>
    Number(value).toLocaleString("en-US", {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    });

  const formatChange = (value) =>
    `${value > 0 ? "+" : ""}${formatRate(value)}`;

  return (
    <section className="w-full space-y-5 bg-[#0A0A0A] text-white">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="START"
            value={
              firstRate != null
                ? formatRate(firstRate)
                : "--"
            }
          />

          <StatCard
            label="LATEST"
            value={
              latestRate != null
                ? formatRate(latestRate)
                : "--"
            }
          />

          <StatCard
            label="CHANGE"
            value={
              change != null
                ? formatChange(change)
                : "--"
            }
            color={
              change == null
                ? "text-white"
                : change >= 0
                  ? "text-[#39D353]"
                  : "text-red-400"
            }
          />

          <StatCard
            label="% CHANGE"
            value={
              percentChange != null
                ? `${percentChange >= 0 ? "+" : ""}${percentChange.toFixed(2)}%`
                : "--"
            }
            color={
              percentChange == null
                ? "text-white"
                : percentChange >= 0
                  ? "text-[#39D353]"
                  : "text-red-400"
            }
          />
        </div>

        <div className="flex w-fit flex-wrap items-center gap-1 rounded-xl bg-[#171719] p-1">
          {timeframes.map((item) => (
            <button
              key={item.label}
              onClick={() => setTimeframe(item.label)}
              className={`rounded-lg px-3 py-3 font-mono text-[10px] transition sm:px-4 ${
                timeframe === item.label
                  ? "bg-[#292929] text-[#CEF739]"
                  : "text-[#A3A3A3] hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#292929] bg-[#171719] p-4 sm:p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-mono text-sm font-bold tracking-wider">
            {baseCurrency}/{quoteCurrency}
          </h3>

          <div className="font-mono text-[10px] tracking-wider text-[#A3A3A3] sm:text-xs">
            {latestRate != null
              ? formatRate(latestRate)
              : "--"}{" "}
            <span className="mx-2">•</span>
            {timeframe} VIEW
          </div>
        </div>

        {loading ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-[#A3A3A3]">
            Loading exchange rate history...
          </div>
        ) : error ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button
              onClick={() => setTimeframe(timeframe)}
              className="rounded-lg border border-[#353535] px-4 py-2 text-sm hover:bg-[#292929]"
            >
              Retry
            </button>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-[#A3A3A3]">
            No historical rates available for this period.
          </div>
        ) : (
          <>
            <div className="mb-3 text-xs text-[#A3A3A3]">
              Daily reference rates · {chartData[0].date} to{" "}
              {chartData[chartData.length - 1].date}
            </div>

            <div className="h-[260px] w-full sm:h-[310px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 5,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="limeGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#CEF739"
                        stopOpacity={0.55}
                      />
                      <stop
                        offset="95%"
                        stopColor="#CEF739"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#292929"
                    strokeDasharray="2 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#737373", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={30}
                    tickMargin={12}
                  />

                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fill: "#737373", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatRate}
                    width={65}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#111111",
                      border: "1px solid #292929",
                      borderRadius: "10px",
                      color: "#F5F5F5",
                      fontSize: "12px",
                    }}
                    labelStyle={{
                      color: "#A3A3A3",
                      marginBottom: 5,
                    }}
                    formatter={(value) => [
                      formatRate(value),
                      `${baseCurrency}/${quoteCurrency}`,
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="rate"
                    stroke="#CEF739"
                    strokeWidth={2}
                    fill="url(#limeGradient)"
                    dot={false}
                    activeDot={{
                      r: 4,
                      fill: "#CEF739",
                      stroke: "#171719",
                      strokeWidth: 2,
                    }}
                    isAnimationActive={true}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

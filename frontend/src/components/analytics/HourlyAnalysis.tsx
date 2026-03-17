"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import api from "@/lib/api";
import { Clock, TrendingUp, Activity, Sun, Moon } from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";

interface HourlyData {
  hourly_distribution: Array<{
    hour: number;
    hour_label: string;
    display_time: string;
    count: number;
  }>;
  peak_hour: {
    hour: number;
    hour_label: string;
    display_time: string;
    count: number;
  } | null;
  total_detections: number;
  average_per_hour: number;
}

export default function HourlyAnalysis() {
  const [hourlyData, setHourlyData] = useState<HourlyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHourlyData();
  }, []);

  const fetchHourlyData = async () => {
    try {
      const response = await api.get("/analytics/hourly-distribution");
      setHourlyData(response.data);
    } catch (error) {
      console.error("Failed to fetch hourly data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading hourly analysis...</div>
      </div>
    );
  }

  // Split data into day and night
  const dayData =
    hourlyData?.hourly_distribution.filter((h) => h.hour >= 6 && h.hour < 18) ||
    [];
  const nightData =
    hourlyData?.hourly_distribution.filter((h) => h.hour < 6 || h.hour >= 18) ||
    [];

  const hourlyTabs = [
    { value: 'line', label: 'Line' },
    { value: 'bar', label: 'Bar' },
    { value: 'area', label: 'Area' },
    { value: 'radar', label: 'Radar' },
    { value: 'comparison', label: 'Day/Night' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Summary Cards */}
      {hourlyData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Clock className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Total Detections</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">
                {hourlyData.total_detections}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Activity className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Avg Per Hour</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">
                {hourlyData.average_per_hour.toFixed(1)}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <TrendingUp className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Peak Hour</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg sm:text-xl font-bold truncate">
                {hourlyData.peak_hour
                  ? hourlyData.peak_hour.display_time
                  : "N/A"}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {hourlyData.peak_hour
                  ? `${hourlyData.peak_hour.count} detections`
                  : ""}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">
                Day vs Night
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row sm:space-x-2 space-y-1 sm:space-y-0">
                <Badge variant="outline" className="flex items-center justify-center sm:justify-start text-xs">
                  <Sun className="h-3 w-3 mr-1 flex-shrink-0" />
                  <span className="truncate">Day: {dayData.reduce((sum, h) => sum + h.count, 0)}</span>
                </Badge>
                <Badge variant="outline" className="flex items-center justify-center sm:justify-start text-xs">
                  <Moon className="h-3 w-3 mr-1 flex-shrink-0" />
                  <span className="truncate">Night: {nightData.reduce((sum, h) => sum + h.count, 0)}</span>
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Responsive Tabs Section */}
      <div className="overflow-hidden">
        <Tabs defaultValue="line" className="space-y-4">
          {/* Responsive Tabs Navigation */}
          <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <TabsList className="inline-flex min-w-max w-auto px-1">
              {hourlyTabs.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="
                    px-3 py-2 text-xs sm:text-sm
                    sm:px-4 md:text-sm
                    whitespace-nowrap
                    data-[state=active]:bg-primary
                    data-[state=active]:text-primary-foreground
                    transition-all duration-200
                  "
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Tab Contents */}
          <div className="overflow-x-auto">
            {/* Line Chart Tab */}
            <TabsContent value="line" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Hourly Detection Pattern</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Detection activity throughout the day
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {hourlyData?.hourly_distribution && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart 
                          data={hourlyData.hourly_distribution}
                          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="display_time" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <YAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              fontSize: '12px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                          <Legend 
                            wrapperStyle={{ fontSize: '12px' }}
                          />
                          <Line
                            type="monotone"
                            dataKey="count"
                            stroke="#8884d8"
                            strokeWidth={2}
                            dot={{ r: 3 }}
                            activeDot={{ r: 5 }}
                            name="Detections"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Bar Chart Tab */}
            <TabsContent value="bar" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Hourly Distribution Bar Chart</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Detection counts by hour
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {hourlyData?.hourly_distribution && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={hourlyData.hourly_distribution}
                          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="hour_label" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <YAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              fontSize: '12px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                          <Bar
                            dataKey="count"
                            fill="#00C49F"
                            name="Detection Count"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Area Chart Tab */}
            <TabsContent value="area" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Hourly Activity Area Chart</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Cumulative detection activity
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {hourlyData?.hourly_distribution && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart 
                          data={hourlyData.hourly_distribution}
                          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="hour_label" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <YAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              fontSize: '12px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="count"
                            stroke="#FF8042"
                            fill="#FF8042"
                            fillOpacity={0.3}
                            name="Detections"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Radar Chart Tab */}
            <TabsContent value="radar" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Hourly Pattern Radar Chart</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Circular view of hourly activity
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {hourlyData?.hourly_distribution && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart
                          cx="50%"
                          cy="50%"
                          outerRadius="70%"
                          data={hourlyData.hourly_distribution}
                        >
                          <PolarGrid stroke="#e5e7eb" />
                          <PolarAngleAxis 
                            dataKey="hour_label" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <PolarRadiusAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Radar
                            name="Detections"
                            dataKey="count"
                            stroke="#8884d8"
                            strokeWidth={2}
                            fill="#8884d8"
                            fillOpacity={0.6}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              fontSize: '12px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                          <Legend 
                            wrapperStyle={{ fontSize: '12px' }}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Comparison Tab */}
            <TabsContent value="comparison" className="space-y-4 animate-in fade-in-50">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl flex items-center">
                      <Sun className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span>Day Time Activity (6AM - 6PM)</span>
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Total: {dayData.reduce((sum, h) => sum + h.count, 0)} detections
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 sm:h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={dayData}
                          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="hour_label" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <YAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              fontSize: '12px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                          <Bar
                            dataKey="count"
                            fill="#FFBB28"
                            name="Day Detections"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl flex items-center">
                      <Moon className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span>Night Time Activity (6PM - 6AM)</span>
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Total: {nightData.reduce((sum, h) => sum + h.count, 0)} detections
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 sm:h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={nightData}
                          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="hour_label" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <YAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              fontSize: '12px',
                              borderRadius: '6px',
                              border: '1px solid #e5e7eb'
                            }}
                          />
                          <Bar
                            dataKey="count"
                            fill="#8884d8"
                            name="Night Detections"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Insights Section */}
      {hourlyData && (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg sm:text-xl">Hourly Insights</CardTitle>
            <CardDescription className="text-sm sm:text-base">
              Key observations from hourly data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="font-semibold text-sm sm:text-base">Peak Hours</h4>
                <ul className="space-y-1 text-xs sm:text-sm">
                  {hourlyData.hourly_distribution
                    ? [...hourlyData.hourly_distribution]
                        .sort((a, b) => b.count - a.count)
                        .slice(0, 3)
                        .map((hour, index) => (
                          <li key={index} className="flex justify-between">
                            <span className="text-muted-foreground truncate pr-2">
                              Hour {hour.hour}:00
                            </span>
                            <span className="font-medium">
                              {hour.count} objects
                            </span>
                          </li>
                        ))
                    : null}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-sm sm:text-base">Quiet Hours</h4>
                <ul className="space-y-1 text-xs sm:text-sm">
                  {hourlyData.hourly_distribution
                    ? [...hourlyData.hourly_distribution]
                        .sort((a, b) => a.count - b.count)
                        .slice(0, 3)
                        .map((hour, index) => (
                          <li key={index} className="flex justify-between">
                            <span className="truncate pr-2">{hour.display_time}</span>
                            <Badge variant="outline" className="text-xs flex-shrink-0">
                              {hour.count} detections
                            </Badge>
                          </li>
                        ))
                    : null}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
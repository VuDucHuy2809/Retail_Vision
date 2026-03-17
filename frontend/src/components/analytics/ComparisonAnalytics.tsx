"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import api from "@/lib/api";
import {
  Search,
  TrendingUp,
  TrendingDown,
  Target,
  BarChart3,
  PieChart,
  Loader2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
} from "recharts";

interface ComparisonData {
  detection_id: number;
  detection_name: string;
  comparison: {
    object_count: {
      current: number;
      average: number;
      difference: number;
      percentage_change: number;
    };
    confidence: {
      current: number;
      average: number;
      difference: number;
      percentage_change: number;
    };
    status: string;
    class_distribution: {
      detection: Record<string, number>;
      average: Record<string, number>;
    };
  };
  insights: string[];
}

interface DetectionOption {
  id: number;
  name: string;
  created_at: string;
  object_count: number;
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];

export default function ComparisonAnalytics() {
  const [detectionId, setDetectionId] = useState<string>("");
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(
    null
  );
  const [detectionOptions, setDetectionOptions] = useState<DetectionOption[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    fetchRecentDetections();
  }, []);

  const fetchRecentDetections = async () => {
    try {
      setSearchLoading(true);
      const response = await api.get("/detections?limit=20");
      if (response.data && Array.isArray(response.data)) {
        const options = response.data.map((detection: any) => ({
          id: detection.id,
          name: detection.name || `Detection ${detection.id}`,
          created_at: detection.created_at,
          object_count: detection.total_objects || 0,
        }));
        setDetectionOptions(options);
      }
    } catch (error) {
      console.error("Failed to fetch detections:", error);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleCompare = async () => {
    if (!detectionId) return;

    try {
      setLoading(true);
      const response = await api.get(`/analytics/comparison/${detectionId}`);
      setComparisonData(response.data);
    } catch (error) {
      console.error("Failed to fetch comparison:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChange = (value: string) => {
    setDetectionId(value);
  };

  // Prepare data for charts
  const comparisonChartData = comparisonData
    ? [
        {
          name: "Object Count",
          current: comparisonData.comparison.object_count.current,
          average: comparisonData.comparison.object_count.average,
        },
        {
          name: "Avg Confidence",
          current: comparisonData.comparison.confidence.current * 100,
          average: comparisonData.comparison.confidence.average * 100,
        },
      ]
    : [];

  const classDistributionData = comparisonData
    ? Object.entries(comparisonData.comparison.class_distribution.detection)
        .map(([className, count]) => ({
          name: className,
          detection: count,
          average:
            comparisonData.comparison.class_distribution.average[className] ||
            0,
        }))
        .slice(0, 8)
    : [];

  const comparisonTabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'distribution', label: 'Distribution' },
    { value: 'insights', label: 'Insights' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Search Section */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg sm:text-xl">Compare Detection</CardTitle>
          <CardDescription className="text-sm sm:text-base">
            Compare a specific detection with your average statistics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
              <div className="space-y-2">
                <Label htmlFor="detectionId" className="text-sm">Detection ID</Label>
                <Input
                  id="detectionId"
                  placeholder="Enter detection ID"
                  value={detectionId}
                  onChange={(e) => setDetectionId(e.target.value)}
                  className="w-full text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="detectionSelect" className="text-sm">
                  Or select recent detection
                </Label>
                <Select
                  value={detectionId}
                  onValueChange={handleSelectChange}
                  disabled={searchLoading}
                >
                  <SelectTrigger className="w-full text-sm">
                    <SelectValue placeholder="Select a detection" />
                  </SelectTrigger>
                  <SelectContent>
                    {detectionOptions.map((option) => (
                      <SelectItem 
                        key={option.id} 
                        value={option.id.toString()}
                        className="truncate"
                      >
                        <div className="flex flex-col">
                          <span className="font-medium truncate">
                            {option.name.length > 30 
                              ? `${option.name.substring(0, 30)}...` 
                              : option.name}
                          </span>
                          <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
                            <span>ID: {option.id}</span>
                            <span>{option.object_count} objects</span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  onClick={handleCompare}
                  disabled={!detectionId || loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  {loading ? "Comparing..." : "Compare"}
                </Button>
              </div>
            </div>

            {searchLoading && (
              <div className="text-sm text-muted-foreground flex items-center">
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                Loading recent detections...
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results Section */}
      {comparisonData && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium truncate">Detection</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base sm:text-lg font-bold truncate" title={comparisonData.detection_name}>
                  {comparisonData.detection_name.length > 20
                    ? `${comparisonData.detection_name.substring(0, 20)}...`
                    : comparisonData.detection_name}
                </div>
                <div className="text-xs sm:text-sm text-muted-foreground truncate">
                  ID: {comparisonData.detection_id}
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium truncate">
                  Object Count
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold">
                  {comparisonData.comparison.object_count.current}
                </div>
                <div
                  className={`text-xs sm:text-sm flex items-center ${
                    comparisonData.comparison.object_count.difference >= 0
                      ? "text-green-500"
                      : "text-red-500"
                  }`}
                >
                  {comparisonData.comparison.object_count.difference >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1 flex-shrink-0" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1 flex-shrink-0" />
                  )}
                  <span className="truncate">
                    {comparisonData.comparison.object_count.difference >= 0
                      ? "+"
                      : ""}
                    {comparisonData.comparison.object_count.difference} from avg
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium truncate">
                  Avg Confidence
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold">
                  {(comparisonData.comparison.confidence.current * 100).toFixed(1)}%
                </div>
                <div
                  className={`text-xs sm:text-sm flex items-center ${
                    comparisonData.comparison.confidence.difference >= 0
                      ? "text-green-500"
                      : "text-red-500"
                  }`}
                >
                  {comparisonData.comparison.confidence.difference >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1 flex-shrink-0" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1 flex-shrink-0" />
                  )}
                  <span className="truncate">
                    {comparisonData.comparison.confidence.difference >= 0
                      ? "+"
                      : ""}
                    {(
                      comparisonData.comparison.confidence.difference * 100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium truncate">Status</CardTitle>
              </CardHeader>
              <CardContent>
                <Badge
                  variant={
                    comparisonData.comparison.status === "above_average"
                      ? "default"
                      : "secondary"
                  }
                  className={`
                    ${comparisonData.comparison.status === "above_average"
                      ? "bg-green-500 hover:bg-green-600"
                      : "bg-yellow-500 hover:bg-yellow-600"
                    }
                    text-xs
                  `}
                >
                  {comparisonData.comparison.status === "above_average"
                    ? "Above Avg"
                    : "Below Avg"}
                </Badge>
                <div className="text-xs text-muted-foreground mt-2 truncate">
                  Compared to historical data
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Responsive Charts Section */}
          <div className="overflow-hidden">
            <Tabs defaultValue="overview" className="space-y-4">
              {/* Responsive Tabs Navigation */}
              <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                <TabsList className="inline-flex min-w-max w-auto px-1">
                  {comparisonTabs.map((tab) => (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="
                        px-3 py-2 text-sm
                        sm:px-4 sm:text-sm
                        md:text-base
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
                {/* Overview Tab */}
                <TabsContent value="overview" className="space-y-4 animate-in fade-in-50">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Comparison Bar Chart */}
                    <Card>
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg sm:text-xl">Comparison with Average</CardTitle>
                        <CardDescription className="text-sm sm:text-base">
                          Current detection vs historical average
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64 sm:h-72 md:h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart 
                              data={comparisonChartData}
                              margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                              <XAxis 
                                dataKey="name" 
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
                                formatter={(value) => [value, "Value"]}
                              />
                              <Legend 
                                wrapperStyle={{ fontSize: '12px' }}
                              />
                              <Bar
                                dataKey="current"
                                name="Current Detection"
                                fill="#0088FE"
                                radius={[4, 4, 0, 0]}
                              />
                              <Bar
                                dataKey="average"
                                name="Historical Average"
                                fill="#00C49F"
                                radius={[4, 4, 0, 0]}
                              />
                              <Line
                                type="monotone"
                                dataKey="current"
                                stroke="#0088FE"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                              />
                              <Line
                                type="monotone"
                                dataKey="average"
                                stroke="#00C49F"
                                strokeWidth={2}
                                strokeDasharray="5 5"
                                dot={{ r: 3 }}
                              />
                            </ComposedChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Performance Metrics */}
                    <Card>
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg sm:text-xl">Performance Metrics</CardTitle>
                        <CardDescription className="text-sm sm:text-base">
                          Detailed comparison metrics
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4 sm:space-y-6">
                          {/* Object Count Analysis */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-sm font-medium truncate">
                                Object Count
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {comparisonData.comparison.object_count
                                  .percentage_change >= 0
                                  ? "+"
                                  : ""}
                                {comparisonData.comparison.object_count.percentage_change.toFixed(1)}%
                              </Badge>
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-muted-foreground truncate">
                                  Current
                                </span>
                                <span className="font-medium">
                                  {comparisonData.comparison.object_count.current}
                                </span>
                              </div>
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-muted-foreground truncate">
                                  Average
                                </span>
                                <span className="font-medium">
                                  {comparisonData.comparison.object_count.average}
                                </span>
                              </div>
                            </div>
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  comparisonData.comparison.object_count.difference >= 0
                                    ? "bg-green-500"
                                    : "bg-red-500"
                                }`}
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (Math.abs(
                                      comparisonData.comparison.object_count.difference
                                    ) / comparisonData.comparison.object_count.average) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* Confidence Analysis */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-sm font-medium truncate">
                                Confidence Score
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {comparisonData.comparison.confidence.difference >= 0 ? "+" : ""}
                                {(comparisonData.comparison.confidence.difference * 100).toFixed(1)}%
                              </Badge>
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-muted-foreground truncate">
                                  Current
                                </span>
                                <span className="font-medium">
                                  {(comparisonData.comparison.confidence.current * 100).toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex justify-between text-xs sm:text-sm">
                                <span className="text-muted-foreground truncate">
                                  Average
                                </span>
                                <span className="font-medium">
                                  {(comparisonData.comparison.confidence.average * 100).toFixed(1)}%
                                </span>
                              </div>
                            </div>
                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  comparisonData.comparison.confidence.difference >= 0
                                    ? "bg-green-500"
                                    : "bg-red-500"
                                }`}
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (Math.abs(
                                      comparisonData.comparison.confidence.difference
                                    ) / comparisonData.comparison.confidence.average) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* Status Summary */}
                          <div className="pt-4 border-t">
                            <div className="flex items-center space-x-2">
                              {comparisonData.comparison.status === "above_average" ? (
                                <>
                                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 flex-shrink-0" />
                                  <span className="text-sm font-medium truncate">
                                    Above Average Performance
                                  </span>
                                </>
                              ) : (
                                <>
                                  <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500 flex-shrink-0" />
                                  <span className="text-sm font-medium truncate">
                                    Below Average Performance
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                              This detection is performing{" "}
                              {comparisonData.comparison.status === "above_average"
                                ? "better than"
                                : "worse than"}{" "}
                              your historical average
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* Distribution Tab */}
                <TabsContent value="distribution" className="space-y-4 animate-in fade-in-50">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Pie Chart for Detection */}
                    <Card>
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg sm:text-xl">Current Detection Classes</CardTitle>
                        <CardDescription className="text-sm sm:text-base">
                          Distribution of detected objects in this detection
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64 sm:h-72 md:h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                              <Pie
                                data={Object.entries(
                                  comparisonData.comparison.class_distribution.detection
                                )
                                  .map(([name, value]) => ({ name, value }))
                                  .slice(0, 5)}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) =>
                                  `${name}: ${(Number(percent) * 100).toFixed(0)}%`
                                }
                                outerRadius={70}
                                innerRadius={30}
                                paddingAngle={2}
                                dataKey="value"
                              >
                                {Object.entries(
                                  comparisonData.comparison.class_distribution.detection
                                )
                                  .slice(0, 5)
                                  .map((_, index) => (
                                    <Cell
                                      key={`cell-${index}`}
                                      fill={COLORS[index % COLORS.length]}
                                      stroke="#ffffff"
                                      strokeWidth={2}
                                    />
                                  ))}
                              </Pie>
                              <Tooltip 
                                contentStyle={{ 
                                  fontSize: '12px',
                                  borderRadius: '6px',
                                  border: '1px solid #e5e7eb'
                                }}
                                formatter={(value) => [value, "Count"]}
                              />
                              <Legend 
                                wrapperStyle={{ fontSize: '12px' }}
                              />
                            </RechartsPieChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Bar Chart Comparison */}
                    <Card>
                      <CardHeader className="pb-4">
                        <CardTitle className="text-lg sm:text-xl">Class Distribution Comparison</CardTitle>
                        <CardDescription className="text-sm sm:text-base">
                          Current detection vs average distribution
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-64 sm:h-72 md:h-80">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                              data={classDistributionData}
                              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                              <XAxis
                                dataKey="name"
                                angle={-45}
                                textAnchor="end"
                                height={60}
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
                              <Bar
                                dataKey="detection"
                                name="Current Detection"
                                fill="#0088FE"
                                radius={[4, 4, 0, 0]}
                              />
                              <Bar
                                dataKey="average"
                                name="Historical Average"
                                fill="#00C49F"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Detailed Class Table */}
                  <Card>
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg sm:text-xl">Detailed Class Statistics</CardTitle>
                      <CardDescription className="text-sm sm:text-base">
                        Complete breakdown by object class
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-max">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left py-3 px-2 sm:px-4 text-xs sm:text-sm">Class</th>
                              <th className="text-left py-3 px-2 sm:px-4 text-xs sm:text-sm">Current</th>
                              <th className="text-left py-3 px-2 sm:px-4 text-xs sm:text-sm">Average</th>
                              <th className="text-left py-3 px-2 sm:px-4 text-xs sm:text-sm">Diff</th>
                              <th className="text-left py-3 px-2 sm:px-4 text-xs sm:text-sm">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(
                              comparisonData.comparison.class_distribution.detection
                            )
                              .sort(([a], [b]) => a.localeCompare(b))
                              .map(([className, currentCount]) => {
                                const averageCount =
                                  comparisonData.comparison.class_distribution.average[className] || 0;
                                const difference = currentCount - averageCount;
                                const status = difference >= 0 ? "above" : "below";

                                return (
                                  <tr
                                    key={className}
                                    className="border-b hover:bg-gray-50"
                                  >
                                    <td className="py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium truncate max-w-[100px]">
                                      {className}
                                    </td>
                                    <td className="py-3 px-2 sm:px-4 text-xs sm:text-sm">{currentCount}</td>
                                    <td className="py-3 px-2 sm:px-4 text-xs sm:text-sm">
                                      {averageCount.toFixed(1)}
                                    </td>
                                    <td className="py-3 px-2 sm:px-4 text-xs sm:text-sm">
                                      <span
                                        className={
                                          difference >= 0
                                            ? "text-green-500"
                                            : "text-red-500"
                                        }
                                      >
                                        {difference >= 0 ? "+" : ""}
                                        {difference.toFixed(1)}
                                      </span>
                                    </td>
                                    <td className="py-3 px-2 sm:px-4 text-xs sm:text-sm">
                                      <Badge
                                        variant="outline"
                                        className={`
                                          ${status === "above"
                                            ? "bg-green-50 text-green-700 border-green-200"
                                            : "bg-red-50 text-red-700 border-red-200"
                                          }
                                          text-xs
                                        `}
                                      >
                                        {status} avg
                                      </Badge>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Insights Tab */}
                <TabsContent value="insights" className="space-y-4 animate-in fade-in-50">
                  <Card>
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg sm:text-xl">AI-Powered Insights</CardTitle>
                      <CardDescription className="text-sm sm:text-base">
                        Key findings and recommendations based on this comparison
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {comparisonData.insights.map((insight, index) => (
                          <div
                            key={index}
                            className="flex items-start space-x-3 p-3 sm:p-4 bg-gray-50 rounded-lg"
                          >
                            <Target className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-xs sm:text-sm">{insight}</p>
                            </div>
                          </div>
                        ))}

                        {/* Recommendations */}
                        <div className="mt-4 p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-100">
                          <h4 className="font-semibold text-blue-700 mb-2 text-sm sm:text-base">
                            Recommendations
                          </h4>
                          <ul className="space-y-2 text-xs sm:text-sm text-blue-600">
                            {comparisonData.comparison.object_count.difference < 0 && (
                              <li className="flex items-start space-x-2">
                                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0" />
                                <span>
                                  Consider reviewing your image quality or lighting conditions for better object detection
                                </span>
                              </li>
                            )}
                            {comparisonData.comparison.confidence.difference < 0 && (
                              <li className="flex items-start space-x-2">
                                <Target className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0" />
                                <span>
                                  Model may need retraining or fine-tuning for current environmental conditions
                                </span>
                              </li>
                            )}
                            {Object.entries(
                              comparisonData.comparison.class_distribution.detection
                            ).some(([className, count]) => {
                              const average =
                                comparisonData.comparison.class_distribution.average[className] || 0;
                              return Math.abs(count - average) / average > 0.5;
                            }) && (
                              <li className="flex items-start space-x-2">
                                <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0" />
                                <span>
                                  Significant class distribution changes detected. Consider updating your model thresholds
                                </span>
                              </li>
                            )}
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </>
      )}

      {/* Empty State */}
      {!comparisonData && !loading && (
        <Card>
          <CardContent className="py-8 sm:py-12">
            <div className="text-center space-y-4">
              <BarChart3 className="h-8 w-8 sm:h-12 sm:w-12 mx-auto text-gray-300" />
              <div>
                <h3 className="text-base sm:text-lg font-semibold">No Comparison Data</h3>
                <p className="text-gray-500 text-xs sm:text-sm max-w-md mx-auto">
                  Enter a detection ID or select from recent detections to compare with historical averages
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="py-8 sm:py-12">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
              <p className="text-gray-500 text-sm">Analyzing detection data...</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
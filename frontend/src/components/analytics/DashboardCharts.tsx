'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Download, TrendingUp, TrendingDown, BarChart3, PieChart, Calendar } from 'lucide-react'
import api from '@/lib/api'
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
  AreaChart,
  Area
} from 'recharts'

interface AnalyticsData {
  summary: {
    total_detections: number
    total_objects: number
    total_products: number
    average_objects_per_detection: number
    detections_last_7_days: number
    detection_growth: string
  }
  top_classes: Array<{ name: string; value: number }>
  top_brands: Array<{ name: string; value: number }>
}

interface DailyStats {
  period: {
    start: string
    end: string
    days: number
  }
  totals: {
    detections: number
    objects: number
    average_daily_detections: number
    average_daily_objects: number
  }
  chart_data: Array<{
    date: string
    day: string
    detections: number
    objects: number
  }>
  trend: string
}

export default function DashboardCharts() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('30')

  useEffect(() => {
    fetchAnalyticsData()
    fetchDailyStats(parseInt(timeRange))
  }, [timeRange])

  const fetchAnalyticsData = async () => {
    try {
      const response = await api.get('/analytics/overview')
      setAnalyticsData(response.data)
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    }
  }

  const fetchDailyStats = async (days: number) => {
    try {
      const response = await api.get(`/analytics/daily-stats?days=${days}`)
      setDailyStats(response.data)
    } catch (error) {
      console.error('Failed to fetch daily stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading analytics...</div>
      </div>
    )
  }

  const chartTabs = [
    { value: 'activity', label: 'Activity' },
    { value: 'distribution', label: 'Distribution' },
    { value: 'brands', label: 'Brands' },
    { value: 'export', label: 'Export' },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Summary Cards */}
      {analyticsData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <BarChart3 className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Total Detections</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analyticsData.summary.total_detections}</div>
              <div className="text-xs text-muted-foreground truncate">
                {analyticsData.summary.detections_last_7_days} in last 7 days
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <PieChart className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Objects Detected</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analyticsData.summary.total_objects}</div>
              <div className="text-xs text-muted-foreground truncate">
                Avg {analyticsData.summary.average_objects_per_detection} per detection
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">Products Analyzed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analyticsData.summary.total_products}</div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">Weekly Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analyticsData.summary.detections_last_7_days}</div>
              <div className="flex items-center text-xs">
                {analyticsData.summary.detection_growth === 'positive' ? (
                  <TrendingUp className="h-3 w-3 text-green-500 mr-1 flex-shrink-0" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-500 mr-1 flex-shrink-0" />
                )}
                <span className={analyticsData.summary.detection_growth === 'positive' ? 'text-green-500' : 'text-red-500'}>
                  {analyticsData.summary.detection_growth === 'positive' ? '+12%' : '-5%'}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Time Range</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <select
                className="w-full text-sm border rounded p-1.5 bg-background"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Responsive Charts Section */}
      <div className="overflow-hidden">
        <Tabs defaultValue="activity" className="space-y-4">
          {/* Responsive Tabs Navigation */}
          <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <TabsList className="inline-flex min-w-max w-auto px-1">
              {chartTabs.map((tab) => (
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
            {/* Activity Tab */}
            <TabsContent value="activity" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Detection Activity Over Time</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Daily detection and object counts for the selected period
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {dailyStats && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dailyStats.chart_data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="day" 
                            fontSize={12}
                            tick={{ fill: '#6b7280' }}
                          />
                          <YAxis 
                            fontSize={12}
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
                          <Area
                            type="monotone"
                            dataKey="detections"
                            stackId="1"
                            stroke="#8884d8"
                            fill="#8884d8"
                            fillOpacity={0.6}
                            name="Detections"
                          />
                          <Area
                            type="monotone"
                            dataKey="objects"
                            stackId="2"
                            stroke="#82ca9d"
                            fill="#82ca9d"
                            fillOpacity={0.6}
                            name="Objects"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Distribution Tab */}
            <TabsContent value="distribution" className="space-y-4 animate-in fade-in-50">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl">Top Object Classes</CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Most frequently detected object classes
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analyticsData?.top_classes && (
                      <div className="h-64 sm:h-72 md:h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart 
                            data={analyticsData.top_classes.slice(0, 8)}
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
                            <Bar 
                              dataKey="value" 
                              fill="#8884d8" 
                              name="Count"
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl">Object Class Distribution</CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Percentage distribution of object classes
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analyticsData?.top_classes && (
                      <div className="h-64 sm:h-72 md:h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={analyticsData.top_classes}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percent }) => 
                                `${name}: ${(Number(percent) * 100).toFixed(0)}%`
                              }
                              outerRadius={80}
                              innerRadius={40}
                              paddingAngle={2}
                              dataKey="value"
                            >
                              {analyticsData.top_classes.map((entry, index) => (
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
                              formatter={(value) => [value, 'Count']}
                            />
                            <Legend 
                              wrapperStyle={{ fontSize: '12px' }}
                            />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Brands Tab */}
            <TabsContent value="brands" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Brand Distribution</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Most frequently detected brands
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {analyticsData?.top_brands && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={analyticsData.top_brands}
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
                          <Bar 
                            dataKey="value" 
                            fill="#00C49F" 
                            name="Brand Count"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Export Tab */}
            <TabsContent value="export" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Export Analytics Data</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Download your analytics data for offline analysis
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button 
                        onClick={() => handleExport('json')}
                        className="flex-1 justify-center sm:justify-start"
                      >
                        <Download className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span className="truncate">Export as JSON</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => handleExport('csv')}
                        className="flex-1 justify-center sm:justify-start"
                      >
                        <Download className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span className="truncate">Export as CSV</span>
                      </Button>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-2">
                      <p>• JSON format includes all detailed data including object positions and confidence scores.</p>
                      <p>• CSV format provides a simplified tabular view suitable for spreadsheets.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  )

  async function handleExport(format: string) {
    try {
      const response = await api.get(`/analytics/export?format=${format}`)
      const blob = new Blob([format === 'csv' ? response.data.data : JSON.stringify(response.data.data, null, 2)], {
        type: format === 'csv' ? 'text/csv' : 'application/json'
      })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = response.data.filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Export failed:', error)
    }
  }
}
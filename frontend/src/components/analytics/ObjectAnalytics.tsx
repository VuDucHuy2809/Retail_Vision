'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts'

interface ObjectAnalysis {
  object_distribution: Array<{ name: string; value: number }>
  confidence_distribution: Array<{ name: string; value: number }>
  recent_trends: Array<{ date: string; class: string; count: number }>
  insights: {
    total_objects: number
    average_confidence: number
    average_size: number
    max_size: number
    min_size: number
    most_common_class: string
    high_confidence_ratio: number
  }
  total_objects_analyzed: number
}

export default function ObjectAnalytics() {
  const [objectData, setObjectData] = useState<ObjectAnalysis | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchObjectAnalysis()
  }, [])

  const fetchObjectAnalysis = async () => {
    try {
      const response = await api.get('/analytics/object-analysis')
      setObjectData(response.data)
    } catch (error) {
      console.error('Failed to fetch object analysis:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading object analysis...</div>
      </div>
    )
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

  const objectTabs = [
    { value: 'distribution', label: 'Distribution' },
    { value: 'confidence', label: 'Confidence' },
    { value: 'trends', label: 'Trends' },
    { value: 'radar', label: 'Radar' },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Insights Cards */}
      {objectData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">Total Objects</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{objectData.insights.total_objects}</div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">Avg Confidence</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(objectData.insights.average_confidence * 100).toFixed(1)}%
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">High Confidence</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{objectData.insights.high_confidence_ratio}%</div>
              <div className="text-xs text-muted-foreground truncate">&gt; 80% confidence</div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">Most Common</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold truncate" title={objectData.insights.most_common_class}>
                {objectData.insights.most_common_class}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Responsive Tabs Section */}
      <div className="overflow-hidden">
        <Tabs defaultValue="distribution" className="space-y-4">
          {/* Responsive Tabs Navigation */}
          <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <TabsList className="inline-flex min-w-max w-auto px-1">
              {objectTabs.map((tab) => (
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
            {/* Distribution Tab */}
            <TabsContent value="distribution" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Object Class Distribution</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Distribution of detected object classes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {objectData?.object_distribution && (
                    <div className="h-64 sm:h-72 md:h-96">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={objectData.object_distribution}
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
                            name="Object Count"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Confidence Tab */}
            <TabsContent value="confidence" className="space-y-4 animate-in fade-in-50">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl">Confidence Distribution</CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Distribution of object confidence levels
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {objectData?.confidence_distribution && (
                      <div className="h-64 sm:h-72 md:h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={objectData.confidence_distribution}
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
                              {objectData.confidence_distribution.map((entry, index) => (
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

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl">Confidence Insights</CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Detailed confidence analysis
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {objectData?.confidence_distribution && (
                      <div className="space-y-3">
                        {objectData.confidence_distribution.map((item, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm truncate pr-2">{item.name}</span>
                            <div className="flex items-center space-x-2 min-w-0">
                              <Badge variant="outline" className="flex-shrink-0">
                                {item.value}
                              </Badge>
                              <div className="w-24 sm:w-32 bg-secondary rounded-full h-2 flex-shrink-0">
                                <div
                                  className="bg-primary h-2 rounded-full"
                                  style={{
                                    width: `${(item.value / objectData.total_objects_analyzed) * 100}%`
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Trends Tab */}
            <TabsContent value="trends" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Recent Object Trends</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Object detection trends over the last 7 days
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {objectData?.recent_trends && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart 
                          data={objectData.recent_trends}
                          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="date" 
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
                            activeDot={{ r: 6 }}
                            name="Object Count"
                            dot={{ r: 3 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Radar Tab */}
            <TabsContent value="radar" className="space-y-4 animate-in fade-in-50">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">Object Analysis Radar</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Multi-dimensional view of object characteristics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {objectData?.object_distribution && objectData.object_distribution.length > 0 && (
                    <div className="h-64 sm:h-72 md:h-96">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart
                          cx="50%"
                          cy="50%"
                          outerRadius="70%"
                          data={objectData.object_distribution.slice(0, 8)}
                        >
                          <PolarGrid stroke="#e5e7eb" />
                          <PolarAngleAxis 
                            dataKey="name" 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <PolarRadiusAxis 
                            fontSize={10}
                            tick={{ fill: '#6b7280' }}
                          />
                          <Radar
                            name="Object Count"
                            dataKey="value"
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
          </div>
        </Tabs>
      </div>
    </div>
  )
}
'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import DashboardCharts from '@/components/analytics/DashboardCharts'
import ObjectAnalytics from '@/components/analytics/ObjectAnalytics'
import ProductAnalytics from '@/components/analytics/ProductAnalytics'
import HourlyAnalysis from '@/components/analytics/HourlyAnalysis'
import ComparisonAnalytics from '@/components/analytics/ComparisonAnalytics'

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Dashboard</h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Detailed insights and visualizations of your detection data
        </p>
      </div>

      {/* Responsive Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
        {/* Mobile: Horizontal scroll, Desktop: Grid */}
        <div className="overflow-x-auto pb-2 scrollbar-hide scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
          <TabsList className="inline-flex min-w-max w-auto">
            <TabsTrigger 
              value="overview"
              className="
                px-3 py-2 text-sm sm:px-4 sm:text-base
                data-[state=active]:bg-primary
                data-[state=active]:text-primary-foreground
              "
            >
              Overview
            </TabsTrigger>
            <TabsTrigger 
              value="objects"
              className="
                px-3 py-2 text-sm sm:px-4 sm:text-base
                data-[state=active]:bg-primary
                data-[state=active]:text-primary-foreground
              "
            >
              Objects
            </TabsTrigger>
            <TabsTrigger 
              value="products"
              className="
                px-3 py-2 text-sm sm:px-4 sm:text-base
                data-[state=active]:bg-primary
                data-[state=active]:text-primary-foreground
              "
            >
              Products
            </TabsTrigger>
            <TabsTrigger 
              value="hourly"
              className="
                px-3 py-2 text-sm sm:px-4 sm:text-base
                data-[state=active]:bg-primary
                data-[state=active]:text-primary-foreground
              "
            >
              Hourly
            </TabsTrigger>
            <TabsTrigger 
              value="comparison"
              className="
                px-3 py-2 text-sm sm:px-4 sm:text-base
                data-[state=active]:bg-primary
                data-[state=active]:text-primary-foreground
              "
            >
              Compare
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab Contents */}
        <TabsContent value="overview" className="space-y-4">
          <DashboardCharts />
        </TabsContent>

        <TabsContent value="objects" className="space-y-4">
          <ObjectAnalytics />
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <ProductAnalytics />
        </TabsContent>

        <TabsContent value="hourly" className="space-y-4">
          <HourlyAnalysis />
        </TabsContent>

        <TabsContent value="comparison" className="space-y-4">
          <ComparisonAnalytics />
        </TabsContent>
      </Tabs>
    </div>
  )
}
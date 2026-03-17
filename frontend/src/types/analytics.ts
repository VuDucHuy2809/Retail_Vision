export interface AnalyticsOverview {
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
  timestamp: string
}

export interface DailyStats {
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

export interface ObjectAnalysis {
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

export interface ProductInsights {
  brand_distribution: Array<{ name: string; value: number }>
  shelf_distribution: Array<{ name: string; value: number }>
  position_distribution: Array<{ name: string; value: number }>
  stock_distribution: Array<{ name: string; value: number }>
  product_metrics: {
    total_products: number
    unique_products: number
    average_quantity: number
    most_common_brand: string | null
    most_stocked_shelf: string | null
    total_brands: number
  }
  total_products_analyzed: number
}

export interface ComparisonData {
  detection_id: number
  detection_name: string
  comparison: {
    object_count: {
      current: number
      average: number
      difference: number
      percentage_change: number
    }
    confidence: {
      current: number
      average: number
      difference: number
      percentage_change: number
    }
    status: string
    class_distribution: {
      detection: Record<string, number>
      average: Record<string, number>
    }
  }
  insights: string[]
}
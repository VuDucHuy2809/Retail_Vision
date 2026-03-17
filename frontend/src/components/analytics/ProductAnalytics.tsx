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
import { Package, Layers, TrendingUp, BarChart3, Grid3X3 } from "lucide-react";
import {
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Treemap,
} from "recharts";

interface ProductInsights {
  brand_distribution: Array<{ name: string; value: number }>;
  shelf_distribution: Array<{ name: string; value: number }>;
  position_distribution: Array<{ name: string; value: number }>;
  stock_distribution: Array<{ name: string; value: number }>;
  product_metrics: {
    total_products: number;
    unique_products: number;
    average_quantity: number;
    most_common_brand: string | null;
    most_stocked_shelf: string | null;
    total_brands: number;
  };
  total_products_analyzed: number;
}

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8",
  "#82CA9D",
];

export default function ProductAnalytics() {
  const [productData, setProductData] = useState<ProductInsights | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProductInsights();
  }, []);

  const fetchProductInsights = async () => {
    try {
      const response = await api.get("/analytics/product-insights");
      setProductData(response.data);
    } catch (error) {
      console.error("Failed to fetch product insights:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">
          Loading product analytics...
        </div>
      </div>
    );
  }

  const productTabs = [
    { value: "brands", label: "Brands" },
    { value: "shelves", label: "Shelves" },
    { value: "stock", label: "Stock" },
    { value: "positions", label: "Positions" },
    { value: "treemap", label: "Treemap" },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Summary Cards */}
      {productData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Package className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Total Products</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">
                {productData.product_metrics.total_products}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {productData.product_metrics.unique_products} unique products
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Layers className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">Avg Quantity</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">
                {productData.product_metrics.average_quantity}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                per product
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">
                Top Brand
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="text-lg sm:text-xl font-bold truncate"
                title={productData.product_metrics.most_common_brand || "None"}
              ></div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium truncate">
                Total Brands
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">
                {productData.product_metrics.total_brands}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                brands identified
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Responsive Tabs Section */}
      <div className="overflow-hidden">
        <Tabs defaultValue="brands" className="space-y-4">
          {/* Responsive Tabs Navigation */}
          <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <TabsList className="inline-flex min-w-max w-auto px-1">
              {productTabs.map((tab) => (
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
            {/* Brands Tab */}
            <TabsContent
              value="brands"
              className="space-y-4 animate-in fade-in-50"
            >
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">
                    Brand Distribution
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Most frequently detected brands
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {productData?.brand_distribution && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={productData.brand_distribution}
                          margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#e5e7eb"
                          />
                          <XAxis
                            dataKey="name"
                            angle={-45}
                            textAnchor="end"
                            height={60}
                            fontSize={10}
                            tick={{ fill: "#6b7280" }}
                          />
                          <YAxis fontSize={10} tick={{ fill: "#6b7280" }} />
                          <Tooltip
                            contentStyle={{
                              fontSize: "12px",
                              borderRadius: "6px",
                              border: "1px solid #e5e7eb",
                            }}
                          />
                          <Bar
                            dataKey="value"
                            fill="#8884d8"
                            name="Product Count"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Shelves Tab */}
            <TabsContent
              value="shelves"
              className="space-y-4 animate-in fade-in-50"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl">
                      Shelf Distribution
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Products per shelf level
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {productData?.shelf_distribution && (
                      <div className="h-64 sm:h-72 md:h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={productData.shelf_distribution}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percent }) =>
                                `${name}: ${(Number(percent) * 100).toFixed(
                                  0
                                )}%`
                              }
                              outerRadius={80}
                              innerRadius={40}
                              paddingAngle={2}
                              dataKey="value"
                            >
                              {productData.shelf_distribution.map(
                                (entry, index) => (
                                  <Cell
                                    key={`cell-${index}`}
                                    fill={COLORS[index % COLORS.length]}
                                    stroke="#ffffff"
                                    strokeWidth={2}
                                  />
                                )
                              )}
                            </Pie>
                            <Tooltip
                              contentStyle={{
                                fontSize: "12px",
                                borderRadius: "6px",
                                border: "1px solid #e5e7eb",
                              }}
                              formatter={(value) => [value, "Count"]}
                            />
                            <Legend wrapperStyle={{ fontSize: "12px" }} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg sm:text-xl">
                      Shelf Insights
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base">
                      Detailed shelf analysis
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {productData?.shelf_distribution?.map((shelf, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition-colors"
                        >
                          <div className="flex items-center space-x-3 min-w-0">
                            <div
                              className={`w-3 h-3 rounded-full flex-shrink-0`}
                              style={{
                                backgroundColor: COLORS[index % COLORS.length],
                              }}
                            />
                            <span className="font-medium text-sm truncate">
                              {shelf.name}
                            </span>
                          </div>
                          <Badge
                            variant="outline"
                            className="flex-shrink-0 text-xs"
                          >
                            {shelf.value} products
                          </Badge>
                        </div>
                      ))}
                      <div className="pt-3 border-t">
                        <div className="text-sm text-muted-foreground flex items-center">
                          Most stocked shelf:
                          <span className="font-semibold ml-1 truncate">
                            {productData?.product_metrics.most_stocked_shelf ||
                              "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Stock Tab */}
            <TabsContent
              value="stock"
              className="space-y-4 animate-in fade-in-50"
            >
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">
                    Stock Level Analysis
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Distribution of stock levels across products
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                    {productData?.stock_distribution && (
                      <>
                        <div className="h-64 sm:h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={productData.stock_distribution}
                              margin={{
                                top: 20,
                                right: 30,
                                left: 20,
                                bottom: 20,
                              }}
                            >
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#e5e7eb"
                              />
                              <XAxis
                                dataKey="name"
                                fontSize={10}
                                tick={{ fill: "#6b7280" }}
                              />
                              <YAxis fontSize={10} tick={{ fill: "#6b7280" }} />
                              <Tooltip
                                contentStyle={{
                                  fontSize: "12px",
                                  borderRadius: "6px",
                                  border: "1px solid #e5e7eb",
                                }}
                              />
                              <Bar
                                dataKey="value"
                                fill="#00C49F"
                                name="Product Count"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="space-y-3 sm:space-y-4">
                          {productData.stock_distribution.map(
                            (stock, index) => (
                              <div key={index} className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-sm font-medium truncate">
                                    {stock.name}
                                  </span>
                                  <span className="font-bold text-sm sm:text-base">
                                    {stock.value}
                                  </span>
                                </div>
                                <div className="w-full bg-secondary rounded-full h-2">
                                  <div
                                    className="bg-primary h-2 rounded-full transition-all duration-300"
                                    style={{
                                      width: `${
                                        (stock.value /
                                          productData.total_products_analyzed) *
                                        100
                                      }%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )
                          )}
                          <div className="pt-3 sm:pt-4 border-t">
                            <div className="text-sm">
                              <div className="flex justify-between items-center">
                                <span className="text-muted-foreground truncate">
                                  Total Products Analyzed:
                                </span>
                                <span className="font-bold text-sm sm:text-base">
                                  {productData.total_products_analyzed}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Positions Tab */}
            <TabsContent
              value="positions"
              className="space-y-4 animate-in fade-in-50"
            >
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">
                    Product Position Analysis
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Distribution of products by shelf position
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {productData?.position_distribution && (
                    <div className="h-64 sm:h-72 md:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={productData.position_distribution}
                          margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#e5e7eb"
                          />
                          <XAxis
                            dataKey="name"
                            angle={-45}
                            textAnchor="end"
                            height={60}
                            fontSize={10}
                            tick={{ fill: "#6b7280" }}
                          />
                          <YAxis fontSize={10} tick={{ fill: "#6b7280" }} />
                          <Tooltip
                            contentStyle={{
                              fontSize: "12px",
                              borderRadius: "6px",
                              border: "1px solid #e5e7eb",
                            }}
                          />
                          <Bar
                            dataKey="value"
                            fill="#FF8042"
                            name="Product Count"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Treemap Tab */}
            <TabsContent
              value="treemap"
              className="space-y-4 animate-in fade-in-50"
            >
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg sm:text-xl">
                    Product Distribution Treemap
                  </CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Hierarchical view of product distribution
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {productData?.brand_distribution &&
                    productData.shelf_distribution && (
                      <div className="h-64 sm:h-72 md:h-96">
                        <ResponsiveContainer width="100%" height="100%">
                          <Treemap
                            data={[
                              {
                                name: "Products",
                                children: productData.brand_distribution.map(
                                  (brand) => ({
                                    name: brand.name,
                                    size: brand.value,
                                  })
                                ),
                              },
                            ]}
                            dataKey="size"
                            stroke="#fff"
                            fill="#8884d8"
                          >
                            <Tooltip
                              contentStyle={{
                                fontSize: "12px",
                                borderRadius: "6px",
                                border: "1px solid #e5e7eb",
                              }}
                            />
                          </Treemap>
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
  );
}

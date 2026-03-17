# app/api/v1/endpoints/analytics.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, extract, and_
from datetime import datetime, timedelta, date
from typing import Dict, List, Optional
import json
import calendar

from app.db.session import get_db
from app.models.user import User
from app.models.detection import Detection, DetectedObject
from app.models.product import ProductPosition
from app.schemas.detection import QuestionRequest, QuestionResponse
from app.api.deps import get_current_user

router = APIRouter()

@router.get("/analytics/overview")
async def get_analytics_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive analytics overview"""
    try:
        # Basic counts
        total_detections = db.query(func.count(Detection.id)).filter(
            Detection.user_id == current_user.id
        ).scalar() or 0
        
        total_objects = db.query(func.count(DetectedObject.id)).join(
            Detection
        ).filter(
            Detection.user_id == current_user.id
        ).scalar() or 0
        
        total_products = db.query(func.count(ProductPosition.id)).join(
            Detection
        ).filter(
            Detection.user_id == current_user.id
        ).scalar() or 0
        
        # Time-based analytics
        today = datetime.utcnow().date()
        week_ago = today - timedelta(days=7)
        month_ago = today - timedelta(days=30)
        
        # Recent activity
        recent_detections = db.query(func.count(Detection.id)).filter(
            Detection.user_id == current_user.id,
            Detection.created_at >= week_ago
        ).scalar() or 0
        
        # Most detected classes
        class_distribution = db.query(
            DetectedObject.class_name,
            func.count(DetectedObject.id).label('count')
        ).join(Detection).filter(
            Detection.user_id == current_user.id
        ).group_by(
            DetectedObject.class_name
        ).order_by(
            func.count(DetectedObject.id).desc()
        ).limit(10).all()
        
        # Most common brands
        brand_distribution = db.query(
            ProductPosition.brand,
            func.count(ProductPosition.id).label('count')
        ).join(Detection).filter(
            Detection.user_id == current_user.id,
            ProductPosition.brand.isnot(None)
        ).group_by(
            ProductPosition.brand
        ).order_by(
            func.count(ProductPosition.id).desc()
        ).limit(10).all()
        
        return {
            "summary": {
                "total_detections": total_detections,
                "total_objects": total_objects,
                "total_products": total_products,
                "average_objects_per_detection": round(total_objects / total_detections, 2) if total_detections > 0 else 0,
                "detections_last_7_days": recent_detections,
                "detection_growth": "positive" if recent_detections > 0 else "stable"
            },
            "top_classes": [
                {"name": class_name, "value": count}
                for class_name, count in class_distribution
            ],
            "top_brands": [
                {"name": brand or "Unknown", "value": count}
                for brand, count in brand_distribution
            ],
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        print(f"❌ Analytics overview error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate analytics overview")

@router.get("/analytics/daily-stats")
async def get_daily_statistics(
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get daily statistics for chart visualization"""
    try:
        end_date = datetime.utcnow().date()
        start_date = end_date - timedelta(days=days - 1)
        
        # Generate date range
        date_range = []
        current_date = start_date
        while current_date <= end_date:
            date_range.append(current_date)
            current_date += timedelta(days=1)
        
        # Query daily detections
        daily_stats = db.query(
            func.date(Detection.created_at).label('date'),
            func.count(Detection.id).label('detection_count'),
            func.count(DetectedObject.id).label('object_count')
        ).outerjoin(
            DetectedObject
        ).filter(
            Detection.user_id == current_user.id,
            func.date(Detection.created_at) >= start_date,
            func.date(Detection.created_at) <= end_date
        ).group_by(
            func.date(Detection.created_at)
        ).order_by(
            func.date(Detection.created_at)
        ).all()
        
        # Create a dictionary for quick lookup
        stats_dict = {
            str(stat.date): {
                "detections": stat.detection_count,
                "objects": stat.object_count
            }
            for stat in daily_stats
        }
        
        # Format data for charts
        chart_data = []
        for single_date in date_range:
            date_str = single_date.isoformat()
            stats = stats_dict.get(date_str, {"detections": 0, "objects": 0})
            
            chart_data.append({
                "date": date_str,
                "day": single_date.strftime("%b %d"),
                "detections": stats["detections"],
                "objects": stats["objects"]
            })
        
        # Calculate totals for the period
        total_detections = sum(item["detections"] for item in chart_data)
        total_objects = sum(item["objects"] for item in chart_data)
        
        return {
            "period": {
                "start": start_date.isoformat(),
                "end": end_date.isoformat(),
                "days": days
            },
            "totals": {
                "detections": total_detections,
                "objects": total_objects,
                "average_daily_detections": round(total_detections / days, 2) if days > 0 else 0,
                "average_daily_objects": round(total_objects / days, 2) if days > 0 else 0
            },
            "chart_data": chart_data,
            "trend": "increasing" if chart_data[-1]["detections"] > chart_data[0]["detections"] else "decreasing"
        }
        
    except Exception as e:
        print(f"❌ Daily stats error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate daily statistics")

@router.get("/analytics/hourly-distribution")
async def get_hourly_distribution(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get hourly distribution of detections"""
    try:
        # Query detections by hour
        hourly_stats = db.query(
            extract('hour', Detection.created_at).label('hour'),
            func.count(Detection.id).label('count')
        ).filter(
            Detection.user_id == current_user.id
        ).group_by(
            extract('hour', Detection.created_at)
        ).order_by(
            extract('hour', Detection.created_at)
        ).all()
        
        # Create 24-hour data
        hourly_data = []
        for hour in range(24):
            count = next((stat.count for stat in hourly_stats if stat.hour == hour), 0)
            hour_str = f"{hour:02d}:00"
            period = "AM" if hour < 12 else "PM"
            display_hour = hour if hour <= 12 else hour - 12
            if display_hour == 0:
                display_hour = 12
            
            hourly_data.append({
                "hour": hour,
                "hour_label": hour_str,
                "display_time": f"{display_hour}:00 {period}",
                "count": count
            })
        
        # Find peak hour
        peak_hour = max(hourly_data, key=lambda x: x["count"]) if hourly_data else None
        
        return {
            "hourly_distribution": hourly_data,
            "peak_hour": peak_hour,
            "total_detections": sum(item["count"] for item in hourly_data),
            "average_per_hour": round(sum(item["count"] for item in hourly_data) / 24, 2) if hourly_data else 0
        }
        
    except Exception as e:
        print(f"❌ Hourly distribution error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate hourly distribution")

@router.get("/analytics/object-analysis")
async def get_object_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get detailed object analysis for charts"""
    try:
        # Get all detected objects
        objects = db.query(DetectedObject).join(
            Detection
        ).filter(
            Detection.user_id == current_user.id
        ).all()
        
        if not objects:
            return {
                "object_distribution": [],
                "confidence_distribution": [],
                "size_distribution": [],
                "insights": []
            }
        
        # 1. Class distribution
        class_counts = {}
        for obj in objects:
            class_counts[obj.class_name] = class_counts.get(obj.class_name, 0) + 1
        
        class_distribution = [
            {"name": class_name, "value": count}
            for class_name, count in sorted(class_counts.items(), key=lambda x: x[1], reverse=True)[:15]
        ]
        
        # 2. Confidence distribution
        confidence_bins = {
            "High (>0.8)": 0,
            "Good (0.6-0.8)": 0,
            "Medium (0.4-0.6)": 0,
            "Low (<0.4)": 0
        }
        
        for obj in objects:
            conf = obj.confidence
            if conf > 0.8:
                confidence_bins["High (>0.8)"] += 1
            elif conf > 0.6:
                confidence_bins["Good (0.6-0.8)"] += 1
            elif conf > 0.4:
                confidence_bins["Medium (0.4-0.6)"] += 1
            else:
                confidence_bins["Low (<0.4)"] += 1
        
        confidence_distribution = [
            {"name": bin_name, "value": count}
            for bin_name, count in confidence_bins.items()
        ]
        
        # 3. Size distribution (based on area)
        sizes = []
        for obj in objects:
            if obj.width and obj.height:
                area = obj.width * obj.height
                sizes.append(area)
        
        size_insights = {
            "total_objects": len(objects),
            "average_confidence": round(sum(obj.confidence for obj in objects) / len(objects), 3),
            "average_size": round(sum(sizes) / len(sizes), 2) if sizes else 0,
            "max_size": max(sizes) if sizes else 0,
            "min_size": min(sizes) if sizes else 0,
            "most_common_class": max(class_counts.items(), key=lambda x: x[1])[0] if class_counts else None,
            "high_confidence_ratio": round(confidence_bins["High (>0.8)"] / len(objects) * 100, 1)
        }
        
        # 4. Recent object trends
        recent_objects = db.query(
            func.date(Detection.created_at).label('date'),
            DetectedObject.class_name,
            func.count(DetectedObject.id).label('count')
        ).join(
            DetectedObject
        ).filter(
            Detection.user_id == current_user.id,
            Detection.created_at >= datetime.utcnow() - timedelta(days=7)
        ).group_by(
            func.date(Detection.created_at),
            DetectedObject.class_name
        ).order_by(
            func.date(Detection.created_at).desc()
        ).limit(20).all()
        
        recent_trends = [
            {
                "date": str(stat.date),
                "class": stat.class_name,
                "count": stat.count
            }
            for stat in recent_objects
        ]
        
        return {
            "object_distribution": class_distribution,
            "confidence_distribution": confidence_distribution,
            "recent_trends": recent_trends,
            "insights": size_insights,
            "total_objects_analyzed": len(objects)
        }
        
    except Exception as e:
        print(f"❌ Object analysis error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate object analysis")

@router.get("/analytics/product-insights")
async def get_product_insights(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get product positioning and retail insights"""
    try:
        # Get all product positions
        products = db.query(ProductPosition).join(
            Detection
        ).filter(
            Detection.user_id == current_user.id
        ).all()
        
        if not products:
            return {
                "brand_distribution": [],
                "shelf_analysis": {},
                "stock_analysis": {},
                "product_metrics": {}
            }
        
        # 1. Brand distribution
        brand_counts = {}
        for product in products:
            brand = product.brand or "Unknown"
            brand_counts[brand] = brand_counts.get(brand, 0) + product.quantity
        
        brand_distribution = [
            {"name": brand, "value": count}
            for brand, count in sorted(brand_counts.items(), key=lambda x: x[1], reverse=True)[:10]
        ]
        
        # 2. Shelf analysis
        shelf_counts = {}
        for product in products:
            if product.shelf_row:
                key = f"Shelf {product.shelf_row}"
                shelf_counts[key] = shelf_counts.get(key, 0) + product.quantity
        
        shelf_distribution = [
            {"name": shelf, "value": count}
            for shelf, count in sorted(shelf_counts.items(), key=lambda x: int(x[0].split()[1]) if x[0].split()[1].isdigit() else 0)
        ]
        
        # 3. Position analysis
        position_counts = {}
        for product in products:
            if product.shelf_column:
                position_counts[product.shelf_column] = position_counts.get(product.shelf_column, 0) + product.quantity
        
        position_distribution = [
            {"name": position, "value": count}
            for position, count in position_counts.items()
        ]
        
        # 4. Stock level analysis
        stock_levels = {
            "well_stocked": 0,  # > 5 units
            "moderate": 0,      # 2-5 units
            "low_stock": 0      # 0-1 units
        }
        
        for product in products:
            if product.quantity > 5:
                stock_levels["well_stocked"] += 1
            elif product.quantity >= 2:
                stock_levels["moderate"] += 1
            else:
                stock_levels["low_stock"] += 1
        
        stock_distribution = [
            {"name": "Well Stocked (>5)", "value": stock_levels["well_stocked"]},
            {"name": "Moderate (2-5)", "value": stock_levels["moderate"]},
            {"name": "Low Stock (0-1)", "value": stock_levels["low_stock"]}
        ]
        
        # 5. Product metrics
        total_products = sum(product.quantity for product in products)
        unique_products = len(set(p.product_name for p in products))
        avg_quantity = round(total_products / len(products), 2) if products else 0
        
        product_metrics = {
            "total_products": total_products,
            "unique_products": unique_products,
            "average_quantity": avg_quantity,
            "most_common_brand": max(brand_counts.items(), key=lambda x: x[1])[0] if brand_counts else None,
            "most_stocked_shelf": max(shelf_counts.items(), key=lambda x: x[1])[0] if shelf_counts else None,
            "total_brands": len(brand_counts)
        }
        
        return {
            "brand_distribution": brand_distribution,
            "shelf_distribution": shelf_distribution,
            "position_distribution": position_distribution,
            "stock_distribution": stock_distribution,
            "product_metrics": product_metrics,
            "total_products_analyzed": len(products)
        }
        
    except Exception as e:
        print(f"❌ Product insights error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate product insights")

@router.get("/analytics/comparison/{detection_id}")
async def compare_with_average(
    detection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Compare a specific detection with user averages"""
    try:
        # Get the specific detection
        detection = db.query(Detection).filter(
            Detection.id == detection_id,
            Detection.user_id == current_user.id
        ).first()
        
        if not detection:
            raise HTTPException(status_code=404, detail="Detection not found")
        
        # Get user averages
        user_detections = db.query(Detection).filter(
            Detection.user_id == current_user.id
        ).all()
        
        if not user_detections:
            return {
                "detection": detection,
                "comparison": {},
                "message": "No other detections for comparison"
            }
        
        # Calculate averages
        avg_objects = sum(len(det.objects) for det in user_detections) / len(user_detections)
        avg_confidence = sum(obj.confidence for det in user_detections for obj in det.objects) / sum(len(det.objects) for det in user_detections)
        
        # Current detection stats
        current_objects = len(detection.objects)
        current_confidence = sum(obj.confidence for obj in detection.objects) / current_objects if current_objects > 0 else 0
        
        # Comparison
        object_comparison = {
            "current": current_objects,
            "average": round(avg_objects, 2),
            "difference": round(current_objects - avg_objects, 2),
            "percentage_change": round(((current_objects - avg_objects) / avg_objects * 100), 1) if avg_objects > 0 else 0
        }
        
        confidence_comparison = {
            "current": round(current_confidence, 3),
            "average": round(avg_confidence, 3),
            "difference": round(current_confidence - avg_confidence, 3),
            "percentage_change": round(((current_confidence - avg_confidence) / avg_confidence * 100), 1) if avg_confidence > 0 else 0
        }
        
        # Class distribution comparison
        user_class_dist = {}
        for det in user_detections:
            for obj in det.objects:
                user_class_dist[obj.class_name] = user_class_dist.get(obj.class_name, 0) + 1
        
        detection_class_dist = {}
        for obj in detection.objects:
            detection_class_dist[obj.class_name] = detection_class_dist.get(obj.class_name, 0) + 1
        
        return {
            "detection_id": detection_id,
            "detection_name": detection.name,
            "comparison": {
                "object_count": object_comparison,
                "confidence": confidence_comparison,
                "status": "above_average" if current_objects > avg_objects else "below_average",
                "class_distribution": {
                    "detection": detection_class_dist,
                    "average": {k: round(v / len(user_detections), 2) for k, v in user_class_dist.items()}
                }
            },
            "insights": [
                f"This detection has {object_comparison['difference']} more objects than your average" if object_comparison['difference'] > 0 else f"This detection has {abs(object_comparison['difference'])} fewer objects than your average",
                f"Confidence is {confidence_comparison['percentage_change']}% {'higher' if confidence_comparison['percentage_change'] > 0 else 'lower'} than average"
            ]
        }
        
    except Exception as e:
        print(f"❌ Comparison error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate comparison")

@router.get("/analytics/export")
async def export_analytics_data(
    format: str = "json",  # json or csv
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Export analytics data in various formats"""
    try:
        # Get all data
        detections = db.query(Detection).filter(
            Detection.user_id == current_user.id
        ).all()
        
        if format.lower() == "csv":
            # Generate CSV format
            csv_data = "date,detection_id,objects,confidence_avg\n"
            for detection in detections:
                avg_conf = sum(obj.confidence for obj in detection.objects) / len(detection.objects) if detection.objects else 0
                csv_data += f"{detection.created_at.date()},{detection.id},{len(detection.objects)},{avg_conf:.3f}\n"
            
            return {
                "format": "csv",
                "data": csv_data,
                "filename": f"analytics_export_{datetime.utcnow().date()}.csv"
            }
        
        else:
            # JSON format (default)
            export_data = []
            for detection in detections:
                detection_data = {
                    "id": detection.id,
                    "name": detection.name,
                    "date": detection.created_at.isoformat(),
                    "image_size": {
                        "width": detection.image_width,
                        "height": detection.image_height
                    },
                    "objects": len(detection.objects),
                    "objects_details": [
                        {
                            "class": obj.class_name,
                            "confidence": obj.confidence,
                            "position": {
                                "x": obj.center_x,
                                "y": obj.center_y
                            }
                        }
                        for obj in detection.objects
                    ],
                    "products": [
                        {
                            "name": prod.product_name,
                            "brand": prod.brand,
                            "shelf": f"Row {prod.shelf_row}, Column {prod.shelf_column}" if prod.shelf_row else None,
                            "quantity": prod.quantity
                        }
                        for prod in detection.products
                    ]
                }
                export_data.append(detection_data)
            
            return {
                "format": "json",
                "total_detections": len(export_data),
                "data": export_data,
                "filename": f"analytics_export_{datetime.utcnow().date()}.json"
            }
        
    except Exception as e:
        print(f"❌ Export error: {e}")
        raise HTTPException(status_code=500, detail="Failed to export analytics data")
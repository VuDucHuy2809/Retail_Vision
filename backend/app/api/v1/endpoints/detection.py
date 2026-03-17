# app/api/v1/endpoints/detection.py
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
import os
import uuid
import json
import aiofiles
import shutil
from pathlib import Path
from datetime import datetime
from PIL import Image

from app.db.session import get_db
from app.models.user import User
from app.models.detection import Detection, DetectedObject
from app.models.product import ProductPosition
from app.schemas.detection import DetectionResponse, QuestionRequest, QuestionResponse
from app.core.config import settings
from app.api.deps import get_current_user
from app.services.analysis_service import AnalysisService
from app.services.gemini_service import GeminiAnalysisService

router = APIRouter()

# ====================================================
# IMPORTANT: Use settings.UPLOAD_DIR from your config
# ====================================================
print(f"📁 Using UPLOAD_DIR from config: {settings.UPLOAD_DIR}")
print(f"📁 UPLOAD_DIR exists: {os.path.exists(settings.UPLOAD_DIR) if settings.UPLOAD_DIR else False}")

# Initialize analysis services
try:
    analysis_service = AnalysisService()
    print("✅ YOLO Analysis service initialized successfully")
except Exception as e:
    print(f"❌ YOLO Analysis service initialization failed: {e}")
    analysis_service = None

try:
    gemini_service = GeminiAnalysisService()
    print("✅ Gemini Analysis service initialized successfully")
except Exception as e:
    print(f"❌ Gemini Analysis service initialization failed: {e}")
    gemini_service = None

@router.post("/detections", response_model=DetectionResponse, status_code=status.HTTP_201_CREATED)
async def create_detection(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    use_gemini: bool = Form(False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload image and perform object detection with optional Gemini AI"""
    # Validate file
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}"
        )
    
    if not analysis_service:
        raise HTTPException(
            status_code=503,
            detail="Analysis service is not available. Please try again later."
        )
    
    # Generate unique filename
    unique_id = str(uuid.uuid4())
    original_filename = f"{unique_id}{file_ext}"
    annotated_filename = f"{unique_id}_annotated{file_ext}"
    thumbnail_filename = f"{unique_id}_thumb.jpg"
    
    # ====================================================
    # CRITICAL: Use settings.UPLOAD_DIR directly
    # ====================================================
    original_path = os.path.join(settings.UPLOAD_DIR, "original", original_filename)
    annotated_path = os.path.join(settings.UPLOAD_DIR, "annotated", annotated_filename)
    thumbnail_path = os.path.join(settings.UPLOAD_DIR, "thumbnails", thumbnail_filename)
    
    # Debug output
    print(f"📁 =========================================")
    print(f"📁 FILE PATHS FOR THIS UPLOAD:")
    print(f"📁 UPLOAD_DIR: {settings.UPLOAD_DIR}")
    print(f"📁 Original: {original_path}")
    print(f"📁 Annotated: {annotated_path}")
    print(f"📁 Thumbnail: {thumbnail_path}")
    print(f"📁 =========================================")
    
    # Create directories if they don't exist
    for path in [original_path, annotated_path, thumbnail_path]:
        dir_path = os.path.dirname(path)
        if not os.path.exists(dir_path):
            print(f"📁 Creating directory: {dir_path}")
            os.makedirs(dir_path, exist_ok=True)
    
    # Save uploaded file
    try:
        async with aiofiles.open(original_path, 'wb') as f:
            content = await file.read()
            await f.write(content)
        print(f"✅ Original image saved: {original_path}")
        
        # Verify
        if os.path.exists(original_path):
            file_size = os.path.getsize(original_path)
            print(f"✅ File saved! Size: {file_size} bytes")
            
            # Also print the web URL
            web_url = f"http://localhost:8000/uploads/original/{original_filename}"
            print(f"✅ File should be accessible at: {web_url}")
        else:
            print(f"❌ ERROR: File not saved!")
            raise Exception("File was not saved to disk")
            
    except Exception as e:
        print(f"❌ ERROR saving file: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
    
    # Run complete analysis pipeline
    try:
        print("🔄 Starting image analysis pipeline...")
        
        # Check if user wants Gemini and if it's available
        gemini_available = analysis_service.gemini_service is not None
        
        if use_gemini and not gemini_available:
            print("⚠️ Gemini requested but not available, using basic analysis")
        
        # Run analysis (Gemini will be used if available and requested)
        analysis_result = analysis_service.analyze_image(original_path, annotated_path)
        
        detections = analysis_result["detections"]
        analysis = analysis_result["analysis"]
        retail_analysis = analysis_result["retail_analysis"]
        
        # Create thumbnail from annotated image
        print(f"📸 Creating thumbnail from annotated image...")
        if analysis_service.yolo_service:
            print(f"📸 Creating thumbnail at: {thumbnail_path}")
            analysis_service.yolo_service.create_thumbnail(annotated_path, thumbnail_path)
            
            if os.path.exists(thumbnail_path):
                thumb_size = os.path.getsize(thumbnail_path)
                print(f"✅ Thumbnail created: {thumbnail_path} ({thumb_size} bytes)")
            else:
                print(f"❌ Thumbnail not created!")
                # Create fallback thumbnail
                try:
                    img = Image.open(annotated_path)
                    img.thumbnail((300, 300))
                    img.save(thumbnail_path)
                    print(f"✅ Created fallback thumbnail: {thumbnail_path}")
                except Exception as e:
                    print(f"⚠️ Could not create fallback thumbnail: {e}")
        else:
            # Fallback
            try:
                img = Image.open(annotated_path)
                img.thumbnail((300, 300))
                img.save(thumbnail_path)
                print(f"✅ Thumbnail created (fallback): {thumbnail_path}")
            except Exception as e:
                print(f"⚠️ Could not create thumbnail: {e}")
        
        # Get image dimensions
        img = Image.open(original_path)
        img_width, img_height = img.size
        
        print(f"✅ Image analysis completed successfully")
        print(f"   - Objects detected: {len(detections)}")
        print(f"   - Gemini AI used: {analysis_service.gemini_service is not None}")
        
        # ====================================================
        # VERIFY ALL FILES EXIST
        # ====================================================
        print(f"📁 VERIFYING ALL FILES EXIST:")
        
        files_to_check = [
            ("Original", original_path, f"/uploads/original/{original_filename}"),
            ("Annotated", annotated_path, f"/uploads/annotated/{annotated_filename}"),
            ("Thumbnail", thumbnail_path, f"/uploads/thumbnails/{thumbnail_filename}")
        ]
        
        for file_type, fs_path, web_path in files_to_check:
            exists = os.path.exists(fs_path)
            size = os.path.getsize(fs_path) if exists else 0
            print(f"   {file_type}:")
            print(f"     Filesystem: {fs_path}")
            print(f"     Web path: {web_path}")
            print(f"     Exists: {exists}")
            print(f"     Size: {size} bytes")
            
            if not exists:
                print(f"     ❌ FILE NOT FOUND - This will cause 404!")
        
    except Exception as e:
        # Cleanup files
        print(f"❌ Analysis failed, cleaning up files...")
        for path in [original_path, annotated_path, thumbnail_path]:
            if os.path.exists(path):
                try:
                    os.remove(path)
                    print(f"   Cleaned up: {path}")
                except Exception as cleanup_error:
                    print(f"   Could not cleanup {path}: {cleanup_error}")
        raise HTTPException(status_code=500, detail=f"Detection failed: {str(e)}")
    
    # Save to database
    db_detection = Detection(
        user_id=current_user.id,
        name=name or f"Detection {datetime.utcnow().strftime('%Y-%m-%d %H:%M')}",
        original_image=f"/uploads/original/{original_filename}",
        annotated_image=f"/uploads/annotated/{annotated_filename}",
        thumbnail=f"/uploads/thumbnails/{thumbnail_filename}",
        image_width=img_width,
        image_height=img_height,
        total_objects=len(detections),
        analysis_data=analysis
    )
    
    db.add(db_detection)
    db.commit()
    db.refresh(db_detection)
    
    # Save detected objects
    objects_saved = 0
    for det in detections:
        try:
            db_object = DetectedObject(
                detection_id=db_detection.id,
                class_name=det["class_name"],
                confidence=det["confidence"],
                x_min=det["x_min"],
                y_min=det["y_min"],
                x_max=det["x_max"],
                y_max=det["y_max"],
                center_x=det.get("center_x"),
                center_y=det.get("center_y"),
                width=det.get("width"),
                height=det.get("height"),
                area=det.get("area")
            )
            db.add(db_object)
            objects_saved += 1
        except Exception as e:
            print(f"⚠️ Skipping detected object due to error: {e}")
            continue
    
    print(f"✅ Saved {objects_saved} detected objects")
    
    # Save product positions
    if retail_analysis.get("positioning_details"):
        saved_count = 0
        for product_info in retail_analysis.get("positioning_details", []):
            if isinstance(product_info, dict):
                try:
                    # Safely extract and convert all values
                    shelf_column = product_info.get("column")
                    if shelf_column is not None:
                        shelf_column = str(shelf_column)[:50]
                    
                    shelf_row = product_info.get("row")
                    if shelf_row is not None:
                        try:
                            shelf_row = int(shelf_row)
                        except (ValueError, TypeError):
                            shelf_row = None
                    
                    db_product = ProductPosition(
                        detection_id=db_detection.id,
                        product_name=str(product_info.get("name", "Unknown"))[:100],
                        brand=str(product_info.get("brand"))[:100] if product_info.get("brand") else None,
                        shelf_row=shelf_row,
                        shelf_column=shelf_column,
                        position_description=str(product_info.get("description"))[:255] if product_info.get("description") else None,
                        quantity=max(1, int(product_info.get("quantity", 1))),
                        confidence=min(1.0, max(0.0, float(product_info.get("confidence", 0.5)))),
                        x_min=float(product_info.get("x_min", 0)),
                        y_min=float(product_info.get("y_min", 0)),
                        x_max=float(product_info.get("x_max", 0)),
                        y_max=float(product_info.get("y_max", 0))
                    )
                    db.add(db_product)
                    saved_count += 1
                except Exception as e:
                    print(f"⚠️ Skipping product position due to error: {e}")
                    continue
        
        print(f"✅ Saved {saved_count} product positions")
    
    db.commit()
    db.refresh(db_detection)
    
    # ====================================================
    # FINAL TEST: Try to access the files via web
    # ====================================================
    print(f"📁 FINAL TEST - Files should be accessible at:")
    base_url = "http://localhost:8000"
    print(f"📁   Original: {base_url}/uploads/original/{original_filename}")
    print(f"📁   Annotated: {base_url}/uploads/annotated/{annotated_filename}")
    print(f"📁   Thumbnail: {base_url}/uploads/thumbnails/{thumbnail_filename}")
    
    return db_detection
# Keep all other endpoints as they were...
@router.post("/detections/{detection_id}/ask")
async def ask_question_about_detection(
    detection_id: int,
    request: QuestionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Ask questions about a specific detection using Gemini AI"""
    if not gemini_service:
        raise HTTPException(
            status_code=503,
            detail="Gemini AI service is not available. Please configure GEMINI_API_KEY."
        )
    
    detection = db.query(Detection)\
        .options(
            joinedload(Detection.objects),
            joinedload(Detection.products)
        )\
        .filter(
            Detection.id == detection_id,
            Detection.user_id == current_user.id
        ).first()
    
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    objects_data = [
        {
            "class_name": obj.class_name,
            "confidence": obj.confidence,
            "center_x": obj.center_x,
            "center_y": obj.center_y,
            "x_min": obj.x_min,
            "y_min": obj.y_min,
            "x_max": obj.x_max,
            "y_max": obj.y_max,
        }
        for obj in detection.objects
    ]
    
    try:
        answer = gemini_service.answer_question(request.question, detection, objects_data)
        return QuestionResponse(
            answer=answer,
            detection_id=detection_id
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get answer: {str(e)}")

@router.get("/detections", response_model=List[DetectionResponse])
async def list_detections(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get list of user's detections"""
    try:
        detections = db.query(Detection)\
            .options(
                joinedload(Detection.objects),
                joinedload(Detection.products)
            )\
            .filter(Detection.user_id == current_user.id)\
            .order_by(Detection.created_at.desc())\
            .offset(skip)\
            .limit(limit)\
            .all()
        
        return detections
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"❌ Error in list_detections: {str(e)}")
        print(f"📋 Traceback: {error_details}")
        
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to fetch detections: {str(e)}"
        )

@router.get("/detections/{detection_id}", response_model=DetectionResponse)
async def get_detection(
    detection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get specific detection by ID"""
    try:
        detection = db.query(Detection)\
            .options(
                joinedload(Detection.objects),
                joinedload(Detection.products)
            )\
            .filter(
                Detection.id == detection_id,
                Detection.user_id == current_user.id
            ).first()
        
        if not detection:
            raise HTTPException(status_code=404, detail="Detection not found")
        
        return detection
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in get_detection: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to fetch detection: {str(e)}"
        )

@router.delete("/detections/{detection_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_detection(
    detection_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a detection"""
    detection = db.query(Detection).filter(
        Detection.id == detection_id,
        Detection.user_id == current_user.id
    ).first()
    
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")
    
    # Delete associated files
    files_deleted = 0
    for image_path in [detection.original_image, detection.annotated_image, detection.thumbnail]:
        if image_path:
            # Convert URL to filesystem path
            relative_path = image_path.lstrip("/")
            if relative_path.startswith("uploads/"):
                filename_part = relative_path[8:]  # Remove "uploads/"
                full_path = os.path.join(settings.UPLOAD_DIR, filename_part)
                
                if os.path.exists(full_path):
                    try:
                        os.remove(full_path)
                        files_deleted += 1
                        print(f"🗑️ Deleted: {full_path}")
                    except Exception as e:
                        print(f"⚠️ Error deleting {full_path}: {e}")
    
    print(f"✅ Deleted {files_deleted} files for detection {detection_id}")
    
    db.delete(detection)
    db.commit()
    
    return None

# Debug endpoint to check uploads
@router.get("/debug/uploads-check")
async def debug_uploads_check():
    """Debug endpoint to check uploads configuration"""
    import os
    
    result = {
        "config_upload_dir": settings.UPLOAD_DIR,
        "config_upload_dir_exists": os.path.exists(settings.UPLOAD_DIR) if settings.UPLOAD_DIR else False,
        "subdirectories": {}
    }
    
    if settings.UPLOAD_DIR and os.path.exists(settings.UPLOAD_DIR):
        for subdir in ["original", "annotated", "thumbnails"]:
            dir_path = os.path.join(settings.UPLOAD_DIR, subdir)
            exists = os.path.exists(dir_path)
            result["subdirectories"][subdir] = {
                "path": dir_path,
                "exists": exists,
                "file_count": len(os.listdir(dir_path)) if exists else 0,
                "sample_files": os.listdir(dir_path)[:3] if exists and os.listdir(dir_path) else []
            }
    
    return result

# Test file access
@router.get("/test-file/{filename}")
async def test_file_access(filename: str):
    """Test if a file can be accessed"""
    file_path = os.path.join(settings.UPLOAD_DIR, "original", filename)
    
    if os.path.exists(file_path):
        return {
            "success": True,
            "message": f"File exists: {file_path}",
            "size": os.path.getsize(file_path),
            "web_url": f"/uploads/original/{filename}"
        }
    else:
        # Check all subdirectories
        for subdir in ["original", "annotated", "thumbnails"]:
            check_path = os.path.join(settings.UPLOAD_DIR, subdir, filename)
            if os.path.exists(check_path):
                return {
                    "success": True,
                    "message": f"File found in {subdir}: {check_path}",
                    "size": os.path.getsize(check_path),
                    "web_url": f"/uploads/{subdir}/{filename}"
                }
        
        return {
            "success": False,
            "message": f"File not found: {filename}",
            "searched_in": [
                os.path.join(settings.UPLOAD_DIR, "original"),
                os.path.join(settings.UPLOAD_DIR, "annotated"),
                os.path.join(settings.UPLOAD_DIR, "thumbnails")
            ]
        }
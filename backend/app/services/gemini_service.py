# app/services/gemini_service.py
import google.generativeai as genai
import json
import os
from typing import List, Dict, Any, Optional
from app.core.config import settings
from app.models.detection import Detection

class GeminiAnalysisService:
    """Gemini AI Service for Retail Product Analysis"""
    
    def __init__(self):
        if settings.GEMINI_API_KEY:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            self.model = genai.GenerativeModel('gemini-1.5-flash')
        else:
            print("⚠️ GEMINI_API_KEY not found in environment variables")
            self.model = None
    
    def analyze_retail_products(self, image_path: str, detections: List[Dict[str, Any]], analysis_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze detected objects for retail-specific insights
        (brand detection, product positioning, shelf organization)
        """
        if not self.model:
            return self._get_fallback_analysis("Gemini API key not configured")
        
        # Check if image exists
        if not os.path.exists(image_path):
            return self._get_fallback_analysis("Image file not found")
        
        try:
            # Prepare context
            context = self._prepare_retail_context(detections, analysis_data)
            
            # Read image
            with open(image_path, 'rb') as f:
                image_data = f.read()
            
            prompt = f"""You are a retail product analyst AI. Analyze this refrigerator/cooler image.

DETECTED OBJECTS DATA:
{context}

Please provide a detailed JSON analysis with these exact fields:
1. "brands_detected": List of brand names (empty list if none)
2. "product_categories": List of categories (empty list if none)
3. "shelf_organization": String description
4. "positioning_details": List of objects with: name, brand (or null), row, column, description, quantity, confidence, x_min, y_min, x_max, y_max
5. "stock_levels": String assessment
6. "recommendations": List of suggestions

Return ONLY valid JSON, no other text. Use null for missing values."""
            
            response = self.model.generate_content([
                {"text": prompt},
                {"mime_type": "image/jpeg", "data": image_data}
            ])
            
            # Parse JSON response
            response_text = response.text.strip()
            # Clean the response
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            result = json.loads(response_text)
            
            # Ensure all required fields are present
            return self._validate_analysis_result(result)
            
        except json.JSONDecodeError as e:
            print(f"Gemini JSON parsing error: {e}")
            print(f"Raw response: {response.text if 'response' in locals() else 'No response'}")
            return self._get_fallback_analysis(f"Failed to parse AI response: {str(e)}")
            
        except Exception as e:
            print(f"Gemini analysis error: {e}")
            return self._get_fallback_analysis(f"AI service error: {str(e)}")
    
    def answer_question(self, question: str, detection: Detection, objects: List[Dict[str, Any]]) -> str:
        """Answer questions about the detection"""
        if not self.model:
            return "Gemini API key not configured. Please add GEMINI_API_KEY to environment variables."
        
        # Prepare context
        context = self._prepare_qa_context(detection, objects)
        
        # Read annotated image
        image_path = f"/app{detection.annotated_image}"
        
        try:
            if os.path.exists(image_path):
                with open(image_path, 'rb') as f:
                    image_data = f.read()
                
                prompt = f"""You are a retail product analysis assistant.

DETECTION CONTEXT:
{context}

USER QUESTION: {question}

Provide a clear, helpful answer based on the detection data and image."""
                
                response = self.model.generate_content([
                    {"text": prompt},
                    {"mime_type": "image/jpeg", "data": image_data}
                ])
                
                return response.text
            else:
                # Fallback to text-only if image not found
                return self._answer_question_text_only(question, context)
                
        except Exception as e:
            # Fallback to text-only on any error
            return self._answer_question_text_only(question, context, str(e))
    
    def _answer_question_text_only(self, question: str, context: str, error_msg: str = "") -> str:
        """Fallback text-only question answering"""
        try:
            prompt = f"""You are a retail product analysis assistant.

DETECTION CONTEXT:
{context}

USER QUESTION: {question}

Provide a clear, helpful answer based on the detection data."""
            
            if error_msg:
                prompt += f"\n\nNote: Image analysis failed due to: {error_msg}"
                
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e2:
            return f"Error generating answer: {str(e2)}"
    
    def _prepare_retail_context(self, detections: List[Dict[str, Any]], analysis_data: Dict[str, Any]) -> str:
        """Prepare context for retail analysis"""
        context = f"Total objects detected: {len(detections)}\n"
        context += f"Layout: {analysis_data.get('layout_type', 'unknown')}\n"
        context += f"Estimated rows: {analysis_data.get('estimated_rows', 'unknown')}\n"
        context += f"Estimated columns: {analysis_data.get('estimated_columns', 'unknown')}\n\n"
        
        context += "Detected objects by class:\n"
        for class_name, count in analysis_data.get('class_distribution', {}).items():
            context += f"  - {class_name}: {count}\n"
        
        context += "\nObject positions (x_min, y_min, x_max, y_max):\n"
        for i, det in enumerate(detections, 1):
            context += f"{i}. {det['class_name']} (confidence: {det['confidence']:.2%}): "
            context += f"({det['x_min']:.0f}, {det['y_min']:.0f}, {det['x_max']:.0f}, {det['y_max']:.0f})\n"
        
        return context
    
    def _prepare_qa_context(self, detection: Detection, objects: List[Dict[str, Any]]) -> str:
        """Prepare context for Q&A"""
        context = f"Image: {detection.name or 'Unnamed'}\n"
        context += f"Total objects: {detection.total_objects}\n"
        context += f"Image size: {detection.image_width}x{detection.image_height}\n\n"
        
        if detection.analysis_data:
            try:
                analysis = json.loads(detection.analysis_data) if isinstance(detection.analysis_data, str) else detection.analysis_data
                context += f"Layout type: {analysis.get('layout_type', 'unknown')}\n"
                context += f"Rows: {analysis.get('estimated_rows', 'unknown')}\n"
                context += f"Columns: {analysis.get('estimated_columns', 'unknown')}\n\n"
            except:
                pass
        
        context += "Detected objects:\n"
        for obj in objects:
            context += f"  - {obj['class_name']} (confidence: {obj['confidence']:.2%})\n"
        
        return context
    
    def _validate_analysis_result(self, result: Dict[str, Any]) -> Dict[str, Any]:
        """Ensure the analysis result has all required fields"""
        required_fields = {
            "brands_detected": [],
            "product_categories": [],
            "shelf_organization": "",
            "positioning_details": [],
            "stock_levels": "",
            "recommendations": []
        }
        
        # Update with actual result data, fallback to defaults if missing
        for field, default_value in required_fields.items():
            if field not in result or result[field] is None:
                result[field] = default_value
        
        # Ensure positioning_details is properly formatted
        if result["positioning_details"]:
            for i, item in enumerate(result["positioning_details"]):
                if isinstance(item, dict):
                    # Ensure all required fields exist
                    item.setdefault("name", "Unknown")
                    item.setdefault("brand", None)
                    item.setdefault("row", None)
                    item.setdefault("column", None)
                    item.setdefault("description", "")
                    item.setdefault("quantity", 1)
                    item.setdefault("confidence", 0.5)
                    item.setdefault("x_min", 0)
                    item.setdefault("y_min", 0)
                    item.setdefault("x_max", 0)
                    item.setdefault("y_max", 0)
        
        return result
    
    def _get_fallback_analysis(self, error_message: str) -> Dict[str, Any]:
        """Return a proper fallback analysis structure when Gemini fails"""
        return {
            "brands_detected": [],
            "product_categories": [],
            "shelf_organization": "Unable to analyze shelf organization",
            "positioning_details": [],
            "stock_levels": "Unable to assess stock levels",
            "recommendations": ["Please check your Gemini API configuration"]
        }
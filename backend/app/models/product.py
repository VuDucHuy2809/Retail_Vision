from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base

class ProductPosition(Base):
    __tablename__ = "product_positions"

    id = Column(Integer, primary_key=True, index=True)
    detection_id = Column(Integer, ForeignKey("detections.id"), nullable=False)
    product_name = Column(String, nullable=False)
    brand = Column(String, nullable=True)
    shelf_row = Column(Integer, nullable=True)
    shelf_column = Column(String, nullable=True)  # CHANGED TO String
    position_description = Column(String, nullable=True)
    quantity = Column(Integer, default=1)
    confidence = Column(Float, default=0.5)
    x_min = Column(Float, nullable=True)
    y_min = Column(Float, nullable=True)
    x_max = Column(Float, nullable=True)
    y_max = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    detection = relationship("Detection", back_populates="products")
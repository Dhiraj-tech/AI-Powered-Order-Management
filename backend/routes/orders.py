from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from auth import get_current_user_payload
from database import SessionLocal
from models import Order, QualityLog
from schemas import (
    OrderCreate,
    StatusUpdate,
    QualityNoteCreate
)

router = APIRouter()
ALLOWED_FLOW = ["Received", "In Review", "Accepted"]


# =========================
# DATABASE SESSION
# =========================

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =========================
# CREATE ORDER
# =========================

@router.post("/create-order")
def create_order(
    order: OrderCreate,
    db: Session = Depends(get_db),
    _user: dict = Depends(get_current_user_payload),
):
    user_email = _user.get("sub")

    new_order = Order(
        part_name=order.part_name,
        material=order.material,
        quantity=order.quantity,
        deadline=order.deadline,
        status="Received",
        created_by_email=user_email,
    )

    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    return {
        "message": "Order created successfully",
        "order_id": new_order.id
    }


# =========================
# GET ALL ORDERS
# =========================

@router.get("/orders")
def get_orders(
    db: Session = Depends(get_db),
    _user: dict = Depends(get_current_user_payload),
):
    user_email = _user.get("sub")
    orders = db.query(Order).filter(Order.created_by_email == user_email).order_by(Order.id.asc()).all()

    result = []

    for index, order in enumerate(orders, start=1):

        latest_note = None
        latest_note_timestamp = None

        if order.quality_logs:
            latest = max(order.quality_logs, key=lambda note: note.timestamp)
            latest_note = latest.note
            latest_note_timestamp = latest.timestamp.isoformat()

        result.append({
            "id": order.id,
            "display_order_id": index,
            "part_name": order.part_name,
            "material": order.material,
            "quantity": order.quantity,
            "deadline": order.deadline,
            "status": order.status,
            "latest_quality_note": latest_note,
            "latest_quality_note_timestamp": latest_note_timestamp,
        })

    return result


# =========================
# UPDATE STATUS
# =========================

@router.put("/update-status")
def update_status(
    status_update: StatusUpdate,
    db: Session = Depends(get_db),
    _user: dict = Depends(get_current_user_payload),
):
    user_email = _user.get("sub")

    order = db.query(Order).filter(
        Order.id == status_update.order_id,
        Order.created_by_email == user_email,
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if status_update.status not in ALLOWED_FLOW:
        raise HTTPException(
            status_code=400,
            detail=f"Status must be one of: {', '.join(ALLOWED_FLOW)}",
        )

    current_index = ALLOWED_FLOW.index(order.status) if order.status in ALLOWED_FLOW else -1
    target_index = ALLOWED_FLOW.index(status_update.status)
    if target_index <= current_index:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid transition. Allowed next status: {ALLOWED_FLOW[current_index + 1] if current_index + 1 < len(ALLOWED_FLOW) else 'none'}",
        )

    order.status = status_update.status

    db.commit()

    return {"message": "Status updated successfully"}


# =========================
# ADD QUALITY NOTE
# =========================

@router.post("/add-quality-note")
def add_quality_note(
    quality_note: QualityNoteCreate,
    db: Session = Depends(get_db),
    _user: dict = Depends(get_current_user_payload),
):
    user_email = _user.get("sub")

    order = db.query(Order).filter(
        Order.id == quality_note.order_id,
        Order.created_by_email == user_email,
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    new_note = QualityLog(
        order_id=quality_note.order_id,
        note=quality_note.note
    )

    db.add(new_note)
    db.commit()

    return {"message": "Quality note added"}
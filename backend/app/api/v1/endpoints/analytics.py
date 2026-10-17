from fastapi import APIRouter

router = APIRouter()

@router.get("/placement-stats")
def get_placement_stats():
    return {
        "placement_rate": 92.1,
        "total_placed": 805,
        "total_students": 920,
        "average_ctc": "₹14.8 LPA",
        "highest_ctc": "₹52.0 LPA",
        "active_drives": 24,
    }

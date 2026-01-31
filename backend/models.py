from pydantic import BaseModel
from typing import Optional, List, Dict
from datetime import datetime
from enum import Enum

class PaymentStatus(str, Enum):
    SUCCESS = "SUCCESS"
    FAILURE = "FAILURE"
    PENDING = "PENDING"

class ActionType(str, Enum):
    REROUTE = "REROUTE"
    RETRY_IMMEDIATE = "RETRY_IMMEDIATE"
    RETRY_BACKOFF = "RETRY_BACKOFF"
    SUPPRESS = "SUPPRESS"
    ALERT_OPS = "ALERT_OPS"
    NO_ACTION = "NO_ACTION"

class PaymentTransaction(BaseModel):
    transaction_id: str
    amount: float
    currency: str
    provider: str
    status: PaymentStatus
    error_code: Optional[str] = None
    latency_ms: int
    timestamp: datetime
    payment_method: str

class AgentDecision(BaseModel):
    decision_id: str
    related_transaction_id: Optional[str] = None
    action_type: ActionType
    target_provider: Optional[str] = None
    confidence_score: float
    reasoning: str
    timestamp: datetime = datetime.now()

class SystemState(BaseModel):
    active_alerts: List[str] = []
    current_health: str = "TOLERABLE"
    provider_health: Dict[str, float] = {} # Provider -> Success Rate
    active_routing_rules: Dict[str, str] = {} # SourceProvider -> TargetProvider

class ActionResult(BaseModel):
    decision_id: str
    timestamp: datetime
    successful: bool
    details: str


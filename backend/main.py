from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import asyncio
import json
import random
import uuid
from datetime import datetime

from models import PaymentTransaction, PaymentStatus, AgentDecision, SystemState, ActionType
from agent import PaymentAgent

app = FastAPI(title="Payment Operations Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Agent Instance
agent = PaymentAgent()

# WebSocket Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass # Handle disconnected clients gracefully

manager = ConnectionManager()

# --- Simulator Logic (background task) ---
async def payment_simulator():
    """Simulates a stream of payments."""
    providers = ["Stripe", "PayPal", "Adyen"]
    while True:
        await asyncio.sleep(random.uniform(0.5, 2.0)) # Random interval
        
        # Simulate a burst functionality/outage
        is_bad_time = random.random() < 0.1 # 10% chance of "bad network"
        
        provider = random.choice(providers)
        if is_bad_time and provider == "PayPal":
            status = PaymentStatus.FAILURE
            error_code = "TIMEOUT_504"
        elif random.random() < 0.05: # 5% random failure
            status = PaymentStatus.FAILURE
            error_code = "INSUFFICIENT_FUNDS"
        else:
            status = PaymentStatus.SUCCESS
            error_code = None
        
        # --- APPLY ROUTING RULES (Act) ---
        # If the agent has decided to reroute this provider, we swap it here.
        original_provider = provider
        if provider in agent.active_routing_rules:
            provider = agent.active_routing_rules[provider]
            # If we rerouted, we assume the new provider works (unless it also has issues)
            # For this sim, let's say the backup is always good
            status = PaymentStatus.SUCCESS
            error_code = None

        txn = PaymentTransaction(
            transaction_id=str(uuid.uuid4()),
            amount=round(random.uniform(10.0, 500.0), 2),
            currency="USD",
            provider=provider,
            status=status,
            error_code=error_code,
            latency_ms=random.randint(50, 500) if status == PaymentStatus.SUCCESS else random.randint(1000, 5000),
            timestamp=datetime.now(),
            payment_method="Credit Card"
        )

        # Agent Loop
        agent.observe(txn)
        decision = agent.reason(txn)
        
        # Execute Decision (Act)
        if decision.action_type == ActionType.REROUTE and decision.target_provider:
            # We determine the source from the transaction (or in a real app, from the decision context)
            # Here we just assume the transaction provider was the source, but wait...
            # If we already rerouted, the txn.provider is the NEW one.
            # So the logic in reason() handles "already rerouting".
            # If reason() returns REROUTE, it means we haven't rerouted yet.
            agent.set_routing_rule(original_provider, decision.target_provider)

        # Broadcast to Frontend
        payload = {
            "type": "new_transaction",
            "transaction": txn.model_dump(mode="json"),
            "decision": decision.model_dump(mode="json"),
            "system_state": agent.get_system_state().model_dump(mode="json")
        }
        await manager.broadcast(payload)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(payment_simulator())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text() # Keep connection open
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.get("/")
def read_root():
    return {"status": "Agent is running"}

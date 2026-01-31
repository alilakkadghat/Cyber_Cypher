from typing import List, Dict
from models import PaymentTransaction, AgentDecision, ActionType, PaymentStatus, SystemState
from datetime import datetime
import uuid
import json
import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

# Load environment variables
load_dotenv()

# Configure Gemini
GENAI_API_KEY = os.getenv("GENAI_API_KEY")

class PaymentAgent:
    def __init__(self):
        self.transaction_history: List[PaymentTransaction] = []
        self.provider_stats: Dict[str, Dict[str, int]] = {} # provider -> {success: int, fail: int}
        self.decisions: List[AgentDecision] = []
        self.active_routing_rules: Dict[str, str] = {} # Source -> Target
        
        if not GENAI_API_KEY:
            print("WARNING: GENAI_API_KEY not found in environment variables.")
        
        # Initialize Gemini Client
        self.client = genai.Client(api_key=GENAI_API_KEY)

    def observe(self, transaction: PaymentTransaction):
        """Ingest a new transaction and update internal state."""
        self.transaction_history.append(transaction)
        
        # Keep history manageable
        if len(self.transaction_history) > 1000:
            self.transaction_history.pop(0)

        # Update stats
        if transaction.provider not in self.provider_stats:
            self.provider_stats[transaction.provider] = {"success": 0, "fail": 0}
        
        if transaction.status == PaymentStatus.SUCCESS:
            self.provider_stats[transaction.provider]["success"] += 1
        elif transaction.status == PaymentStatus.FAILURE:
            self.provider_stats[transaction.provider]["fail"] += 1

    def get_provider_health(self, provider: str) -> float:
        """Calculate success rate over the last 60 seconds."""
        now = datetime.now()
        recent_txns = [
            t for t in self.transaction_history 
            if t.provider == provider and (now - t.timestamp).total_seconds() <= 60
        ]
        
        if not recent_txns:
            return 1.0 # Default to healthy if no recent data
            
        success_count = sum(1 for t in recent_txns if t.status == PaymentStatus.SUCCESS)
        return success_count / len(recent_txns)

    def get_gemini_decision(self, transaction: PaymentTransaction) -> AgentDecision:
        """Use Gemini to reason about the transaction and decide on an action."""
        
        # 1. Gather Context
        provider_health = {p: self.get_provider_health(p) for p in ["Stripe", "PayPal", "Adyen"]}
        active_rules = self.active_routing_rules
        
        # 2. Construct Prompt
        prompt = f"""
        You are an AI Payment Operations Agent. Your goal is to maximize payment success rates.
        
        CONTEXT:
        - Transaction: {transaction.model_dump_json()}
        - Provider Health (Rolling 60s Success Rate): {json.dumps(provider_health)}
        - Active Routing Rules: {json.dumps(active_rules)}
        
        TASK:
        Analyze the transaction status and error code (if any) along with the provider health.
        Decide on the best action.
        
        RULES:
        1. If status is SUCCESS, usually NO_ACTION is needed.
        2. If status is FAILURE:
           - If error is TIMEOUT_504, consider RETRY_BACKOFF.
           - If provider health is low (< 0.7), consider REROUTE to a healthier provider.
           - If it's a random/isolated error, ALERT_OPS or NO_ACTION.
        3. REROUTE validation: Only reroute to a provider with health > 0.8.
        
        OUTPUT FORMAT:
        Return ONLY a JSON object matching this schema:
        {{
            "action_type": "REROUTE" | "RETRY_BACKOFF" | "NO_ACTION" | "ALERT_OPS",
            "target_provider": "Stripe" | "PayPal" | "Adyen" | null,
            "confidence_score": float (0.0 to 1.0),
            "reasoning": "string explanation"
        }}
        """
        
        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt,
                config=types.GenerateContentConfig(response_mime_type="application/json")
            )
            decision_data = json.loads(response.text)
            
            return AgentDecision(
                decision_id=str(uuid.uuid4()),
                related_transaction_id=transaction.transaction_id,
                action_type=ActionType(decision_data["action_type"]),
                target_provider=decision_data.get("target_provider"),
                confidence_score=decision_data["confidence_score"],
                reasoning=decision_data["reasoning"]
            )
        except Exception as e:
            print(f"Gemini Error: {e}")
            # Fallback to safe default
            return AgentDecision(
                decision_id=str(uuid.uuid4()),
                related_transaction_id=transaction.transaction_id,
                action_type=ActionType.NO_ACTION,
                confidence_score=0.0,
                reasoning=f"AI Reasoning failed: {e}"
            )

    def reason(self, transaction: PaymentTransaction) -> AgentDecision:
        """Analyze and decide using Gemini."""
        
        # 1. Check if we already have an active rule for this provider
        if transaction.provider in self.active_routing_rules:
            # We are already rerouting, no new decision needed unless we want to revert
            return AgentDecision(
                decision_id=str(uuid.uuid4()),
                action_type=ActionType.NO_ACTION,
                confidence_score=0.0,
                reasoning=f"Already rerouting {transaction.provider} to {self.active_routing_rules[transaction.provider]}",
            )
            
        # Quick exit for high-frequency success
        if transaction.status == PaymentStatus.SUCCESS:
             return AgentDecision(
                decision_id=str(uuid.uuid4()),
                related_transaction_id=transaction.transaction_id,
                action_type=ActionType.NO_ACTION,
                confidence_score=1.0,
                reasoning="Transaction successful.",
            )
        
        decision = self.get_gemini_decision(transaction)
        return self.apply_guardrails(decision)

    def apply_guardrails(self, decision: AgentDecision) -> AgentDecision:
        """Safety checks before executing a decision."""
        if decision.action_type == ActionType.REROUTE:
            target = decision.target_provider
            if not target:
                return decision # Should not happen
            
            # Guardrail 1: Don't reroute to a failing provider
            target_health = self.get_provider_health(target)
            if target_health < 0.8:
                decision.action_type = ActionType.ALERT_OPS
                decision.reasoning += f" [GUARDRAIL] Create Reroute blocked: Target {target} is also unhealthy ({target_health:.2f})."
                return decision

        return decision

    def execute_action(self, decision: AgentDecision):
        """Execute the approved action."""
        if decision.action_type == ActionType.REROUTE and decision.target_provider:
            # "Act" by updating the routing table
            source_provider = None
            # Find which provider triggered this (simplified lookup via transaction probably needed, but here assuming we know via context or simple map)
            # In a real system, decision would carry the source. 
            # For this demo, let's just use the fact that we create reroutes based on the failing provider logic.
            pass 
            # Actually, we need the source provider in the decision to make this work well.
            # But the 'reason' function generates it.
            # We will rely on the caller to handle specific routing updates or add source to decision.
            
    def set_routing_rule(self, source: str, target: str):
        self.active_routing_rules[source] = target

    def get_system_state(self) -> SystemState:
        # Check if our active rules are working (Learning/Feedback)
        self.evaluate_active_rules()
        
        health_map = {p: self.get_provider_health(p) for p in self.provider_stats}
        return SystemState(
            current_health="Degraded" if any(r < 0.7 for r in health_map.values()) else "Healthy",
            provider_health=health_map,
            active_routing_rules=self.active_routing_rules
        )

    def evaluate_active_rules(self):
        """Check if active reroutes are improving the situation (Basic Learning)."""
        to_remove = []
        for source, target in self.active_routing_rules.items():
            # If target is now also failing, our decision was bad. Revert!
            target_health = self.get_provider_health(target)
            if target_health < 0.6:
                # Decision failed
                print(f"[LEARNING] Reroute {source}->{target} is failing (Target Health: {target_health:.2f}). Reverting.")
                to_remove.append(source)
            
            # In a real system, we'd also check if source recovered by probing it.
            # Here, we keep the rule until target fails.
            
        for source in to_remove:
            del self.active_routing_rules[source]


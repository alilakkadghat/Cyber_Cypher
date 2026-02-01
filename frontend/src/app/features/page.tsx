"use client";

import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Activity,
    Shield,
    Zap,
    AlertTriangle,
    CheckCircle,
    XCircle,
    Server,
    ArrowRightLeft,
    Clock
} from 'lucide-react';

// --- Types ---
interface PaymentTransaction {
    transaction_id: string;
    amount: number;
    currency: string;
    provider: string;
    status: "SUCCESS" | "FAILURE";
    error_code: string | null;
    latency_ms: number;
    timestamp: string;
    payment_method: string;
}

interface AgentDecision {
    decision_id: string;
    related_transaction_id?: string;
    action_type: "NO_ACTION" | "REROUTE" | "RETRY_BACKOFF" | "ALERT_OPS";
    target_provider?: string;
    confidence_score: number;
    reasoning: string;
}

interface SystemState {
    current_health: string;
    provider_health: Record<string, number>;
    active_routing_rules: Record<string, string>;
}

// --- Components ---

const StatCard = ({ title, value, subtext, icon: Icon, color }: any) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm"
    >
        <div className="flex items-start justify-between mb-4">
            <div>
                <h3 className="text-white/60 text-sm font-medium">{title}</h3>
                <div className="text-2xl font-bold text-white mt-1">{value}</div>
            </div>
            <div className={`p-3 rounded-xl bg-${color}-500/10 text-${color}-400`}>
                <Icon size={20} />
            </div>
        </div>
        {subtext && <div className="text-xs text-white/40">{subtext}</div>}
    </motion.div>
);

const TransactionRow = ({ txn }: { txn: PaymentTransaction }) => {
    const isSuccess = txn.status === "SUCCESS";
    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-xl mb-2 hover:bg-white/10 transition-colors"
        >
            <div className="flex items-center gap-4">
                <div className={`p-2 rounded-full ${isSuccess ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {isSuccess ? <CheckCircle size={16} /> : <XCircle size={16} />}
                </div>
                <div>
                    <div className="text-white font-medium text-sm flex items-center gap-2">
                        {txn.provider}
                        <span className="text-xs text-white/40">via {txn.payment_method}</span>
                    </div>
                    <div className="text-white/40 text-xs font-mono">{txn.transaction_id.slice(0, 8)}...</div>
                </div>
            </div>
            <div className="text-right">
                <div className="text-white font-mono font-medium">
                    {txn.currency} {txn.amount.toFixed(2)}
                </div>
                <div className="text-xs flex items-center justify-end gap-1 text-white/40">
                    <Clock size={10} /> {txn.latency_ms}ms
                </div>
            </div>
        </motion.div>
    );
};

const DecisionLog = ({ decision }: { decision: AgentDecision }) => {
    let color = "blue";
    if (decision.action_type === "REROUTE") color = "purple";
    if (decision.action_type === "ALERT_OPS") color = "red";
    if (decision.action_type === "NO_ACTION") color = "gray";

    if (decision.action_type === "NO_ACTION") return null; // Filter out noise

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-4 rounded-xl border-l-4 mb-3 bg-white/5 border-${color}-500 backdrop-blur-sm`}
        >
            <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold px-2 py-1 rounded bg-${color}-500/20 text-${color}-400`}>
                    {decision.action_type}
                </span>
                <span className="text-xs text-white/40">Confidence: {(decision.confidence_score * 100).toFixed(0)}%</span>
            </div>
            <p className="text-sm text-white/80">{decision.reasoning}</p>
            {decision.target_provider && (
                <div className="mt-2 text-xs flex items-center gap-1 text-white/60">
                    <ArrowRightLeft size={12} /> Rerouting to <span className="text-white font-medium">{decision.target_provider}</span>
                </div>
            )}
        </motion.div>
    );
};

export default function FeaturesDashboard() {
    const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
    const [decisions, setDecisions] = useState<AgentDecision[]>([]);
    const [systemState, setSystemState] = useState<SystemState | null>(null);
    const [connected, setConnected] = useState(false);

    // WebSocket
    useEffect(() => {
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws";
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => setConnected(true);
        ws.onclose = () => setConnected(false);
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === "new_transaction") {
                setTransactions(prev => [data.transaction, ...prev].slice(0, 10)); // Keep last 10
                setDecisions(prev => [data.decision, ...prev].slice(0, 20)); // Keep last 20
                setSystemState(data.system_state);
            }
        };

        return () => ws.close();
    }, []);

    // Calculate generic stats
    const successRate = transactions.length > 0
        ? (transactions.filter(t => t.status === "SUCCESS").length / transactions.length) * 100
        : 100;

    const avgLatency = transactions.length > 0
        ? transactions.reduce((acc, curr) => acc + curr.latency_ms, 0) / transactions.length
        : 0;

    return (
        <main className="min-h-screen bg-[#0F0F16] pt-28 pb-12 px-6">
            <div className="max-w-7xl mx-auto">

                {/* Header */}
                <div className="flex items-center justify-between mb-12">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Agent Features Dashboard</h1>
                        <p className="text-white/60">Real-time monitoring of the autonomous payment agent.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                        <span className="text-white/60 text-sm font-mono">
                            {connected ? "LIVE CONNECTION" : "DISCONNECTED"}
                        </span>
                    </div>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">

                    {/* Stat Cards */}
                    <StatCard
                        title="System Health"
                        value={systemState?.current_health || "Unknown"}
                        icon={Activity}
                        color={systemState?.current_health === "Healthy" ? "green" : "red"}
                        subtext="Overall agent status assessment"
                    />
                    <StatCard
                        title="Success Rate (Last 10)"
                        value={`${successRate.toFixed(1)}%`}
                        icon={Shield}
                        color="blue"
                        subtext="Moving average of recent txns"
                    />
                    <StatCard
                        title="Avg Latency"
                        value={`${avgLatency.toFixed(0)}ms`}
                        icon={Zap}
                        color="yellow"
                        subtext="Network performance metric"
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* Activity Feed */}
                    <div className="lg:col-span-2">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <Server size={20} className="text-blue-500" />
                                Live Transactions
                            </h2>
                            <span className="text-xs font-mono text-white/40">STREAMING</span>
                        </div>

                        <div className="space-y-0">
                            <AnimatePresence>
                                {transactions.map((txn) => (
                                    <TransactionRow key={txn.transaction_id} txn={txn} />
                                ))}
                                {transactions.length === 0 && (
                                    <div className="text-white/20 text-center py-12">Waiting for traffic...</div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Agent Decisions */}
                    <div>
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <AlertTriangle size={20} className="text-purple-500" />
                                Decision Logic
                            </h2>
                        </div>

                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5 min-h-[400px]">
                            <AnimatePresence>
                                {decisions.map((d) => (
                                    <DecisionLog key={d.decision_id} decision={d} />
                                ))}
                                {decisions.filter(d => d.action_type !== "NO_ACTION").length === 0 && (
                                    <div className="text-white/20 text-center py-12 text-sm">
                                        Agent is monitoring. <br />No interventions yet.
                                    </div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Active Rules */}
                        {systemState?.active_routing_rules && Object.keys(systemState.active_routing_rules).length > 0 && (
                            <div className="mt-6">
                                <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-wider">Active Reroutes</h3>
                                {Object.entries(systemState.active_routing_rules).map(([source, target]) => (
                                    <div key={source} className="flex items-center gap-2 text-sm text-yellow-400 bg-yellow-400/10 px-3 py-2 rounded-lg border border-yellow-400/20">
                                        <AlertTriangle size={14} />
                                        <span>{source} ➔ {target}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}

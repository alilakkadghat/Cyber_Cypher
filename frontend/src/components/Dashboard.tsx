"use client";

import { useEffect, useState, useRef } from 'react';
import RealTimeChart from '@/components/RealTimeChart';
import { Activity, ShieldAlert, CheckCircle, XCircle, Server, Zap } from 'lucide-react';
import Navbar from './Navbar';
import ScrollSequence from './ScrollSequence';

interface DashboardProps {
    hero: React.ReactNode;
}

export default function Dashboard({ hero }: DashboardProps) {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [decisions, setDecisions] = useState<any[]>([]);
    const [systemState, setSystemState] = useState<any>({});
    const [chartData, setChartData] = useState<any[]>([]);
    const chartDataRef = useRef<any[]>([]); // Ref to keep track without dependency loops

    useEffect(() => {
        // Use env var or default to localhost
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws';
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('Connected to Payment Agent Brain');
        };

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'new_transaction') {
                handleNewTransaction(data);
            }
        };

        setSocket(ws);

        return () => {
            ws.close();
        };
    }, []);

    const handleNewTransaction = (data: any) => {
        const { transaction, decision, system_state } = data;

        // Update Logs (keep last 20)
        setTransactions(prev => [transaction, ...prev].slice(0, 20));
        setDecisions(prev => [decision, ...prev].slice(0, 20));
        setSystemState(system_state);

        // Update Chart Data
        const now = new Date();
        const timeStr = now.toLocaleTimeString();

        // We need to aggregate success/fail per provider for the chart
        // For this simple demo, we will just plot the failure rates from system_state
        // system_state.provider_health is a dict of success rates (0.0 to 1.0)

        const newPoint = {
            time: timeStr,
            Stripe: (1 - (system_state.provider_health?.Stripe || 1)) * 100, // Plot Failure Rate %
            PayPal: (1 - (system_state.provider_health?.PayPal || 1)) * 100,
            Adyen: (1 - (system_state.provider_health?.Adyen || 1)) * 100,
        };

        const currentData = chartDataRef.current;
        const newData = [...currentData, newPoint].slice(-30); // Keep last 30 points
        chartDataRef.current = newData;
        setChartData(newData);
    };

    return (
        <main className="min-h-screen bg-[#242435] text-white/90 font-sans selection:bg-purple-500/30">
            <Navbar />

            {/* Hero Section */}
            <section className="pt-32 pb-10 px-4 md:px-8 relative z-10 max-w-7xl mx-auto">
                {hero}

                <div className="text-center mt-[-50px] relative z-20 pointer-events-none">
                    <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60 mb-6 pb-2">
                        Future of Payments
                    </h1>
                    <p className="text-lg text-white/60 max-w-2xl mx-auto">
                        Experience the next generation of financial agentic systems.
                    </p>
                </div>
            </section>

            {/* Scroll Sequence Section */}
            <ScrollSequence />

            {/* Live Dashboard Section */}
            <section id="demo" className="py-20 px-8 max-w-7xl mx-auto">
                <div className="mb-10">
                    <h2 className="text-3xl font-bold text-white mb-2">Live Agent Status</h2>
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${socket ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                        <span className="text-sm text-gray-400">{socket ? 'System Online' : 'Connecting...'}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Col: Metrics & Chart */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Top Metrics Cards */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-sm">
                                <div className="flex items-center gap-2 text-white/50 mb-2">
                                    <Activity size={16} />
                                    <span className="text-xs uppercase tracking-wider">System Health</span>
                                </div>
                                <div className={`text-2xl font-bold ${systemState.current_health === 'Healthy' ? 'text-green-400' : 'text-red-400'}`}>
                                    {systemState.current_health || 'Initializing...'}
                                </div>
                            </div>

                            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-sm">
                                <div className="flex items-center gap-2 text-white/50 mb-2">
                                    <Zap size={16} />
                                    <span className="text-xs uppercase tracking-wider">Latest Latency</span>
                                </div>
                                <div className="text-2xl font-bold text-white">
                                    {transactions[0]?.latency_ms || 0} <span className="text-sm text-white/40">ms</span>
                                </div>
                            </div>

                            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-sm">
                                <div className="flex items-center gap-2 text-white/50 mb-2">
                                    <Server size={16} />
                                    <span className="text-xs uppercase tracking-wider">Active Providers</span>
                                </div>
                                <div className="text-2xl font-bold text-white">
                                    3
                                </div>
                            </div>
                        </div>

                        {/* Main Chart */}
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                            <RealTimeChart data={chartData} />
                        </div>

                        {/* Transaction Feed */}
                        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                            <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                                <h3 className="font-semibold text-sm text-white/80">Live Transaction Stream</h3>
                            </div>
                            <div className="max-h-60 overflow-y-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-white/40 uppercase bg-black/20">
                                        <tr>
                                            <th className="px-6 py-3">Time</th>
                                            <th className="px-6 py-3">Provider</th>
                                            <th className="px-6 py-3">Amount</th>
                                            <th className="px-6 py-3">Status</th>
                                            <th className="px-6 py-3">Latency</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {transactions.map((tx) => (
                                            <tr key={tx.transaction_id} className="hover:bg-white/5 transition-colors">
                                                <td className="px-6 py-3 text-white/60">{new Date(tx.timestamp).toLocaleTimeString()}</td>
                                                <td className="px-6 py-3 font-medium">{tx.provider}</td>
                                                <td className="px-6 py-3 font-mono text-white/80">${tx.amount.toFixed(2)}</td>
                                                <td className="px-6 py-3">
                                                    {tx.status === 'SUCCESS' ? (
                                                        <span className="inline-flex items-center gap-1 text-green-400 text-xs px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
                                                            <CheckCircle size={12} /> Success
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-red-400 text-xs px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20">
                                                            <XCircle size={12} /> {tx.error_code || 'Failed'}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-3 text-white/60">{tx.latency_ms}ms</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Right Col: Agent Actions */}
                    <div className="lg:col-span-1">
                        <div className="bg-white/5 border border-white/10 rounded-2xl h-full flex flex-col backdrop-blur-sm">
                            <div className="px-6 py-4 border-b border-white/10 bg-white/5">
                                <h3 className="font-semibold text-sm text-blue-300 flex items-center gap-2">
                                    <ShieldAlert size={16} />
                                    Agent Logic & Decisions
                                </h3>
                            </div>
                            <div className="flex-1 max-h-[600px] overflow-y-auto p-6 space-y-4">
                                {decisions.map((decision) => (
                                    <div key={decision.decision_id} className="p-4 rounded-xl border border-white/10 bg-black/20 relative overflow-hidden group hover:border-white/20 transition-all">
                                        {decision.action_type !== 'NO_ACTION' && (
                                            <div className="absolute top-0 left-0 w-1 h-full bg-yellow-500" />
                                        )}

                                        <div className="flex justify-between items-start mb-3">
                                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${decision.action_type === 'NO_ACTION' ? 'bg-white/10 text-white/50' : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                                                }`}>
                                                {decision.action_type}
                                            </span>
                                            <span className="text-xs text-white/40">{(decision.confidence_score * 100).toFixed(0)}% Conf</span>
                                        </div>

                                        <p className="text-sm text-white/80 mb-3 leading-relaxed">
                                            {decision.reasoning}
                                        </p>

                                        {decision.target_provider && (
                                            <div className="text-xs text-blue-300 mt-2 flex items-center gap-1 p-2 rounded bg-blue-500/10 border border-blue-500/20">
                                                <span>➔ Rerouting to:</span>
                                                <span className="font-semibold">{decision.target_provider}</span>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {decisions.length === 0 && (
                                    <div className="text-center text-white/30 py-10">
                                        Waiting for signals...
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </section>
        </main>
    );
}

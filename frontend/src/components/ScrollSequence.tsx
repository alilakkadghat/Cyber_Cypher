"use client";

import React, { useRef, useEffect, useState } from 'react';
import { useScroll, useTransform, useSpring, motion } from 'framer-motion';

interface ScrollSequenceProps {
    images?: string[]; // Optional: Array of image URLs. If not provided, we draw a dynamic placeholder.
}

export default function ScrollSequence({ images = [] }: ScrollSequenceProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [loading, setLoading] = useState(false); // In a real scenario, we'd preload images here

    // Track scroll progress relative to the container
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start start", "end end"], // Animation runs while container is in view (sticky)
    });

    // Smooth out the scroll progress
    const smoothProgress = useSpring(scrollYProgress, {
        stiffness: 100,
        damping: 30,
        restDelta: 0.001
    });

    const frameCount = images.length > 0 ? images.length : 60; // Default to 60 frames if no images

    // Transform scroll progress (0-1) to frame index (0 - frameCount)
    // We use a small buffer to ensure we reach the last frame
    const frameIndex = useTransform(smoothProgress, [0, 1], [0, frameCount - 1]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Handle high-DPI displays
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();

        // Set actual size in memory (scaled to account for extra pixel density)
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;

        // Scale logic
        ctx.scale(dpr, dpr);

        // Render loop triggered by frameIndex changes
        const unsubscribe = frameIndex.on("change", (latest) => {
            const currentFrame = Math.round(latest);

            // Clear canvas
            ctx.clearRect(0, 0, rect.width, rect.height);

            if (images.length > 0) {
                // Render Image Logic (Placeholder as we don't have actual images yet)
                // In a real implementation: ctx.drawImage(loadedImages[currentFrame], ...);
            } else {
                // Rende Placeholder Procedural Animation (Rotating/Scaling shape)
                const progress = currentFrame / frameCount;

                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                const maxRadius = Math.min(rect.width, rect.height) * 0.35;

                ctx.save();
                ctx.translate(centerX, centerY);

                // Rotate entire scene based on scroll
                ctx.rotate(progress * Math.PI * 2);

                // Draw "Product" (A glowing orb that assembles)
                const particleCount = 20;
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * Math.PI * 2;
                    const orbitRadius = maxRadius * (1 - progress); // Contract as we scroll (assemble effect)
                    const size = 5 + (progress * 15); // Particles grow

                    const x = Math.cos(angle) * orbitRadius;
                    const y = Math.sin(angle) * orbitRadius;

                    ctx.beginPath();
                    ctx.arc(x, y, size, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(100, 200, 255, ${0.5 + progress * 0.5})`;
                    ctx.shadowBlur = 20 * progress;
                    ctx.shadowColor = "cyan";
                    ctx.fill();
                }

                // Core Object
                ctx.beginPath();
                ctx.arc(0, 0, maxRadius * 0.4 * progress, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${progress})`;
                ctx.shadowBlur = 50;
                ctx.shadowColor = "white";
                ctx.fill();

                ctx.restore();
            }
        });

        return () => unsubscribe();
    }, [frameIndex, images]);

    return (
        <div ref={containerRef} className="h-[300vh] relative bg-[#242435]"> {/* 300vh to give scroll space */}
            <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">

                {/* Scroll To Explore Indicator */}
                <motion.div
                    style={{ opacity: useTransform(scrollYProgress, [0, 0.1], [1, 0]) }}
                    className="absolute bottom-10 flex flex-col items-center gap-2 text-white/50 z-10"
                >
                    <span className="text-xs uppercase tracking-widest">Scroll to Explore</span>
                    <div className="w-[1px] h-12 bg-gradient-to-b from-white/50 to-transparent" />
                </motion.div>

                <canvas
                    ref={canvasRef}
                    className="w-full h-full max-w-4xl max-h-screen object-contain"
                />

                {/* Text Overlay Beats */}
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-center items-center text-center">

                    <motion.div
                        style={{
                            opacity: useTransform(scrollYProgress, [0.1, 0.2, 0.3], [0, 1, 0]),
                            y: useTransform(scrollYProgress, [0.1, 0.3], [50, -50])
                        }}
                        className="absolute"
                    >
                        <h2 className="text-4xl md:text-6xl font-bold text-white mb-4">Origins.</h2>
                        <p className="text-white/60 text-xl">Where it all begins.</p>
                    </motion.div>

                    <motion.div
                        style={{
                            opacity: useTransform(scrollYProgress, [0.4, 0.5, 0.6], [0, 1, 0]),
                            y: useTransform(scrollYProgress, [0.4, 0.6], [50, -50])
                        }}
                        className="absolute"
                    >
                        <h2 className="text-4xl md:text-6xl font-bold text-white mb-4">Assembly.</h2>
                        <p className="text-white/60 text-xl">Precision engineering.</p>
                    </motion.div>

                    <motion.div
                        style={{
                            opacity: useTransform(scrollYProgress, [0.7, 0.8, 0.9], [0, 1, 0]),
                            y: useTransform(scrollYProgress, [0.7, 0.9], [50, -50])
                        }}
                        className="absolute"
                    >
                        <h2 className="text-4xl md:text-6xl font-bold text-white mb-4">Launch.</h2>
                        <p className="text-white/60 text-xl">Ready for the world.</p>
                    </motion.div>

                </div>

            </div>
        </div>
    );
}

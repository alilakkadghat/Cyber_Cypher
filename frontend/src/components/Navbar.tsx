"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

const navLinks = [
    { name: 'Features', href: '/features' },
    { name: 'Solutions', href: '#solutions' },
    { name: 'Enterprise', href: '#enterprise' },
    { name: 'Pricing', href: '#pricing' },
];

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <motion.nav
                initial={{ y: -100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-5xl"
            >
                <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-full px-6 py-4 flex items-center justify-between shadow-2xl shadow-purple-900/20">

                    {/* Logo */}
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                            <span className="font-bold text-white">C</span>
                        </div>
                        <span className="font-bold text-lg text-white tracking-tight">S.P.O.C</span>
                    </div>

                    {/* Desktop Links */}
                    <div className="hidden md:flex items-center gap-8">
                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.href}
                                className="text-white/70 hover:text-white text-sm font-medium transition-colors relative group"
                            >
                                {link.name}
                                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-400 transition-all group-hover:w-full" />
                            </a>
                        ))}
                    </div>

                    {/* CTA & Mobile Menu Toggle */}
                    <div className="flex items-center gap-4">
                        <button className="hidden md:flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-5 py-2 rounded-full text-sm font-medium transition-all border border-white/5 disabled:opacity-50">
                            Get Started <ChevronRight size={14} />
                        </button>

                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="md:hidden text-white/80 hover:text-white p-2"
                        >
                            {isOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </motion.nav>

            {/* Mobile Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed inset-0 z-40 bg-[#242435]/95 backdrop-blur-xl md:hidden flex flex-col items-center justify-center space-y-8"
                    >
                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.href}
                                onClick={() => setIsOpen(false)}
                                className="text-2xl font-bold text-white hover:text-blue-400 transition-colors"
                            >
                                {link.name}
                            </a>
                        ))}
                        <button className="mt-8 bg-blue-600 px-8 py-3 rounded-full text-white font-bold">
                            Get Started Now
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

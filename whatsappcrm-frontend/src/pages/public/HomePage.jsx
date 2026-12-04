import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
    Globe2, CheckCircle2, ArrowRight, Bot, Zap, MessageSquare, 
    Target, Shield, Users, Facebook, Smartphone, BrainCircuit, 
    Activity, BarChart3, Clock, Sparkles, TrendingUp, Bell, Star,
    Search
} from 'lucide-react';

const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
        opacity: 1, 
        y: 0,
        transition: { duration: 0.45, ease: "easeOut" }
    }
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.05
        }
    }
};

const HomePage = () => {
    const navigate = useNavigate();
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e) => {
            setMousePosition({
                x: e.clientX,
                y: e.clientY
            });
        };
        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    return (
        <div className="w-full text-[#182B36] overflow-hidden font-sans selection:bg-[#0085F5]/20">
            {/* --- HERO SECTION --- */}
            <section className="relative min-h-0 pt-6 sm:pt-10 md:pt-12 xl:pt-14 pb-4 md:pb-12 lg:pb-14 flex items-start xl:items-center justify-center overflow-hidden">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-12 items-center">
                        
                        {/* LEFT COLUMN: Hero Content */}
                        <motion.div 
                            initial="hidden" animate="visible" variants={staggerContainer}
                            className="text-left space-y-5 sm:space-y-6 relative"
                        >
                            {/* Floating New Lead Glass Pill */}
                            <motion.div 
                                animate={{ y: [-5, 5, -5] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                                className="absolute -top-9 right-12 glass-pill px-3.5 py-1.5 rounded-2xl hidden md:flex items-center gap-2.5 z-20"
                            >
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0085F5] to-[#61C1F5] p-[1.5px]">
                                    <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
                                        <Users size={12} className="text-[#0085F5]"/>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] text-[#486581] font-bold uppercase tracking-wider">New Lead</p>
                                    <p className="text-xs font-bold text-[#182B36]">Rahul Sharma</p>
                                </div>
                            </motion.div>

                            {/* Intelligent Engine Badge */}
                            <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill text-[#0085F5] text-xs font-semibold tracking-wide">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0085F5] opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0085F5]"></span>
                                </span>
                                Omnichannel Automation Platform
                            </motion.div>
                            
                            {/* Clean Hero Headline (Zero Rectangular Box, Perfectly Unified Typography) */}
                            <motion.h1 
                                variants={fadeInUp} 
                                className="hero-title font-bold text-[#182B36] tracking-tight no-shadow"
                            >
                                Supercharge your <br />
                                <span className="text-[#0085F5]">
                                    Customer Engagement
                                </span>
                            </motion.h1>
                            
                            {/* Balanced Subtitle with High Readability */}
                            <motion.p variants={fadeInUp} className="hero-paragraph text-[#334E68] font-normal max-w-xl leading-relaxed no-shadow">
                                The ultimate AI-powered software platform. Capture leads from Google, Meta Ads, and your Website instantly. Automate omnichannel workflows and boost conversions organically.
                            </motion.p>
                            
                            {/* Action Buttons */}
                            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                                <button 
                                    type="button"
                                    onClick={() => navigate('/login')} 
                                    className="glass-button-primary w-full sm:w-auto min-h-[44px] px-6 sm:px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap text-center flex items-center justify-center gap-2 sm:gap-2.5 active:scale-95"
                                >
                                    <span className="font-bold uppercase tracking-wider">Access Portal</span>
                                    <ArrowRight size={16} className="shrink-0" />
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => navigate('/contact')} 
                                    className="glass-button-secondary w-full sm:w-auto min-h-[44px] px-6 sm:px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap text-center flex flex-row-reverse sm:flex-row items-center justify-center gap-2 sm:gap-2.5 active:scale-95"
                                >
                                    <Bot size={16} className="text-[#0085F5] shrink-0" />
                                    <span className="font-bold uppercase tracking-wider">Apply Now</span>
                                </button>
                            </motion.div>

                            {/* Unverified uptime/reach/performance claims commented out per client scope cleanup:
                            <motion.div variants={fadeInUp} className="pt-6 border-t border-white/70 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold text-[#334E68]">
                                <div className="flex flex-col gap-1"><CheckCircle2 size={15} className="text-[#10B981]" /> <span className="text-[#182B36] font-bold">99.9%</span> <span className="text-[10px] text-[#486581] uppercase font-bold tracking-wider">Uptime SLA</span></div>
                                <div className="flex flex-col gap-1"><Globe2 size={15} className="text-[#0085F5]" /> <span className="text-[#182B36] font-bold">50+</span> <span className="text-[10px] text-[#486581] uppercase font-bold tracking-wider">Countries</span></div>
                                <div className="flex flex-col gap-1"><Zap size={15} className="text-[#F59E0B]" /> <span className="text-[#182B36] font-bold">0.2s</span> <span className="text-[10px] text-[#486581] uppercase font-bold tracking-wider">Response</span></div>
                                <div className="flex flex-col gap-1"><Shield size={15} className="text-[#8B5CF6]" /> <span className="text-[#182B36] font-bold">256-bit</span> <span className="text-[10px] text-[#486581] uppercase font-bold tracking-wider">Security</span></div>
                            </motion.div>
                            */}
                        </motion.div>

                        {/* RIGHT COLUMN: Frosted Glass Dashboard Mockup matching Client Reference */}
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}
                            className="relative w-full h-[510px] hidden xl:block"
                        >
                            {/* Main Frosted Glass Window */}
                            <div className="absolute right-0 top-14 w-[95%] h-[420px] glass-card rounded-[28px] flex flex-col overflow-hidden z-10">
                                {/* Top Search and Control Bar */}
                                <div className="h-12 border-b border-white/70 flex items-center px-5 justify-between bg-white/45">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/80"></div>
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/80"></div>
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#10B981]/80"></div>
                                    </div>
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white/80 border border-white/90 rounded-xl text-xs text-[#486581] w-64">
                                        <Search size={13} className="text-[#486581]"/>
                                        <span className="text-[11px] font-semibold text-[#486581]">Search contacts, leads, campaigns...</span>
                                    </div>
                                    <div className="w-12" aria-hidden="true" />
                                </div>

                                {/* Content Grid Area */}
                                <div className="flex-1 p-4 grid grid-cols-3 gap-4">
                                    {/* Left Channel List */}
                                    <div className="col-span-1 space-y-2">
                                        {[
                                            { name: "WhatsApp API", msg: "New inquiry from customer", icon: <Smartphone size={13} className="text-[#10B981]"/>, bg: "bg-[#EAF8F1]" },
                                            { name: "Facebook Ads", msg: "Lead form submitted", icon: <Facebook size={13} className="text-[#0085F5]"/>, bg: "bg-[#EAF5FE]" },
                                            { name: "AI Sales Agent", msg: "Auto-qualified lead", icon: <Bot size={13} className="text-[#8B5CF6]"/>, bg: "bg-[#F3E8FF]" },
                                            { name: "Google Sheets", msg: "New row synced to CRM", icon: <Globe2 size={13} className="text-[#F59E0B]"/>, bg: "bg-[#FEF7EC]" }
                                        ].map((item, i) => (
                                            <div key={i} className="bg-white/75 border border-white/90 rounded-xl p-2.5 flex items-center gap-2.5 hover:bg-white transition-all cursor-pointer">
                                                <div className={`w-7 h-7 rounded-lg ${item.bg} flex-shrink-0 flex items-center justify-center`}>
                                                    {item.icon}
                                                </div>
                                                <div className="flex-1 overflow-hidden">
                                                    <div className="text-[11px] font-bold text-[#182B36] truncate">{item.name}</div>
                                                    <div className="text-[10px] text-[#486581] font-semibold truncate">{item.msg}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Right KPI & Chart Area */}
                                    <div className="col-span-2 flex flex-col gap-3">
                                        <div className="grid grid-cols-2 gap-3 h-20">
                                            <div className="glass-card-ice rounded-xl p-3 flex flex-col justify-center">
                                                <span className="text-[10px] text-[#0085F5] font-bold uppercase tracking-wider leading-tight">Lead Automation</span>
                                                <span className="text-[15px] font-bold text-[#182B36] leading-snug mt-0.5">Multi-Channel</span>
                                                <span className="text-[10px] text-[#486581] font-semibold leading-tight mt-0.5">Unified Lead Capture</span>
                                            </div>
                                            <div className="bg-[#EAF8F1]/85 border border-white/90 rounded-xl p-3 flex flex-col justify-center">
                                                <span className="text-[10px] text-[#059669] font-bold uppercase tracking-wider leading-tight">AI Automation</span>
                                                <span className="text-[15px] font-bold text-[#182B36] leading-snug mt-0.5">Smart Workflows</span>
                                                <span className="text-[10px] text-[#486581] font-semibold leading-tight mt-0.5">Automated Follow-ups</span>
                                            </div>
                                        </div>

                                        {/* Chart Preview Box - Polished, Unclipped Area & Stroke Curve */}
                                        <div className="flex-1 bg-white/75 rounded-xl border border-white/85 p-3.5 relative overflow-hidden flex flex-col justify-between">
                                            <div className="flex justify-between items-center text-xs">
                                                <div>
                                                    <span className="text-[11px] font-bold text-[#182B36] block">Performance Trend</span>
                                                    <span className="text-[10px] text-[#486581] font-semibold">Weekly Inquiry Volume</span>
                                                </div>
                                                <span className="text-[10px] font-bold text-[#0085F5] bg-[#EAF5FE] px-2.5 py-0.5 rounded-full border border-[#0085F5]/20 flex items-center gap-1 shrink-0">
                                                    Illustrative Preview
                                                </span>
                                            </div>
                                            
                                            {/* Clean Unclipped Curve with ViewBox Padding */}
                                            <div className="relative h-28 w-full mt-2">
                                                <svg className="w-full h-full overflow-visible" viewBox="0 0 280 90" preserveAspectRatio="none">
                                                    <defs>
                                                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="#0085F5" stopOpacity="0.22" />
                                                            <stop offset="100%" stopColor="#0085F5" stopOpacity="0.00" />
                                                        </linearGradient>
                                                    </defs>
                                                    {/* Subtle Horizontal Reference Grid Lines */}
                                                    <line x1="0" y1="25" x2="280" y2="25" stroke="rgba(24, 43, 54, 0.05)" strokeDasharray="3 3" />
                                                    <line x1="0" y1="55" x2="280" y2="55" stroke="rgba(24, 43, 54, 0.05)" strokeDasharray="3 3" />
                                                    <line x1="0" y1="80" x2="280" y2="80" stroke="rgba(24, 43, 54, 0.08)" />

                                                    {/* Smooth Fill Area with Soft Gradient (No Stroke on fill polygon) */}
                                                    <path 
                                                        d="M 5 62 C 45 58, 70 38, 110 46 C 150 54, 185 24, 230 20 C 255 18, 268 12, 275 8 L 275 80 L 5 80 Z" 
                                                        fill="url(#chartGradient)" 
                                                    />
                                                    {/* Elegant Main Curve Line Only */}
                                                    <path 
                                                        d="M 5 62 C 45 58, 70 38, 110 46 C 150 54, 185 24, 230 20 C 255 18, 268 12, 275 8" 
                                                        fill="none" 
                                                        stroke="#0085F5" 
                                                        strokeWidth="2.5" 
                                                        strokeLinecap="round" 
                                                        strokeLinejoin="round" 
                                                    />
                                                    {/* Focal Active Data Point Indicator */}
                                                    <circle cx="275" cy="8" r="4" fill="#0085F5" stroke="#ffffff" strokeWidth="2" />
                                                </svg>
                                            </div>
                                            
                                            {/* Day Axis */}
                                            <div className="flex justify-between items-center text-[9px] font-semibold text-[#486581] pt-1 px-1">
                                                <span>Mon</span>
                                                <span>Tue</span>
                                                <span>Wed</span>
                                                <span>Thu</span>
                                                <span>Fri</span>
                                                <span>Sat</span>
                                                <span>Today</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Overlapping Floating Notification Pill */}
                            <motion.div 
                                animate={{ y: [-5, 5, -5] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                className="absolute -top-5 right-4 glass-card rounded-2xl p-3.5 z-20 w-60 flex items-start gap-3"
                            >
                                <div className="w-8 h-8 rounded-xl bg-[#EAF5FE] flex items-center justify-center text-[#0085F5] flex-shrink-0">
                                    <Bell size={15} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-[#0085F5] uppercase tracking-wider">Meta Ad Lead (Sample)</p>
                                    <p className="text-xs font-semibold text-[#182B36] leading-tight mt-0.5">Priya requested product pricing details</p>
                                    <span className="inline-block mt-1.5 px-2 py-0.5 bg-[#EAF8F1] text-[#059669] text-[9px] rounded-md font-bold uppercase border border-[#10B981]/25">Auto-Replied</span>
                                </div>
                            </motion.div>

                            {/* Floating Smart Automation Pill */}
                            <motion.div 
                                animate={{ y: [5, -5, 5] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                                className="absolute bottom-1 -left-3 glass-card rounded-2xl p-3 z-30 w-52 flex items-center gap-3"
                            >
                                <div className="w-10 h-10 rounded-xl bg-[#EAF5FE] border border-[#0085F5]/20 flex items-center justify-center text-[#0085F5] flex-shrink-0">
                                    <Zap size={18} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold text-[#486581] uppercase tracking-wider leading-tight">Smart Automation</p>
                                    <p className="text-xs font-bold text-[#059669] flex items-center gap-1 mt-0.5">
                                        <CheckCircle2 size={12} className="shrink-0" />
                                        <span>Workflow Enabled</span>
                                    </p>
                                </div>
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* --- TRUSTED INSTITUTIONS MARQUEE (Commented out: unnecessary university branding / unverified affiliations) ---
            <div className="py-5 border-y border-white/70 bg-white/40 backdrop-blur-md overflow-hidden relative">
                <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#D8EFFC] to-transparent z-10 pointer-events-none"></div>
                <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#C6E8FB] to-transparent z-10 pointer-events-none"></div>
                <div className="flex gap-14 items-center w-max animate-[scroll_30s_linear_infinite]">
                    {[...Array(2)].map((_, idx) => (
                        <React.Fragment key={idx}>
                            <div className="text-[#182B36] font-bold uppercase tracking-widest text-xs flex items-center gap-2"><Star size={13} className="text-[#F59E0B] fill-[#F59E0B]"/> Harvard Univ</div>
                            <div className="text-[#182B36] font-bold uppercase tracking-widest text-xs flex items-center gap-2"><Globe2 size={13} className="text-[#0085F5]"/> Oxford</div>
                            <div className="text-[#182B36] font-bold uppercase tracking-widest text-xs flex items-center gap-2"><Shield size={13} className="text-[#8B5CF6]"/> Cambridge</div>
                            <div className="text-[#182B36] font-bold uppercase tracking-widest text-xs flex items-center gap-2"><Bot size={13} className="text-[#10B981]"/> Stanford</div>
                            <div className="text-[#182B36] font-bold uppercase tracking-widest text-xs flex items-center gap-2"><Target size={13} className="text-[#0284C7]"/> MIT</div>
                            <div className="text-[#182B36] font-bold uppercase tracking-widest text-xs flex items-center gap-2"><BrainCircuit size={13} className="text-[#EF4444]"/> Yale</div>
                        </React.Fragment>
                    ))}
                </div>
            </div>
            */}

            {/* --- PIPELINE WORKFLOW SECTION --- */}
            {/* 100% visible guaranteed across all viewports and devices with 4-column layout */}
            <section className="pt-5 pb-8 md:pt-14 md:pb-16 relative overflow-hidden">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center mb-6 md:mb-12 max-w-2xl mx-auto">
                        <div className="inline-block px-3 py-1 glass-pill text-[#0085F5] text-xs font-semibold uppercase tracking-wider mb-3">
                            End-to-End System
                        </div>
                        <h2 className="section-title font-bold text-[#182B36] tracking-tight mb-3 no-shadow">
                            A Seamless <span className="text-[#0085F5]">Workflow</span>
                        </h2>
                        <p className="text-sm text-[#334E68] font-normal leading-relaxed no-shadow">
                            A completely unified platform designed to take customers from initial inquiry across all digital channels to final closed deal smoothly.
                        </p>
                    </div>

                    {/* All 4 cards visible immediately with balanced responsive grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            { step: "01", title: "Multi-Channel Capture", desc: "Instantly capture leads from Meta Ads, Google Ads, and Google Sheets. Zero manual entry.", icon: <Globe2 size={22} />, color: "text-[#0085F5]", bg: "bg-[#EAF5FE]" },
                            { step: "02", title: "AI Auto-Screening", desc: "Our AI agent chats with leads 24/7, qualifies their requirements, and categorizes them automatically.", icon: <Bot size={22} />, color: "text-[#8B5CF6]", bg: "bg-[#F3E8FF]" },
                            { step: "03", title: "Agent Workspace", desc: "A unified shared inbox. Agents reply to WhatsApp & Telegram, send rich documents, and manage deals in one screen.", icon: <MessageSquare size={22} />, color: "text-[#0284C7]", bg: "bg-[#E0F2FE]" },
                            { step: "04", title: "Conversion & Analytics", desc: "Track lead stages, monitor wallet usage, and generate comprehensive ROI reports for your business.", icon: <Target size={22} />, color: "text-[#059669]", bg: "bg-[#EAF8F1]" }
                        ].map((item, i) => (
                            <motion.div 
                                key={i}
                                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                                className="glass-card rounded-2xl p-6 transition-all duration-300 relative overflow-hidden group flex flex-col h-full"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-5">
                                        <div className={`w-12 h-12 rounded-xl ${item.bg} ${item.color} border border-white flex items-center justify-center`}>
                                            {item.icon}
                                        </div>
                                        <span className="text-[11px] font-bold text-[#0085F5] bg-[#EAF5FE] px-2.5 py-1 rounded-full border border-white/80">Step {item.step}</span>
                                    </div>
                                    <h3 className="text-base font-bold text-[#182B36] mb-2">{item.title}</h3>
                                    <p className="text-xs text-[#334E68] font-normal leading-relaxed">{item.desc}</p>
                                </div>
                                {/* Non-functional Learn more footer commented out per cleanup:
                                <div className="pt-4 mt-4 border-t border-white/60 flex items-center justify-between text-[11px] font-semibold text-[#0085F5]">
                                    <span>Learn more</span>
                                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                </div>
                                */}
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* --- FEATURES GRID --- */}
            <section className="py-8 md:py-16 relative border-t border-white/70">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-12 items-center">
                        <div className="space-y-4 md:space-y-6">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-[#0085F5] text-xs font-semibold tracking-wide">
                                <Activity size={12} /> Enterprise Grade
                            </div>
                            
                            <h2 className="section-title font-bold text-[#182B36] tracking-tight leading-tight no-shadow">
                                Built exclusively for <br/><span className="text-[#0085F5]">High-Volume</span> Businesses
                            </h2>
                            
                            <p className="text-[#334E68] text-sm leading-relaxed font-normal no-shadow">
                                Replace fragmented tools (Excel, WhatsApp Web, standalone CRMs) with our unified business automation platform for managing customer inquiries and omnichannel outreach.
                            </p>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 md:pt-2">
                                {[
                                    { icon: <BarChart3 size={18} className="text-[#0085F5]" />, title: "Campaign Analytics", desc: "Spend, CPL, replies & bookings" },
                                    { icon: <Clock size={18} className="text-[#8B5CF6]" />, title: "Automated Workflows", desc: "Birthday, fee, appointment & renewal" },
                                    { icon: <Shield size={18} className="text-[#059669]" />, title: "Role-Based Access", desc: "Control admin & agent permissions" },
                                    { icon: <Sparkles size={18} className="text-[#F59E0B]" />, title: "AI Sales Agent", desc: "OpenAI & Kimi with human handoff" },
                                    { icon: <Smartphone size={18} className="text-[#0284C7]" />, title: "WhatsApp & Telegram", desc: "Cloud API & Telegram Bot automation" },
                                    { icon: <Globe2 size={18} className="text-[#EF4444]" />, title: "External Software Sync", desc: "REST API, webhooks & Sheets mapping" }
                                ].map((f, i) => (
                                    <div key={i} className="glass-card rounded-xl p-3.5 flex items-start gap-3 transition-all cursor-pointer">
                                        <div className="p-2 bg-[#EAF5FE] rounded-lg border border-white shrink-0">{f.icon}</div>
                                        <div className="min-w-0">
                                            <h4 className="text-sm md:text-xs font-bold text-[#182B36] mb-0.5 leading-snug">{f.title}</h4>
                                            <p className="text-[13px] md:text-[10px] text-[#486581] font-medium md:font-semibold leading-relaxed">{f.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className="relative">
                            <div className="glass-card rounded-[28px] p-5 sm:p-7 relative">
                                <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-2.5 sm:gap-3 mb-5 sm:mb-6 border-b border-white/60 pb-3.5">
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-base text-[#182B36]">Pipeline Overview</h3>
                                        <p className="text-xs md:text-[10px] text-[#486581] font-bold uppercase tracking-wider mt-0.5">Sample Workspace Preview</p>
                                    </div>
                                    <div className="px-2.5 py-1 bg-[#EAF8F1] text-[#059669] text-xs font-bold rounded-lg border border-[#10B981]/25 flex items-center gap-1.5 whitespace-nowrap shrink-0">
                                        <TrendingUp size={13} className="shrink-0"/> Simulated Preview
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    {[
                                        { label: "Raw Inquiries Captured", val: "18,459", w: "100%", color: "bg-[#0085F5]" },
                                        { label: "AI Qualified Leads", val: "12,210", w: "75%", color: "bg-[#0284C7]" },
                                        { label: "Agent Dispatched Leads", val: "8,840", w: "55%", color: "bg-[#8B5CF6]" },
                                        { label: "Successfully Converted", val: "3,205", w: "30%", color: "bg-[#10B981]" }
                                    ].map((bar, i) => (
                                        <div key={i} className="space-y-1.5">
                                            <div className="flex justify-between items-center gap-2 text-[13px] md:text-xs font-semibold text-[#182B36]">
                                                <span className="text-[13px] md:text-xs leading-snug">{bar.label}</span>
                                                <span className="text-[#182B36] bg-[#EAF5FE] px-2 py-0.5 rounded border border-white text-xs md:text-[11px] font-bold shrink-0">{bar.val}</span>
                                            </div>
                                            <div className="h-2.5 bg-[#EAF5FE] rounded-full overflow-hidden border border-white/80">
                                                <div 
                                                    style={{ width: bar.w }}
                                                    className={`h-full ${bar.color} rounded-full transition-all duration-1000`} 
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                
                                <div className="mt-6 pt-5 border-t border-white/60 grid grid-cols-3 divide-x divide-white/60 text-center">
                                    <div className="px-1.5 sm:px-3 min-w-0 flex flex-col items-center justify-center">
                                        <p className="text-[11px] sm:text-[10px] text-[#486581] font-bold uppercase tracking-tight sm:tracking-normal mb-0.5 leading-tight">Channels</p>
                                        <p className="text-[13px] sm:text-base font-bold text-[#182B36] whitespace-nowrap leading-tight">WA &amp; TG</p>
                                    </div>
                                    <div className="px-1.5 sm:px-3 min-w-0 flex flex-col items-center justify-center">
                                        <p className="text-[11px] sm:text-[10px] text-[#486581] font-bold uppercase tracking-tight sm:tracking-normal mb-0.5 leading-tight">Automation</p>
                                        <p className="text-[13px] sm:text-base font-bold text-[#182B36] whitespace-nowrap leading-tight">5 Recipes</p>
                                    </div>
                                    <div className="px-1.5 sm:px-3 min-w-0 flex flex-col items-center justify-center">
                                        <p className="text-[11px] sm:text-[10px] text-[#486581] font-bold uppercase tracking-tight sm:tracking-normal mb-0.5 leading-tight">Workspaces</p>
                                        <p className="text-[13px] sm:text-base font-bold text-[#182B36] whitespace-nowrap leading-tight">3-Tier Role</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* --- TESTIMONIALS SECTION (Commented out: unverified marketing claims) ---
            <section className="py-20 relative overflow-hidden border-t border-white/70">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center mb-14 max-w-2xl mx-auto">
                        <div className="inline-block px-3 py-1 glass-pill text-[#0085F5] text-xs font-semibold uppercase tracking-wider mb-3">
                            Success Stories
                        </div>
                        <h2 className="section-title font-bold text-[#182B36] tracking-tight mb-3 no-shadow">
                            Trusted by <span className="text-[#0085F5]">Industry Leaders</span>
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { name: "Sarah Jenkins", role: "VP of Operations, GlobalScale", text: "This CRM completely transformed how we handle omnichannel leads. Our agents now respond 5x faster and our conversion rate jumped by 30%.", rating: 5 },
                            { name: "Amit Patel", role: "CEO, RetailPro Solutions", text: "The AI agent is a game changer. It pre-qualifies customers 24/7, so our team only talks to serious buyers the next morning.", rating: 5 },
                            { name: "Elena Rodriguez", role: "Growth Director, Apex Tech", text: "Finally, a platform built specifically for high-growth businesses. The campaign broadcast manager, Telegram bots, and role-based access are exactly what we needed to scale.", rating: 5 }
                        ].map((review, i) => (
                            <motion.div 
                                key={i}
                                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                                className="glass-card rounded-2xl p-6 relative transition-all duration-300"
                            >
                                <div className="flex gap-1 mb-4">
                                    {[...Array(review.rating)].map((_, j) => (
                                        <Star key={j} size={15} className="text-[#F59E0B] fill-[#F59E0B]" />
                                    ))}
                                </div>
                                <p className="text-[#182B36] text-xs md:text-sm leading-relaxed mb-6 italic font-medium">"{review.text}"</p>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0085F5] to-[#61C1F5] flex items-center justify-center text-white font-bold text-sm">
                                        {review.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h4 className="text-[#182B36] font-bold text-xs">{review.name}</h4>
                                        <p className="text-[#486581] text-[10px] font-bold uppercase tracking-wider">{review.role}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
            */}

            {/* --- FAQ SECTION --- */}
            <section className="py-8 md:pt-16 md:pb-10 relative border-t border-white/70">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center mb-6 md:mb-10">
                        <h2 className="section-title font-bold text-[#182B36] tracking-tight mb-2 no-shadow">
                            Frequently Asked <span className="text-[#0085F5]">Questions</span>
                        </h2>
                        <p className="text-[#334E68] text-sm leading-relaxed font-normal">Everything you need to know about our platform and billing.</p>
                    </div>

                    <div className="space-y-3.5">
                        {[
                            { q: "How does onboarding work?", a: "Businesses can connect their WhatsApp Cloud API, Telegram Bot, and lead sources with guided setup and template approval sync." },
                            { q: "Do you integrate with official WhatsApp API?", a: "Yes, the platform is designed for the official WhatsApp Cloud API with Embedded Signup, quality rating checks, and approved templates." },
                            { q: "How are messaging charges managed?", a: "Each customer workspace maintains a prepaid wallet with category rate cards, balance alerts, and GST billing statements." },
                            { q: "Can we restrict what our agents see?", a: "Yes. Customer Admins manage workspace agents so they only access assigned leads, authorized triage, and the shared inbox." }
                        ].map((faq, i) => (
                            <div 
                                key={i}
                                className="glass-card rounded-2xl p-5 transition-all"
                            >
                                <h3 className="text-sm font-bold text-[#182B36] mb-2 md:mb-1.5 flex items-start sm:items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#0085F5] flex-shrink-0 mt-2 sm:mt-0" />
                                    {faq.q}
                                </h3>
                                <p className="text-[#334E68] text-sm md:text-xs leading-relaxed pl-3.5 font-normal">{faq.a}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* --- FINAL CTA SECTION --- */}
            <section className="py-8 md:pt-10 md:pb-16 relative overflow-hidden border-t border-white/70">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                    <div className="glass-card rounded-[28px] p-8 md:p-12 relative overflow-hidden">
                        <div className="w-12 h-12 bg-[#0085F5] rounded-xl mx-auto flex items-center justify-center mb-5 text-white">
                            <Zap size={22} />
                        </div>
                        
                        <h2 className="text-2xl md:text-3xl font-bold text-[#182B36] tracking-tight mb-3 no-shadow">
                            Ready to <span className="text-[#0085F5]">transform</span> your business?
                        </h2>
                        
                        <p className="text-[#334E68] text-xs md:text-sm font-normal mb-7 max-w-lg mx-auto leading-relaxed no-shadow">
                            Join leading businesses and fast-growing enterprises globally who are using our platform to scale multi-channel customer engagements securely and effortlessly.
                        </p>
                        
                        <div className="flex flex-col sm:flex-row justify-center gap-3">
                            <button 
                                onClick={() => navigate('/login')} 
                                className="glass-button-primary px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95"
                            >
                                Login to Portal <ArrowRight size={16} />
                            </button>
                            <button 
                                onClick={() => navigate('/contact')} 
                                className="glass-button-secondary px-7 py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95"
                            >
                                Contact Sales <Bot size={16} className="text-[#0085F5]" />
                            </button>
                        </div>
                        
                        {/* Unverified promotional trial/pricing badges commented out per client scope cleanup:
                        <div className="mt-7 flex flex-wrap items-center justify-center gap-5 text-[11px] text-[#334E68] font-semibold">
                            <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-[#10B981]"/> No Credit Card</span>
                            <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-[#10B981]"/> Free 14-Day Trial</span>
                            <span className="flex items-center gap-1.5"><CheckCircle2 size={13} className="text-[#10B981]"/> Free Setup</span>
                        </div>
                        */}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HomePage;

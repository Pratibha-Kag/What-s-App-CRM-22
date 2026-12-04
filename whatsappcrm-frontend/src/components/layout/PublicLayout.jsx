import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, Menu, MapPin } from 'lucide-react';
// import AIChatWidget from '../AIChatWidget';
import useAppStore from '../../store/useStore';
import { DEFAULT_BRANDING } from '../../lib/brandingUtils';
import '../../styles/glassmorphismLanding.css';

const PublicLayout = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const location = useLocation();
    const { branding } = useAppStore();
    const activeBranding = { ...DEFAULT_BRANDING, ...(branding || {}) };

    const navLinks = [
        { path: '/', label: 'Home' },
        { path: '/contact', label: 'Contact & Apply' }
    ];

    return (
        <div className="glassmorphism-landing-root glassmorphism-page-bg text-[#182B36] font-sans flex flex-col selection:bg-[#0085F5]/20 relative overflow-x-hidden min-h-[100dvh] pt-safe">
            {/* Navigation Bar - Refined Pure Frosted Glass */}
            <header className="fixed top-0 left-0 right-0 glass-nav z-50 transition-all duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-20">
                        {/* Logo */}
                        <div className="flex-shrink-0 flex items-center gap-3">
                            <Link to="/" className="flex items-center gap-2.5 text-xl sm:text-2xl font-bold text-[#182B36] tracking-tight hover:text-[#0085F5] transition-colors">
                                {activeBranding.logoDataUrl && (
                                    <img
                                        src={activeBranding.logoDataUrl}
                                        alt={`${activeBranding.appName} logo`}
                                        className="h-9 w-9 rounded-xl object-contain bg-white/90 border border-white/90 p-0.5 shrink-0 shadow-sm"
                                    />
                                )}
                                <span className="landing-brand-logo">{activeBranding.appName || 'WhatsApp CRM'}</span>
                            </Link>
                        </div>

                        {/* Desktop Nav */}
                        <nav className="hidden md:flex items-center gap-6">
                            {navLinks.map((link) => (
                                <Link 
                                    key={link.path} 
                                    to={link.path}
                                    className={`text-xs font-semibold tracking-wider uppercase px-3.5 py-1.5 rounded-xl transition-all ${
                                        location.pathname === link.path 
                                             ? 'bg-[#0085F5]/10 text-[#0085F5] border border-[#0085F5]/25 font-bold' 
                                             : 'text-[#334E68] hover:text-[#182B36] hover:bg-white/60'
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                            <Link to="/login" className="glass-button-primary px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white">
                                Portal Login
                            </Link>
                        </nav>

                        {/* Mobile Menu Button */}
                        <button 
                            className="md:hidden p-2 text-[#182B36] hover:text-[#0085F5] hover:bg-white/80 border border-white/80 rounded-xl transition-all"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Toggle mobile menu"
                        >
                            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                <AnimatePresence>
                    {mobileMenuOpen && (
                        <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="md:hidden glass-nav border-t border-white/70 overflow-hidden"
                        >
                            <div className="px-4 pt-3 pb-6 space-y-2.5">
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.path}
                                        to={link.path}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`block px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                                            location.pathname === link.path
                                                ? 'bg-[#0085F5]/10 text-[#0085F5] font-bold border border-[#0085F5]/25'
                                                : 'text-[#334E68] hover:bg-white/60'
                                        }`}
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                                <div className="pt-2">
                                    <Link
                                        to="/login"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="block text-center glass-button-primary py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-white"
                                    >
                                        Portal Login
                                    </Link>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 pt-20">
                <Outlet />
            </main>

            {/* Footer - Translucent Frosted Glass */}
            <footer className="bg-white/55 backdrop-blur-xl text-[#334E68] pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:py-14 border-t border-white/80 mt-auto relative z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-10 mb-6 md:mb-10 border-b border-white/70 pb-6 md:pb-10">
                        <div className="col-span-1 md:col-span-2">
                            <div className="mb-3 md:mb-5 flex items-center gap-3">
                                {activeBranding.logoDataUrl && (
                                    <img
                                        src={activeBranding.logoDataUrl}
                                        alt={`${activeBranding.appName} logo`}
                                        className="h-8 w-8 rounded-lg object-contain bg-white/90 border border-white/90 p-0.5 shrink-0"
                                    />
                                )}
                                <span className="text-xl font-bold text-[#182B36] tracking-tight">{activeBranding.appName || 'WhatsApp CRM'}</span>
                            </div>
                            <p className="text-sm font-medium leading-relaxed max-w-sm mb-0 md:mb-6 text-[#334E68]">
                                Empowering modern enterprises through intelligent omnichannel software. We streamline customer engagement, campaigns, and automations for businesses worldwide.
                            </p>
                        </div>
                        
                        <div>
                            <h4 className="text-[#182B36] font-bold uppercase tracking-wider text-[11px] mb-3 md:mb-5">Platform &amp; Legal</h4>
                            <ul className="grid grid-cols-2 md:block gap-x-4 gap-y-2.5 md:space-y-2.5 text-xs font-semibold">
                                <li><Link to="/" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Product Overview</Link></li>
                                <li><Link to="/contact" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Apply &amp; Contact</Link></li>
                                <li><Link to="/privacy-policy" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Privacy Policy</Link></li>
                                <li><Link to="/terms-and-conditions" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Terms &amp; Conditions</Link></li>
                                <li><Link to="/refund-policy" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Refund Policy</Link></li>
                                <li><Link to="/business-info" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Business Info</Link></li>
                            </ul>
                        </div>
                        
                        <div>
                            <h4 className="text-[#182B36] font-bold uppercase tracking-wider text-[11px] mb-3 md:mb-5">Contact</h4>
                            <ul className="space-y-2.5 text-[13px] md:text-xs font-semibold">
                                <li className="flex items-center gap-2.5 text-[#486581] hover:text-[#0085F5] transition-colors"><Bot size={14} className="text-[#0085F5] shrink-0" /> support@whatsappcrm.com</li>
                                <li className="flex items-center gap-2.5 text-[#486581] hover:text-[#0085F5] transition-colors"><Send size={14} className="text-[#0085F5] shrink-0" /> +1 (555) 123-4567</li>
                                <li className="flex items-center gap-2.5 text-[#486581] hover:text-[#0085F5] transition-colors"><MapPin size={14} className="text-[#0085F5] shrink-0" /> Global Headquarters</li>
                            </ul>
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs font-semibold text-[#486581]">
                        <p className="text-[13px] md:text-xs">&copy; {new Date().getFullYear()} WhatsApp CRM. All rights reserved.</p>
                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-x-4 gap-y-2.5 sm:gap-6 w-full sm:w-auto text-left sm:justify-center">
                            <Link to="/privacy-policy" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Privacy Policy</Link>
                            <Link to="/terms-and-conditions" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Terms of Service</Link>
                            <Link to="/refund-policy" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Refund Policy</Link>
                            <Link to="/business-info" className="text-[13px] md:text-xs whitespace-nowrap text-[#486581] hover:text-[#0085F5] transition-colors">Business Information</Link>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Floating AI Chat Widget (commented out — not explicitly required on public pages; source preserved in ../AIChatWidget) */}
            {/* <AIChatWidget /> */}
        </div>
    );
};

export default PublicLayout;

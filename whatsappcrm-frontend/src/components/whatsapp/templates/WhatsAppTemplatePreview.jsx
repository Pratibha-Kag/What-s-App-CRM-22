import React from 'react';
import { CheckCheck, ExternalLink, MessageSquare, Phone } from 'lucide-react';

/**
 * Renders a realistic WhatsApp-style chat message bubble matching the light Glassmorphism theme.
 * Replaces {{1}}, {{2}} with provided sample variable values.
 */
const WhatsAppTemplatePreview = ({ 
    template, 
    customVariables = null,
    showHeader = true,
    className = '' 
}) => {
    if (!template) {
        return (
            <div className="p-8 text-center text-slate-500 text-xs">
                No template selected for preview.
            </div>
        );
    }

    const {
        header,
        body = '',
        footer,
        buttons = [],
        variables = []
    } = template;

    // Build replacement map from customVariables or template.variables
    const varMap = {};
    const effectiveVars = customVariables || variables || [];
    effectiveVars.forEach((v) => {
        if (v && v.key) {
            varMap[v.key] = v.sample || `{{${v.key}}}`;
        }
    });

    // Replace {{1}}, {{2}} with sample values
    const renderedBody = (body || '').replace(/\{\{(\d+)\}\}/g, (match, key) => {
        const val = varMap[key];
        return val ? val : match;
    });

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
        <div className={`w-full max-w-sm mx-auto bg-gradient-to-br from-[#EFEAE2]/90 via-[#F4F7F5]/90 to-[#E6F4EC]/85 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 shadow-[0_12px_32px_rgba(15,42,74,0.08)] border border-white/80 relative overflow-hidden ${className}`}>
            {/* Top WhatsApp Chat bar simulation */}
            {showHeader && (
                <div className="flex items-center gap-2.5 pb-3 mb-3 border-b border-slate-900/10 text-xs">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <p className="font-bold text-[#182B36] leading-tight text-xs truncate">WhatsApp Business</p>
                        <p className="text-[10px] font-medium text-emerald-700 truncate">Official Business Account</p>
                    </div>
                </div>
            )}

            {/* WhatsApp Template Message Bubble */}
            <div className="relative bg-[#DCF8C6]/95 backdrop-blur-sm text-[#182B36] rounded-2xl rounded-tl-sm p-3.5 shadow-sm border border-emerald-600/15 space-y-2">
                {/* Optional Header */}
                {header && header.text && (
                    <div className="font-bold text-xs text-[#0F2A4A] tracking-tight pb-1.5 border-b border-emerald-700/15 break-words">
                        {header.text}
                    </div>
                )}

                {/* Message Body */}
                <div className="text-xs leading-relaxed text-[#182B36] whitespace-pre-wrap break-words font-normal">
                    {renderedBody || <span className="text-slate-500 italic">Enter template body text...</span>}
                </div>

                {/* Optional Footer */}
                {footer && (
                    <div className="text-[11px] text-slate-600 font-medium pt-1 break-words">
                        {footer}
                    </div>
                )}

                {/* Timestamp & Double Tick */}
                <div className="flex items-center justify-end gap-1 text-[10px] text-slate-600 pt-0.5">
                    <span>{currentTime}</span>
                    <CheckCheck size={13} className="text-sky-600" />
                </div>
            </div>

            {/* Action Buttons (Stacked below bubble) */}
            {buttons && buttons.length > 0 && (
                <div className="mt-2 space-y-1.5">
                    {buttons.map((btn, idx) => (
                        <div
                            key={idx}
                            className="w-full bg-white/85 hover:bg-white transition-colors border border-white/90 text-[#075E54] py-2 px-3 rounded-xl text-center text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer select-none break-words"
                        >
                            {btn.type === 'URL' && <ExternalLink size={13} className="shrink-0" />}
                            {btn.type === 'PHONE_NUMBER' && <Phone size={13} className="shrink-0" />}
                            {btn.type === 'QUICK_REPLY' && <MessageSquare size={13} className="shrink-0" />}
                            <span className="truncate">{btn.text}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default WhatsAppTemplatePreview;

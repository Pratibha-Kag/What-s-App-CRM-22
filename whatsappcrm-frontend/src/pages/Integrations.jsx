import React, { useState } from 'react';
import { Facebook, MessageCircle, Instagram, Link2, Send, QrCode, Sliders, ShieldCheck, Copy, Check, ExternalLink, X, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import useWhatsAppStore from '../store/useWhatsAppStore';
import useAppStore from '../store/useStore';
import { resolveScopedCustomerId } from '../lib/crmUtils';
import { toast } from '../components/ui/Toast';

const Integrations = () => {
    const { role, user, selectedAccount } = useAppStore();
    const { getAccountForCustomer, connectAccount, disconnectAccount } = useWhatsAppStore();
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'cust-001', user);
    const waAccount = getAccountForCustomer(scopedTenantId);
    const waConnected = Boolean(waAccount?.connected);

    // Telegram Bot State (F5: TG-1 to TG-4)
    const [tgConnected, setTgConnected] = useState(true);
    const [tgBotToken, setTgBotToken] = useState('7129384751:AAF-98kL1qZ4uN2_ExampleTokenEncrypted');
    const [tgBotUsername, setTgBotUsername] = useState('@ApexCRM_bot');
    const [showQrModal, setShowQrModal] = useState(false);
    const [showRateLimitModal, setShowRateLimitModal] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    const [rateLimits, setRateLimits] = useState({
        perChatRate: '1 msg/sec',
        perGroupRate: '20 msg/min',
        bulkQueueRate: '30 msg/sec',
        retryOn429: true,
        markUnreachableOnBlock: true,
    });

    const optInLink = `https://t.me/${tgBotUsername.replace('@', '')}?start=optin_${encodeURIComponent('apex-digital')}`;

    const handleCopyLink = () => {
        navigator.clipboard.writeText(optInLink);
        setCopiedLink(true);
        toast.success('Telegram opt-in link copied to clipboard!');
        setTimeout(() => setCopiedLink(false), 2500);
    };

    return (
        <div className="space-y-6 pb-20 p-4 sm:p-6 max-w-[1400px] mx-auto">
            <div>
                <h1 className="text-[28px] sm:text-[32px] md:text-[40px] font-black text-white uppercase tracking-wider mb-2">Integrations</h1>
                <p className="text-[13px] text-slate-400">Connect and manage your messaging channels across WhatsApp, Telegram, Facebook &amp; Instagram.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                
                {/* WhatsApp Card */}
                <div className="bg-[#1C1F26] rounded-2xl p-6 border border-[#2D333B] text-white flex flex-col h-full shadow-sm min-w-0 overflow-hidden">
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                        <div className="flex items-start gap-3 min-w-0">
                            <div className="bg-white/90 border border-slate-200/80 shadow-sm p-2 rounded-2xl shrink-0">
                                <div className="bg-[#25D366] w-11 h-11 rounded-full flex items-center justify-center">
                                    <svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                                        <path d="M15.4 13.1c-.2-.1-.8-.4-1-.5-.2-.1-.3-.1-.4.1-.1.2-.4.5-.5.6-.1.1-.3.2-.5.1-.2-.1-.6-.2-1.1-.7-.4-.4-.7-.9-.8-1.1-.1-.2 0-.3.1-.4.1-.1.2-.2.3-.3.1-.1.1-.2.2-.3.1-.1.1-.3 0-.4-.1-.1-.4-1.1-.6-1.5-.2-.4-.3-.3-.4-.3h-.4c-.1 0-.3 0-.5.2-.2.2-.7.7-.7 1.8s.8 2.1.9 2.3c.1.1 1.5 2.3 3.7 3.2.5.2 1 .4 1.3.5.5.2 1 .1 1.4.1.4-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z" stroke="none" fill="currentColor"></path>
                                    </svg>
                                </div>
                            </div>
                            <h3 className="font-bold text-lg leading-tight w-24 mt-1">WhatsApp Business</h3>
                        </div>
                        {waConnected && (
                            <span className="shrink-0 !text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-md uppercase tracking-wider h-fit mt-1 whitespace-nowrap">
                                Connected
                            </span>
                        )}
                    </div>
                    <p className="text-slate-400 text-[13px] leading-relaxed mb-6 flex-1">
                        Connect your business number via Cloud API / Embedded Signup to automate WhatsApp conversations.
                    </p>
                    
                    {waConnected ? (
                        <div className="space-y-4 mt-auto">
                            <div className="bg-[#111318] border border-[#2D333B] rounded-xl p-3 px-4">
                                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block mb-1">Phone Number</span>
                                <span className="text-[13px] font-bold text-slate-200">+1 (555) 019-2834</span>
                            </div>
                            <button
                                onClick={() => {
                                    disconnectAccount(scopedTenantId);
                                    toast.info('WhatsApp Business Account disconnected.');
                                }}
                                className="h-11 w-full bg-transparent text-white rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-[#2D333B] transition-colors border border-[#2D333B] max-sm:bg-rose-50/95 max-sm:!text-rose-700 max-sm:!border-rose-300 max-sm:hover:bg-rose-100 max-sm:shadow-sm flex items-center justify-center gap-2"
                            >
                                <Link2 size={14} />
                                Disconnect
                            </button>
                        </div>
                    ) : (
                        <button 
                            onClick={() => {
                                connectAccount({
                                    businessName: selectedAccount?.companyName || 'WhatsApp Business Cloud',
                                    phone: selectedAccount?.whatsappNumber || '+1 (555) 210-8840',
                                    channelType: 'WhatsApp Cloud API (Embedded Signup)',
                                }, scopedTenantId);
                                toast.success('WhatsApp Business Account connected via Embedded Signup.');
                            }}
                            className="h-11 w-full bg-[#0085F5] text-white rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-[#0070D0] transition-colors flex items-center justify-center gap-2 mt-auto shadow-sm"
                        >
                            <Link2 size={14} />
                            Connect via Embedded Signup
                        </button>
                    )}
                </div>

                {/* Telegram Bot Card (F5 Requirements) */}
                <div className="bg-[#1C1F26] rounded-2xl p-6 border border-[#2D333B] text-white flex flex-col h-full shadow-sm min-w-0 overflow-hidden">
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                        <div className="flex items-start gap-3 min-w-0">
                            <div className="bg-white/90 border border-slate-200/80 shadow-sm p-2 rounded-2xl shrink-0">
                                <div className="bg-[#229ED9] w-11 h-11 rounded-xl flex items-center justify-center">
                                    <Send size={24} className="text-white ml-0.5" />
                                </div>
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-bold text-lg leading-tight mt-1">Telegram Bot</h3>
                                <span className="text-[11px] text-sky-400 font-mono truncate block">{tgBotUsername}</span>
                            </div>
                        </div>
                        {tgConnected && (
                            <span className="shrink-0 !text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md uppercase tracking-wider h-fit mt-1 whitespace-nowrap">
                                Connected (Simulated)
                            </span>
                        )}
                    </div>
                    <p className="text-slate-400 text-[13px] leading-relaxed mb-4 flex-1">
                        Connect bot token. Supports automated trigger recipes, interactive buttons, chat opt-in links, QR access, and rate-limited dispatch.
                    </p>

                    <div className="space-y-3 mt-auto">
                        <div className="bg-[#111318] p-3 rounded-xl border border-[#2D333B] space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-400 font-semibold">Opt-in Link</span>
                                <button
                                    type="button"
                                    onClick={handleCopyLink}
                                    className="text-[11px] text-[#0085F5] hover:underline flex items-center gap-1 font-bold"
                                >
                                    {copiedLink ? <Check size={12} /> : <Copy size={12} />}
                                    <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                                </button>
                            </div>
                            <div className="text-[11px] text-slate-300 font-mono truncate bg-[#1C1F26] p-1.5 rounded border border-[#2D333B]">
                                {optInLink}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setShowQrModal(true)}
                                className="h-10 rounded-xl bg-[#111318] hover:bg-[#16181D] border border-[#2D333B] hover:border-sky-400 text-xs font-bold text-sky-300 flex items-center justify-center gap-1.5 transition"
                            >
                                <QrCode size={14} />
                                <span>Opt-in QR</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowRateLimitModal(true)}
                                className="h-10 rounded-xl bg-[#111318] hover:bg-[#16181D] border border-[#2D333B] hover:border-indigo-400 text-xs font-bold text-indigo-300 flex items-center justify-center gap-1.5 transition"
                            >
                                <Sliders size={14} />
                                <span>Rate Limits</span>
                            </button>
                        </div>

                        <button 
                            type="button"
                            onClick={() => {
                                setTgConnected((prev) => !prev);
                                toast.info(`Telegram Bot ${tgConnected ? 'Disconnected' : 'Connected & Verified'}`);
                            }}
                            className={`h-11 w-full rounded-xl text-[11px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${
                                tgConnected
                                    ? 'bg-transparent text-slate-300 border border-[#2D333B] hover:bg-[#2D333B] max-sm:bg-rose-50/95 max-sm:!text-rose-700 max-sm:!border-rose-300 max-sm:hover:bg-rose-100 max-sm:shadow-sm'
                                    : 'bg-[#229ED9] text-white hover:bg-[#1C8CC2] shadow-sm'
                            }`}
                        >
                            <Link2 size={14} />
                            {tgConnected ? 'Disconnect Bot' : 'Verify & Connect Bot'}
                        </button>
                    </div>
                </div>

                {/* Facebook Page Card */}
                <div className="bg-[#1C1F26] rounded-2xl p-6 border border-[#2D333B] text-white flex flex-col h-full shadow-sm">
                    <div className="flex items-start gap-4 mb-4">
                        <div className="bg-white/90 border border-slate-200/80 shadow-sm p-2 rounded-2xl shrink-0">
                            <div className="bg-[#1877F2] w-11 h-11 rounded-xl flex items-center justify-center">
                                <Facebook size={26} className="text-white fill-white stroke-none mt-1" />
                            </div>
                        </div>
                        <h3 className="font-bold text-lg leading-tight mt-2">Facebook Page</h3>
                    </div>
                    <p className="text-slate-400 text-[13px] leading-relaxed mb-6 flex-1">
                        Connect Facebook Page for Lead Ad webhooks and customer messaging integration.
                    </p>
                    <div className="space-y-3 mt-auto">
                        <button 
                            onClick={() => window.open('https://www.facebook.com/login.php', '_blank')}
                            className="h-11 w-full bg-[#5D5FEF] text-white rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-[#4F51E5] transition-colors flex items-center justify-center gap-2"
                        >
                            <Link2 size={14} />
                            Connect Facebook Page
                        </button>
                        {/* Duplicate Facebook connection button commented out per client scope cleanup:
                        <button 
                            onClick={() => window.open('https://www.facebook.com/login.php', '_blank')}
                            className="h-11 w-full bg-[#5D5FEF] text-white rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-[#4F51E5] transition-colors flex items-center justify-center gap-2"
                        >
                            <Link2 size={14} />
                            Connect using Business
                        </button>
                        */}
                    </div>
                </div>

                {/* Instagram Card */}
                <div className="bg-[#1C1F26] rounded-2xl p-6 border border-[#2D333B] text-white flex flex-col h-full shadow-sm">
                    <div className="flex items-start gap-4 mb-4">
                        <div className="bg-white/90 border border-slate-200/80 shadow-sm p-2 rounded-2xl shrink-0">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-tr from-[#FFCF00] via-[#F3006A] to-[#9B00E8]">
                                <Instagram size={26} className="text-white" strokeWidth={2} />
                            </div>
                        </div>
                        <h3 className="font-bold text-lg leading-tight mt-2">Instagram</h3>
                    </div>
                    <p className="text-slate-400 text-[13px] leading-relaxed mb-6 flex-1">
                        Connect Instagram Business account for direct customer messaging and lead capture.
                    </p>
                    <button 
                        onClick={() => window.open('https://www.instagram.com/accounts/login/', '_blank')}
                        className="h-11 w-full bg-[#5D5FEF] text-white rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-[#4F51E5] transition-colors flex items-center justify-center gap-2 mt-auto"
                    >
                        <Link2 size={14} />
                        Connect Instagram
                    </button>
                </div>

            </div>

            {/* Telegram QR Code Modal (TG-2) */}
            {showQrModal && (
                <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <div className="bg-[#1C1F26] border border-[#2D333B] rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-white">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-base flex items-center gap-2">
                                <QrCode size={18} className="text-sky-400" />
                                Telegram Opt-In QR Code
                            </h3>
                            <button onClick={() => setShowQrModal(false)} className="text-slate-400 hover:text-white p-1">
                                <X size={18} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-400">Scan QR to initiate Telegram chat and map to contact.</p>
                        
                        <div className="bg-white p-4 rounded-2xl flex flex-col items-center justify-center shadow-inner gap-2">
                            <QRCodeSVG value={optInLink} size={172} level="M" includeMargin={false} />
                            <span className="font-bold text-xs text-[#182B36]">{tgBotUsername}</span>
                            <span className="text-[10px] text-slate-500">Scan with Telegram Camera</span>
                        </div>

                        <div className="text-center">
                            <p className="text-[11px] text-slate-400 font-mono truncate mb-3">{optInLink}</p>
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="w-full py-2 rounded-xl bg-[#229ED9] text-white font-bold text-xs hover:bg-[#1C8CC2] transition"
                            >
                                Copy Opt-In URL
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Telegram Rate Limit & Queue Modal (TG-4) */}
            {showRateLimitModal && (
                <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <div className="bg-[#1C1F26] border border-[#2D333B] rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-white">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-base flex items-center gap-2">
                                <Sliders size={18} className="text-indigo-400" />
                                Telegram Queue &amp; Rate Limits
                            </h3>
                            <button onClick={() => setShowRateLimitModal(false)} className="text-slate-400 hover:text-white p-1">
                                <X size={18} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-400">Strict Telegram API queue rules to prevent bans and handle HTTP 429 throttling.</p>

                        <div className="space-y-3 bg-[#111318] p-4 rounded-2xl border border-[#2D333B] text-xs">
                            <div className="flex items-center justify-between py-1 border-b border-[#2D333B]/60">
                                <span className="text-slate-300">Per Chat Throttle:</span>
                                <span className="font-mono text-emerald-400 font-bold">{rateLimits.perChatRate}</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-[#2D333B]/60">
                                <span className="text-slate-300">Per Group Throttle:</span>
                                <span className="font-mono text-emerald-400 font-bold">{rateLimits.perGroupRate}</span>
                            </div>
                            <div className="flex items-center justify-between py-1 border-b border-[#2D333B]/60">
                                <span className="text-slate-300">Bulk Broadcast Dispatch:</span>
                                <span className="font-mono text-emerald-400 font-bold">{rateLimits.bulkQueueRate}</span>
                            </div>

                            <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={rateLimits.retryOn429}
                                    onChange={(e) => setRateLimits(r => ({ ...r, retryOn429: e.target.checked }))}
                                    className="accent-[#229ED9] mt-0.5"
                                />
                                <div>
                                    <span className="font-bold text-slate-200">HTTP 429 Retry Handler</span>
                                    <p className="text-[10px] text-slate-400">Automatically pause and retry messages after the stated <code className="text-slate-300">retry_after</code> delay.</p>
                                </div>
                            </label>

                            <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={rateLimits.markUnreachableOnBlock}
                                    onChange={(e) => setRateLimits(r => ({ ...r, markUnreachableOnBlock: e.target.checked }))}
                                    className="accent-[#229ED9] mt-0.5"
                                />
                                <div>
                                    <span className="font-bold text-slate-200">Mark Unreachable on Bot Block</span>
                                    <p className="text-[10px] text-slate-400">Users who stop or block the bot are automatically marked unreachable to preserve quota.</p>
                                </div>
                            </label>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setShowRateLimitModal(false);
                                toast.success('Rate limit settings saved.');
                            }}
                            className="w-full py-2.5 rounded-xl bg-[#0085F5] text-white font-bold text-xs hover:bg-[#0070D0] transition shadow-sm"
                        >
                            Save Settings
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Integrations;

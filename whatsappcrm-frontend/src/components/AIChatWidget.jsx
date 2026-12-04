import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot, User, Loader2 } from 'lucide-react';
import { mockAIReplies } from '../mock/mockData';

const AIChatWidget = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { id: '1', role: 'assistant', content: "Hi! I'm your WhatsApp CRM AI assistant. How can I help you automate your business messaging today?" }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!inputValue.trim() || isLoading) return;

        const userMsg = inputValue.trim();
        setInputValue('');
        
        // Optimistic UI update
        const newMessages = [...messages, { id: Date.now().toString(), role: 'user', content: userMsg }];
        setMessages(newMessages);
        setIsLoading(true);

        try {
            await new Promise(resolve => setTimeout(resolve, 600));
            const lower = userMsg.toLowerCase();
            let botReply = mockAIReplies[0] || "Hello! I am your Business Automation Platform AI Assistant. How can I help you today?";
            if (lower.includes('whatsapp') || lower.includes('telegram') || lower.includes('campaign') || lower.includes('automation')) {
                botReply = mockAIReplies[1] || botReply;
            } else if (lower.includes('demo') || lower.includes('contact') || lower.includes('apply') || lower.includes('plan')) {
                botReply = mockAIReplies[2] || botReply;
            } else if (lower.includes('limit') || lower.includes('webhook') || lower.includes('wallet') || lower.includes('price') || lower.includes('pricing')) {
                botReply = mockAIReplies[3] || botReply;
            }
            setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: botReply }]);
        } catch (error) {
            console.error("Chat error:", error);
            setMessages(prev => [...prev, { 
                id: Date.now().toString(), 
                role: 'assistant', 
                content: "I'm sorry, I'm having trouble right now. Please try again or use the contact form." 
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-[calc(0.875rem+env(safe-area-inset-bottom,0px))] right-[calc(0.875rem+env(safe-area-inset-right,0px))] sm:bottom-6 sm:right-6 z-40 flex flex-col items-end pointer-events-none max-w-[calc(100vw-1.75rem)] sm:max-w-[calc(100vw-3rem)]">
            <AnimatePresence>
                {isOpen && (
                    <motion.div 
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-auto glass-card rounded-[24px] border border-white/95 w-[calc(100vw-1.75rem)] sm:w-[380px] max-w-[380px] h-[min(460px,calc(100dvh-7.5rem-env(safe-area-inset-bottom,0px)))] sm:h-[540px] max-h-[75dvh] mb-3 flex flex-col overflow-hidden"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-[#0085F5] to-[#2BA6FF] p-4 flex items-center justify-between relative z-10 border-b border-white/20">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/30 text-white">
                                    <Bot size={18} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-white text-sm tracking-tight">WhatsApp CRM Assistant</h3>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                        <span className="text-[10px] text-white/90 font-semibold uppercase tracking-wider">Online</span>
                                    </div>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsOpen(false)}
                                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-white/35 backdrop-blur-md">
                            {messages.map((msg) => (
                                <motion.div 
                                    key={msg.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                                >
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${
                                        msg.role === 'user' 
                                            ? 'bg-[#0085F5] text-white' 
                                            : 'bg-white text-[#0085F5] border border-white/80'
                                    }`}>
                                        {msg.role === 'user' ? <User size={13} /> : <Bot size={13} />}
                                    </div>
                                    <div className={`max-w-[78%] p-3 rounded-2xl text-xs leading-relaxed ${
                                        msg.role === 'user'
                                            ? 'bg-[#0085F5] text-white rounded-tr-none'
                                            : 'bg-white/90 text-[#182B36] rounded-tl-none border border-white/90 font-medium'
                                    }`}>
                                        {msg.content}
                                    </div>
                                </motion.div>
                            ))}
                            {isLoading && (
                                <div className="flex items-center gap-2 text-xs text-[#486581] pl-2 font-medium">
                                    <Loader2 size={13} className="animate-spin text-[#0085F5]" />
                                    <span>AI is typing...</span>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <form onSubmit={handleSendMessage} className="p-3 bg-white/70 border-t border-white/80 backdrop-blur-lg">
                            <div className="flex items-center gap-2">
                                <input 
                                    type="text"
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="Type your message..."
                                    className="flex-1 bg-white/80 border border-white/90 rounded-xl px-3.5 py-2 text-xs text-[#182B36] placeholder-[#627D98] focus:outline-none focus:ring-2 focus:ring-[#0085F5]/30"
                                />
                                <button 
                                    type="submit"
                                    disabled={!inputValue.trim() || isLoading}
                                    className="p-2 bg-[#0085F5] hover:bg-[#0072D6] disabled:opacity-50 text-white rounded-xl transition-colors shrink-0"
                                >
                                    <Send size={15} />
                                </button>
                            </div>
                            <div className="text-center mt-1.5">
                                <span className="text-[9px] font-bold uppercase tracking-wider text-[#627D98]">Powered by AI Intelligence</span>
                            </div>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Toggle Button & Tooltip */}
            <div className="relative flex items-center pointer-events-auto">
                {!isOpen && (
                    <motion.div 
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="mr-3 glass-pill px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#182B36] whitespace-nowrap cursor-pointer hover:bg-white transition-all hidden sm:flex items-center gap-2"
                        onClick={() => setIsOpen(true)}
                    >
                        <span className="w-2 h-2 rounded-full bg-[#0085F5] animate-pulse" />
                        <span>Chat with AI</span>
                    </motion.div>
                )}
                
                <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-11 h-11 sm:w-12 sm:h-12 bg-[#0085F5] hover:bg-[#0072D6] text-white rounded-2xl flex items-center justify-center relative overflow-hidden group border border-white/60 transition-all shadow-lg"
                    aria-label="Open AI chat assistant"
                >
                    {isOpen ? <X size={20} className="relative z-10" /> : <MessageSquare size={20} className="relative z-10 group-hover:scale-110 transition-transform" />}
                    
                    {/* Notification Badge */}
                    {!isOpen && (
                        <span className="absolute top-2 right-2 flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500 border border-white"></span>
                        </span>
                    )}
                </motion.button>
            </div>
        </div>
    );
};

export default AIChatWidget;

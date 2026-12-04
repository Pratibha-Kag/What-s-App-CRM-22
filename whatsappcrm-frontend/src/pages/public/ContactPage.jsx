import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, MapPin, Phone, Mail, Loader2, CheckCircle2 } from 'lucide-react';
import useAppStore from '../../store/useStore';

const ContactPage = () => {
    const { addCrmLead } = useAppStore();
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        interested_country: '',
        service_interest: ''
    });
    const [status, setStatus] = useState('idle'); // idle, loading, success, error

    const handleChange = (e) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('loading');
        try {
            await new Promise(resolve => setTimeout(resolve, 350));
            addCrmLead({
                customerId: 'cust-001',
                name: formData.name,
                phone: formData.phone,
                email: formData.email,
                country: formData.interested_country || 'Global',
                qualification: formData.service_interest || 'Website Inquiry',
                source: 'Website',
                stage: 'New',
                consentStatus: 'Opted In',
            }, { forceCreate: true });
            setStatus('success');
            setFormData({ name: '', phone: '', email: '', interested_country: '', service_interest: '' });
            setTimeout(() => setStatus('idle'), 5000);
        } catch (error) {
            console.error('Submission failed', error);
            setStatus('error');
            setTimeout(() => setStatus('idle'), 3000);
        }
    };

    return (
        <div className="w-full bg-transparent md:min-h-screen pt-6 pb-8 md:py-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-6 md:mb-16">
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-5xl font-black text-[#102536] tracking-tighter mb-2.5 md:mb-4"
                    >
                        Start Your Application
                    </motion.h1>
                    <motion.p 
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                        className="text-[#486581] font-medium max-w-2xl mx-auto"
                    >
                        Fill out the form below and one of our account specialists will get in touch with you within 24 hours.
                    </motion.p>
                </div>

                <div className="flex flex-col lg:flex-row gap-6 md:gap-12 lg:gap-24">
                    {/* Contact Info */}
                    <motion.div 
                        initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
                        className="w-full lg:w-1/3 space-y-6 md:space-y-8"
                    >
                        <div className="glass-card p-5 md:p-8 rounded-3xl">
                            <h3 className="text-xl font-black text-[#102536] tracking-tight mb-4 md:mb-6">Contact Information</h3>
                            <div className="space-y-4 md:space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-sky-50 text-[#0085F5] border border-sky-200 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                                        <MapPin size={20} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs md:text-[10px] font-black uppercase tracking-widest text-[#627D98] mb-1">Global Headquarters</p>
                                        <p className="text-sm font-bold text-[#102536]">123 Business Park, Suite 400,<br/>New York, NY 10001</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                                        <Phone size={20} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs md:text-[10px] font-black uppercase tracking-widest text-[#627D98] mb-1">Direct Line</p>
                                        <p className="text-sm font-bold text-[#102536]">+1 (555) 123-4567</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-blue-50 text-[#0085F5] border border-blue-200 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                                        <Mail size={20} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs md:text-[10px] font-black uppercase tracking-widest text-[#627D98] mb-1">Email Support</p>
                                        <p className="text-sm font-bold text-[#102536]">contact@whatsappcrm.com</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Application Form */}
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                        className="w-full lg:w-2/3"
                    >
                        <div className="glass-card p-5 md:p-12 rounded-3xl relative overflow-hidden">
                            <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6 relative z-10">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                                    <div>
                                        <label className="block text-xs md:text-[10px] font-black uppercase tracking-widest text-[#486581] mb-1.5 md:mb-2 ml-1">Full Legal Name *</label>
                                        <input 
                                            required name="name" value={formData.name} onChange={handleChange}
                                            className="w-full px-4 py-3.5 md:px-5 md:py-4 glass-input rounded-2xl text-sm font-bold text-[#102536] placeholder:text-[#8FA7B5] focus:outline-none focus:border-[#0085F5] transition-all"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs md:text-[10px] font-black uppercase tracking-widest text-[#486581] mb-1.5 md:mb-2 ml-1">WhatsApp Number *</label>
                                        <input 
                                            required name="phone" value={formData.phone} onChange={handleChange}
                                            className="w-full px-4 py-3.5 md:px-5 md:py-4 glass-input rounded-2xl text-sm font-bold text-[#102536] placeholder:text-[#8FA7B5] focus:outline-none focus:border-[#0085F5] transition-all"
                                            placeholder="+1 234 567 8900"
                                        />
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-xs md:text-[10px] font-black uppercase tracking-widest text-[#486581] mb-1.5 md:mb-2 ml-1">Email Address</label>
                                    <input 
                                        type="email" name="email" value={formData.email} onChange={handleChange}
                                        className="w-full px-4 py-3.5 md:px-5 md:py-4 glass-input rounded-2xl text-sm font-bold text-[#102536] placeholder:text-[#8FA7B5] focus:outline-none focus:border-[#0085F5] transition-all"
                                        placeholder="john@example.com"
                                    />
                                </div>

                                {/* Education-specific Target Destination & Highest Qualification fields commented out for business CRM alignment:
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[#486581] mb-2 ml-1">Target Destination</label>
                                        <select 
                                            name="interested_country" value={formData.interested_country} onChange={handleChange}
                                            className="w-full px-5 py-4 glass-input rounded-2xl text-sm font-bold text-[#102536] focus:outline-none focus:border-[#0085F5] transition-all cursor-pointer appearance-none"
                                        >
                                            <option value="">Select a Country...</option>
                                            <option value="USA">United States</option>
                                            <option value="UK">United Kingdom</option>
                                            <option value="Canada">Canada</option>
                                            <option value="Australia">Australia</option>
                                            <option value="Europe">Europe (General)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest text-[#486581] mb-2 ml-1">Highest Qualification</label>
                                        <select 
                                            name="academic_background" value={formData.academic_background} onChange={handleChange}
                                            className="w-full px-5 py-4 glass-input rounded-2xl text-sm font-bold text-[#102536] focus:outline-none focus:border-[#0085F5] transition-all cursor-pointer appearance-none"
                                        >
                                            <option value="">Select Level...</option>
                                            <option value="High School">High School (12th)</option>
                                            <option value="Bachelor">Bachelor's Degree</option>
                                            <option value="Master">Master's Degree</option>
                                        </select>
                                    </div>
                                </div>
                                */}

                                <button 
                                    type="submit" 
                                    disabled={status === 'loading' || status === 'success'}
                                    className={`w-full py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                                        status === 'success' 
                                            ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' 
                                            : status === 'error'
                                            ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                                            : 'glass-button-primary text-white shadow-xl shadow-[#0085F5]/30 hover:brightness-110 hover:-translate-y-0.5'
                                    }`}
                                >
                                    {status === 'loading' ? (
                                        <><Loader2 className="animate-spin" size={18} /> Processing...</>
                                    ) : status === 'success' ? (
                                        <><CheckCircle2 size={18} /> Application Received</>
                                    ) : status === 'error' ? (
                                        <>Submission Failed. Try Again.</>
                                    ) : (
                                        <><Send size={18} /> Submit Application</>
                                    )}
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default ContactPage;

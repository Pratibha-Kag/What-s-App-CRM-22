import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Scale, ArrowLeft } from 'lucide-react';
import useAppStore from '../../store/useStore';

const TermsAndConditions = () => {
    const { legalCompanyInfo } = useAppStore();
    const info = legalCompanyInfo || {};

    return (
        <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-[#334E68]">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs font-semibold text-[#486581] mb-6">
                <Link to="/" className="hover:text-[#0085F5] transition flex items-center gap-1">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Home
                </Link>
                <span>/</span>
                <span className="text-[#0085F5] font-bold">Terms &amp; Conditions</span>
            </div>

            {/* Header */}
            <div className="border-b border-white/70 pb-8 mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold glass-pill text-[#0085F5] mb-4">
                    <Scale className="w-3.5 h-3.5 text-[#0085F5]" />
                    <span>Master Service Agreement</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-[#182B36] tracking-tight mb-3">
                    Terms and Conditions of Service
                </h1>
                <p className="text-sm sm:text-base text-[#486581] max-w-3xl">
                    These Terms of Service govern your organization’s access to and usage of the WhatsApp CRM SaaS platform, integrations, and automated messaging infrastructure.
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#627D98] mt-4">
                    <span>Effective Date: <strong className="text-[#182B36]">{info.lastUpdated || 'November 27, 2026'}</strong></span>
                    <span>•</span>
                    <span>Version: <strong className="text-[#182B36]">3.1 (Draft)</strong></span>
                </div>
            </div>

            {/* DRAFT NOTICE BANNER */}
            <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 sm:p-5 mb-8 flex items-start gap-3.5 shadow-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    <strong className="text-amber-950 block mb-0.5 font-bold uppercase tracking-wider text-[11px]">
                        Draft Legal Notice — Client Approval Required
                    </strong>
                    {info.draftNotice || 'These terms of service are draft terms prepared for partner technical onboarding and platform demonstration. Formal client and legal counsel validation is required before production commercial enforcement.'}
                </div>
            </div>

            {/* Clauses */}
            <div className="space-y-6 text-sm leading-relaxed">
                {/* 1. Acceptance of Terms */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">1</span>
                        Acceptance of Terms &amp; Eligibility
                    </h2>
                    <p className="mb-3 text-[#334E68]">
                        By registering an account, accessing the CRM dashboard, connecting a WhatsApp Business Account (WABA), or consuming platform APIs, customer organizations agree to these Terms and Conditions.
                    </p>
                    <p className="text-[#486581]">
                        If you represent a commercial entity or organization, you affirm that you have authority to bind that entity to this service agreement.
                    </p>
                </section>

                {/* 2. User Roles & Workspace Responsibilities */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">2</span>
                        Role-Based Access &amp; Workspace Responsibilities
                    </h2>
                    <p className="mb-3 text-[#334E68]">
                        The platform enforces Role-Based Access Control (RBAC):
                    </p>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>
                            <strong className="text-[#182B36]">Super Admin:</strong> Manages system tenants, customer wallet balances, software reselling, and platform settings.
                        </li>
                        <li>
                            <strong className="text-[#182B36]">Customer Admin:</strong> Responsible for workspace agents, lead assignments, prepaid wallet funding, and messaging compliance within their tenant workspace.
                        </li>
                        <li>
                            <strong className="text-[#182B36]">Agents:</strong> Handle assigned customer lead records and communicate through authorized inbox channels.
                        </li>
                    </ul>
                </section>

                {/* 3. WhatsApp Messaging Policy & Anti-Spam Compliance */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">3</span>
                        WhatsApp Business Policy &amp; Anti-Spam Terms
                    </h2>
                    <div className="bg-rose-50/90 border border-rose-200 rounded-xl p-4 mb-4 text-xs text-rose-800">
                        <strong className="text-rose-900 block mb-1">Anti-Spam &amp; Consent Compliance:</strong>
                        Sending unsolicited messages or broadcasting non-consented promotions via WhatsApp is strictly prohibited.
                    </div>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>Customers must obtain verifiable prior opt-in consent before dispatching template messages.</li>
                        <li>Message templates must be submitted to and approved by Meta prior to broadcast.</li>
                        <li>Customers must promptly honor user opt-out requests (e.g., STOP or UNSUBSCRIBE).</li>
                    </ul>
                </section>

                {/* 4. White-Label Branding & Intellectual Property */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">4</span>
                        Intellectual Property &amp; Reselling Rights
                    </h2>
                    <p className="text-[#486581] mb-3">
                        {info.companyName} retains proprietary rights in the underlying WhatsApp CRM software architecture.
                    </p>
                    <p className="text-[#486581]">
                        Authorized tenants may configure branding tokens as permitted under their active software subscription plan.
                    </p>
                </section>

                {/* 5. Service Availability */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">5</span>
                        Service Availability
                    </h2>
                    <p className="text-[#486581]">
                        Service availability depends on underlying cloud infrastructure and third-party messaging APIs (Meta WhatsApp Cloud API, Telegram Bot API, and Google services). Scheduled maintenance windows are communicated in advance.
                    </p>
                </section>

                {/* 6. Limitation of Liability */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">6</span>
                        Limitation of Liability
                    </h2>
                    <p className="text-[#486581]">
                        In no event shall {info.companyName}, its directors, or affiliates be liable for indirect, incidental, or consequential damages arising out of the use or inability to use the CRM services.
                    </p>
                </section>

                {/* 7. Legal Contact */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">7</span>
                        Legal Department Contact
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs glass-card-subtle rounded-xl p-4">
                        <div>
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Legal &amp; Compliance</span>
                            <a href={`mailto:${info.legalEmail || 'legal@whatsappcrm.com'}`} className="text-[#0085F5] font-semibold hover:underline">
                                {info.legalEmail || 'legal@whatsappcrm.com'}
                            </a>
                            <span className="text-[#486581] block text-[11px] mt-0.5">Corporate Phone: {info.phone}</span>
                        </div>
                        <div>
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Jurisdiction</span>
                            <span className="text-[#182B36] font-semibold block">Mumbai, Maharashtra, India</span>
                            <span className="text-[#486581] text-[11px]">Subject to Applicable Commercial Law</span>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default TermsAndConditions;

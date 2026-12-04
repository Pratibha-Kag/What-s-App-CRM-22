import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, AlertTriangle, ArrowLeft } from 'lucide-react';
import useAppStore from '../../store/useStore';

const PrivacyPolicy = () => {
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
                <span className="text-[#0085F5] font-bold">Privacy Policy</span>
            </div>

            {/* Header */}
            <div className="border-b border-white/70 pb-8 mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold glass-pill text-[#0085F5] mb-4">
                    <Shield className="w-3.5 h-3.5 text-[#0085F5]" />
                    <span>Data Protection &amp; Privacy Standards</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-[#182B36] tracking-tight mb-3">
                    Privacy Policy
                </h1>
                <p className="text-sm sm:text-base text-[#486581] max-w-3xl">
                    This Privacy Policy outlines how {info.companyName || 'WhatsApp CRM Technologies Private Limited'} collects, processes, stores, and protects customer and business lead information.
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#627D98] mt-4">
                    <span>Effective Date: <strong className="text-[#182B36]">{info.lastUpdated || 'November 27, 2026'}</strong></span>
                    <span>•</span>
                    <span>Version: <strong className="text-[#182B36]">2.4 (Draft)</strong></span>
                </div>
            </div>

            {/* DRAFT NOTICE BANNER */}
            <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 sm:p-5 mb-8 flex items-start gap-3.5 shadow-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    <strong className="text-amber-950 block mb-0.5 font-bold uppercase tracking-wider text-[11px]">
                        Draft Content — Client Approval Required
                    </strong>
                    {info.draftNotice || 'This document is a demonstration draft prepared for platform testing and Meta Tech Partner compliance review. It requires formal legal review and explicit client sign-off before production commercial deployment.'}
                </div>
            </div>

            {/* Policy Sections */}
            <div className="space-y-6 text-sm leading-relaxed">
                {/* 1. Introduction & Scope */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">1</span>
                        Introduction &amp; Scope
                    </h2>
                    <p className="mb-3 text-[#334E68]">
                        {info.companyName || 'WhatsApp CRM Technologies Private Limited'} (&quot;Company&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) operates the WhatsApp CRM multi-tenant software application and associated website platforms.
                    </p>
                    <p className="text-[#486581]">
                        This policy governs privacy practices for software users, tenant organizations (Customer Admins, Agents), website visitors, and prospective business leads whose contact details are managed through the CRM software.
                    </p>
                </section>

                {/* 2. Information We Collect */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">2</span>
                        Information We Collect
                    </h2>
                    <div className="space-y-3">
                        <div>
                            <strong className="text-[#182B36] block mb-1">A. Tenant &amp; Account Information</strong>
                            <p className="text-[#486581]">
                                When a customer organization subscribes, we collect corporate business names, workspace identifiers, authorized administrator names, official email addresses, billing addresses, and payment transaction metadata.
                            </p>
                        </div>
                        <div>
                            <strong className="text-[#182B36] block mb-1">B. Lead &amp; Contact Data</strong>
                            <p className="text-[#486581]">
                                Our CRM processes prospective business leads uploaded by tenant administrators or received via authorized integrations (Meta Ads, Google Ads, Google Sheets, and External Software APIs). Data elements include full name, telephone number, email, region, and consultation notes.
                            </p>
                        </div>
                        <div>
                            <strong className="text-[#182B36] block mb-1">C. Technical &amp; Diagnostic Logs</strong>
                            <p className="text-[#486581]">
                                IP addresses, browser metadata, timestamped session tokens, and audit telemetry required for system security, role-based auditing, and fraud prevention.
                            </p>
                        </div>
                    </div>
                </section>

                {/* 3. WhatsApp Business API & Meta Data Handling */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">3</span>
                        WhatsApp Business API &amp; Meta Data Compliance
                    </h2>
                    <p className="mb-3 text-[#334E68]">
                        Operating on the Meta Business Platform, we adhere to the <strong>WhatsApp Business Solution Terms</strong> and <strong>Meta Platform Terms</strong>:
                    </p>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>
                            <strong className="text-[#182B36]">Opt-In Consent:</strong> Customer organizations must ensure that all messaging recipients have provided explicit opt-in consent prior to receiving marketing, utility, or authentication messages.
                        </li>
                        <li>
                            <strong className="text-[#182B36]">No Selling or Unauthorized Export:</strong> We never sell, rent, monetize, or transfer WhatsApp conversational message contents or user telephone numbers to third-party data brokers.
                        </li>
                        <li>
                            <strong className="text-[#182B36]">Encrypted Transmission:</strong> Messages dispatched through the WhatsApp Cloud API are transmitted over secure HTTPS/TLS channels.
                        </li>
                    </ul>
                </section>

                {/* 4. Purpose of Processing */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">4</span>
                        How We Use Your Information
                    </h2>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>To provide, operate, and maintain the multi-tenant WhatsApp CRM platform.</li>
                        <li>To process customer leads, schedule appointments, and route automated WhatsApp and Telegram notifications.</li>
                        <li>To manage prepaid customer wallets, calculate message unit deductions, and generate billing statements.</li>
                        <li>To monitor platform health, detect unauthorized logins, and enforce tenant workspace isolation.</li>
                    </ul>
                </section>

                {/* 5. Data Security & Storage */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">5</span>
                        Data Security &amp; Storage
                    </h2>
                    <p className="text-[#486581] mb-3">
                        We implement technical and organizational security controls, including role-based access control (RBAC), token scoping, and isolated tenant workspaces preventing cross-workspace data access.
                    </p>
                </section>

                {/* 6. User Rights & Data Subject Access */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">6</span>
                        Your Privacy Rights
                    </h2>
                    <p className="text-[#486581] mb-3">
                        Depending on applicable regulations, you hold the right to:
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-[#486581]">
                        <li>Request access to personal data stored regarding your account or lead profile.</li>
                        <li>Request rectification of incomplete or inaccurate contact records.</li>
                        <li>Request erasure of your data from active CRM databases.</li>
                        <li>Opt-out of automated marketing broadcast campaigns at any time by replying &quot;STOP&quot; on WhatsApp.</li>
                    </ul>
                </section>

                {/* 7. Corporate Contact Information */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">7</span>
                        Data Protection Officer &amp; Contact
                    </h2>
                    <p className="text-[#486581] mb-4">
                        For questions, privacy inquiries, or data deletion requests, contact our Data Protection team:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs glass-card-subtle rounded-xl p-4">
                        <div>
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Corporate Entity</span>
                            <strong className="text-[#182B36]">{info.companyName}</strong>
                            <span className="text-[#486581] block font-mono text-[11px] mt-0.5">CIN: {info.cin}</span>
                        </div>
                        <div>
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Privacy Inquiries</span>
                            <a href={`mailto:${info.privacyEmail || 'privacy@whatsappcrm.com'}`} className="text-[#0085F5] font-semibold hover:underline">
                                {info.privacyEmail || 'privacy@whatsappcrm.com'}
                            </a>
                            <span className="text-[#486581] block text-[11px] mt-0.5">{info.phone}</span>
                        </div>
                        <div className="col-span-1 sm:col-span-2 pt-2 border-t border-white/60">
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Registered Office Address</span>
                            <span className="text-[#334E68]">{info.address}</span>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default PrivacyPolicy;

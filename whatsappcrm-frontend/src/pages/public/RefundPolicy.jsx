import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CreditCard, ArrowLeft, Clock } from 'lucide-react';
import useAppStore from '../../store/useStore';

const RefundPolicy = () => {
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
                <span className="text-[#0085F5] font-bold">Refund Policy</span>
            </div>

            {/* Header */}
            <div className="border-b border-white/70 pb-8 mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold glass-pill text-[#0085F5] mb-4">
                    <CreditCard className="w-3.5 h-3.5 text-[#0085F5]" />
                    <span>Billing &amp; Financial Terms</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-[#182B36] tracking-tight mb-3">
                    Refund &amp; Cancellation Policy
                </h1>
                <p className="text-sm sm:text-base text-[#486581] max-w-3xl">
                    Guidelines governing customer software subscriptions, prepaid messaging wallet recharges, and payment dispute resolution.
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#627D98] mt-4">
                    <span>Effective Date: <strong className="text-[#182B36]">{info.lastUpdated || 'November 27, 2026'}</strong></span>
                    <span>•</span>
                    <span>Version: <strong className="text-[#182B36]">1.8 (Draft)</strong></span>
                </div>
            </div>

            {/* DRAFT NOTICE BANNER */}
            <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 sm:p-5 mb-8 flex items-start gap-3.5 shadow-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    <strong className="text-amber-950 block mb-0.5 font-bold uppercase tracking-wider text-[11px]">
                        Draft Policy Notice — Client Legal Confirmation Pending
                    </strong>
                    {info.draftNotice || 'This refund policy is a demonstration draft prepared for partner onboarding and platform auditing. Explicit client approval is required before commercial enforcement.'}
                </div>
            </div>

            {/* Content Sections */}
            <div className="space-y-6 text-sm leading-relaxed">
                {/* 1. Software Subscriptions */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">1</span>
                        Software Subscription Licenses
                    </h2>
                    <p className="mb-3 text-[#334E68]">
                        WhatsApp CRM SaaS licenses (Super Admin, Customer Admin, and Agent seat allocations) are billed according to agreed commercial subscription terms.
                    </p>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>
                            <strong className="text-[#182B36]">Cancellation Terms:</strong> Subscription plans may be cancelled prior to the next billing cycle as defined in your service agreement.
                        </li>
                        <li>
                            <strong className="text-[#182B36]">Renewals:</strong> Recurring charges apply per active subscription period unless cancelled beforehand.
                        </li>
                    </ul>
                </section>

                {/* 2. Customer Prepaid Wallet & Messaging Deductions */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">2</span>
                        Prepaid Customer Wallet Balances
                    </h2>
                    <p className="mb-3 text-[#334E68]">
                        Messaging usage is deducted from the customer&apos;s prepaid closed-system wallet according to configured rate cards (Marketing, Utility, Authentication, Service, AI &amp; Lead Finder):
                    </p>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>
                            <strong className="text-[#182B36]">Closed-System Prepaid Credits:</strong> Credits are used strictly for platform services with no cash withdrawal or peer-to-peer transfer.
                        </li>
                        <li>
                            <strong className="text-[#182B36]">Failed Deliveries:</strong> Held amounts for failed message deliveries are automatically released back to the workspace wallet ledger.
                        </li>
                    </ul>
                </section>

                {/* 3. Failed Transactions & Disputed Recharges */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">3</span>
                        Disputed Transactions &amp; Failed Recharges
                    </h2>
                    <p className="text-[#486581] mb-3">
                        If a customer wallet recharge encounters a gateway timeout or banking failure where funds are debited from the bank but not credited:
                    </p>
                    <ul className="list-disc pl-5 space-y-2 text-[#486581]">
                        <li>Webhook reconciliation verifies payment gateway records before crediting the append-only wallet ledger.</li>
                        <li>If the payment gateway issues a reversal, corresponding adjustments are recorded in the transaction ledger.</li>
                    </ul>
                </section>

                {/* 4. Refund Request Procedure */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">4</span>
                        Billing Review Process
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#0085F5] font-bold block mb-1">Step 1: Written Notice</span>
                            <p className="text-[#486581]">Email billing@whatsappcrm.com with your Customer ID and transaction reference number.</p>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#0085F5] font-bold block mb-1">Step 2: Audit Review</span>
                            <p className="text-[#486581]">Finance reviews transaction logs and gateway settlement records.</p>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#0085F5] font-bold block mb-1">Step 3: Resolution</span>
                            <p className="text-[#486581]">Approved adjustments or reversals are processed to the original payment source.</p>
                        </div>
                    </div>
                </section>

                {/* 5. Contact & Support */}
                <section className="glass-card rounded-2xl p-6">
                    <h2 className="text-lg font-bold text-[#182B36] mb-3 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#0085F5]/15 text-[#0085F5] text-xs flex items-center justify-center font-bold shrink-0">5</span>
                        Billing Support &amp; Contact
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs glass-card-subtle rounded-xl p-4">
                        <div>
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Billing Department</span>
                            <a href={`mailto:${info.billingEmail || 'billing@whatsappcrm.com'}`} className="text-[#0085F5] font-semibold hover:underline">
                                {info.billingEmail || 'billing@whatsappcrm.com'}
                            </a>
                            <span className="text-[#486581] block text-[11px] mt-0.5">Phone: {info.phone}</span>
                        </div>
                        <div>
                            <span className="text-[#627D98] block mb-0.5 font-semibold">Support Hours</span>
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                Business Hours (Mon–Fri)
                            </span>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default RefundPolicy;

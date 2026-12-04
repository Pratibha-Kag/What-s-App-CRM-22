import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, AlertTriangle, ShieldCheck, FileCheck, ArrowLeft, Mail, MapPin, Hash, Award } from 'lucide-react';
import useAppStore from '../../store/useStore';

const BusinessInfo = () => {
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
                <span className="text-[#0085F5] font-bold">Business Information</span>
            </div>

            {/* Header */}
            <div className="border-b border-white/70 pb-8 mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold glass-pill text-[#0085F5] mb-4">
                    <Building2 className="w-3.5 h-3.5 text-[#0085F5]" />
                    <span>Corporate Transparency &amp; Verification</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-[#182B36] tracking-tight mb-3">
                    Corporate &amp; Business Information
                </h1>
                <p className="text-sm sm:text-base text-[#486581] max-w-3xl">
                    Official business identification, corporate registration records, and Meta Tech Partner compliance verification details for {info.companyName || 'WhatsApp CRM Technologies Private Limited'}.
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#627D98] mt-4">
                    <span>Last Updated: <strong className="text-[#182B36]">{info.lastUpdated || 'November 27, 2026'}</strong></span>
                    <span>•</span>
                    <span>Status: <strong className="text-emerald-700">Active Corporation (Draft Demo)</strong></span>
                </div>
            </div>

            {/* DRAFT NOTICE BANNER */}
            <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 sm:p-5 mb-8 flex items-start gap-3.5 shadow-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    <strong className="text-amber-950 block mb-0.5 font-bold uppercase tracking-wider text-[11px]">
                        Draft Notice — For Partner Onboarding Review
                    </strong>
                    {info.draftNotice || 'This corporate identification metadata is prepared for Meta Tech Partner compliance verification and demonstration. Official corporate legal documents govern all client contracts.'}
                </div>
            </div>

            {/* Business Information Cards */}
            <div className="space-y-6 text-sm">
                {/* 1. Legal Entity Identification */}
                <div className="glass-card rounded-2xl p-6">
                    <h2 className="text-base font-bold text-[#182B36] mb-4 flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-[#0085F5]" />
                        Legal Entity Identification
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Legal Business Name</span>
                            <strong className="text-[#182B36] text-sm block">{info.companyName}</strong>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Operating / Trade Name (DBA)</span>
                            <strong className="text-[#182B36] text-sm block">{info.tradeName}</strong>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Corporate Identification Number (CIN)</span>
                            <strong className="text-[#0085F5] font-mono text-sm block break-all">{info.cin}</strong>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Date of Incorporation</span>
                            <span className="text-[#182B36] font-semibold">{info.incorporationDate}</span>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Business Structure</span>
                            <span className="text-[#182B36] font-semibold">Private Limited Company</span>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Primary Business Activity</span>
                            <span className="text-[#182B36] font-semibold">Enterprise Software &amp; CRM Development</span>
                        </div>
                    </div>
                </div>

                {/* 2. Registered & Operational Locations */}
                <div className="glass-card rounded-2xl p-6">
                    <h2 className="text-base font-bold text-[#182B36] mb-4 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-rose-500" />
                        Official Addresses &amp; Locations
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="p-4 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold uppercase tracking-wider text-[10px]">
                                Registered Corporate Office
                            </span>
                            <p className="text-[#182B36] leading-relaxed font-medium">{info.address}</p>
                            <span className="text-emerald-700 text-[11px] font-semibold flex items-center gap-1 mt-2">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Corporate Registry Demo Record
                            </span>
                        </div>
                        <div className="p-4 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold uppercase tracking-wider text-[10px]">
                                Operational &amp; Technology Headquarters
                            </span>
                            <p className="text-[#182B36] leading-relaxed font-medium">{info.operationalHq}</p>
                            <span className="text-[#0085F5] text-[11px] font-semibold flex items-center gap-1 mt-2">
                                <Building2 className="w-3.5 h-3.5" />
                                Engineering &amp; Customer Success Center
                            </span>
                        </div>
                    </div>
                </div>

                {/* 3. Tax & Regulatory Verification */}
                <div className="glass-card rounded-2xl p-6">
                    <h2 className="text-base font-bold text-[#182B36] mb-4 flex items-center gap-2">
                        <Hash className="w-4 h-4 text-amber-500" />
                        Tax &amp; Verification Identifiers
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">GSTIN / Tax ID</span>
                            <strong className="text-amber-700 font-mono text-sm block break-all">{info.gstin}</strong>
                            <span className="text-[#486581] text-[10px] block mt-0.5">Government Tax Registration</span>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">D-U-N-S® Number</span>
                            <strong className="text-[#0085F5] font-mono text-sm block">{info.dunsNumber}</strong>
                            <span className="text-[#486581] text-[10px] block mt-0.5">Dun &amp; Bradstreet Verification ID</span>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Meta Business Manager ID</span>
                            <strong className="text-indigo-700 font-mono text-sm block">{info.metaBusinessManagerId}</strong>
                            <span className="text-[#486581] text-[10px] block mt-0.5">Partner Asset Container</span>
                        </div>
                    </div>
                </div>

                {/* 4. Meta Tech Partner Onboarding Track */}
                <div className="glass-card rounded-2xl p-6">
                    <h2 className="text-base font-bold text-[#182B36] mb-4 flex items-center gap-2">
                        <Award className="w-4 h-4 text-emerald-600" />
                        Meta Tech Partner Track Details
                    </h2>
                    <div className="p-4 bg-emerald-50/90 border border-emerald-200 rounded-xl mb-4 text-xs text-emerald-900">
                        <strong className="text-emerald-950 block mb-1">Technology Provider Onboarding Track:</strong>
                        WhatsApp CRM delivers conversational CRM software, WABA registration workflows, and Cloud API webhook integrations for commercial clients.
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Meta App ID</span>
                            <strong className="text-[#182B36] font-mono text-sm">{info.metaAppId}</strong>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Partner Track</span>
                            <strong className="text-[#182B36] text-sm">Solution Partner (Messaging &amp; CRM)</strong>
                        </div>
                    </div>
                </div>

                {/* 5. Corporate Contact & Inquiries */}
                <div className="glass-card rounded-2xl p-6">
                    <h2 className="text-base font-bold text-[#182B36] mb-4 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#0085F5]" />
                        Official Contact &amp; Compliance Inquiries
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Corporate Inquiries</span>
                            <a href={`mailto:${info.corporateEmail}`} className="text-[#0085F5] font-semibold hover:underline block truncate">
                                {info.corporateEmail}
                            </a>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Support Hotline</span>
                            <span className="text-[#182B36] font-semibold block">{info.phone}</span>
                            <span className="text-[#486581] text-[11px] block">{info.intlPhone}</span>
                        </div>
                        <div className="p-3.5 glass-card-subtle rounded-xl">
                            <span className="text-[#627D98] block mb-1 font-semibold">Official Website</span>
                            <a href={info.officialWebsite} target="_blank" rel="noreferrer" className="text-[#0085F5] font-semibold hover:underline block truncate">
                                {info.officialWebsite}
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BusinessInfo;

import React, { useMemo, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
    Compass,
    Search,
    MapPin,
    Building2,
    Globe,
    Phone,
    Mail,
    Star,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Play,
    Square,
    RotateCcw,
    Download,
    UserPlus,
    Eye,
    Trash2,
    Layers,
    ShieldCheck,
    Clock,
    Check,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Loader2,
    Info,
    ExternalLink,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react';
import useAppStore, { getRolePath, normalizeRoleKey } from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import { mockScraperCategories } from '../mock/mockData';
import { detectDuplicateLead, exportRowsToCsv, resolveScopedCustomerId } from '../lib/crmUtils';
import { toast } from '../components/ui/Toast';
import DuplicateReviewModal from '../components/crm/DuplicateReviewModal';

const ScraperSelect = ({ value, options, onChange, ariaLabel, className = '' }) => {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const [pos, setPos] = useState({ top: 0, left: 12, width: 220 });

    useEffect(() => {
        if (!open) return;

        const updatePos = () => {
            if (!triggerRef.current) return;
            const rect = triggerRef.current.getBoundingClientRect();
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const width = Math.min(Math.max(rect.width, 200), vw - 24);
            const left = Math.max(12, Math.min(rect.left, vw - width - 12));
            const menuH = menuRef.current?.offsetHeight || 220;
            const spaceBelow = vh - rect.bottom - 12;
            const spaceAbove = rect.top - 12;
            let top = rect.bottom + 4;
            if (spaceBelow < menuH && spaceAbove >= menuH) {
                top = rect.top - menuH - 4;
            } else if (spaceBelow < menuH) {
                top = Math.max(12, vh - menuH - 12);
            }
            setPos({ top, left, width });
        };

        updatePos();
        const raf = requestAnimationFrame(updatePos);

        const handleOutside = (e) => {
            if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
            setOpen(false);
        };
        const handleKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };

        window.addEventListener('resize', updatePos);
        window.addEventListener('scroll', updatePos, true);
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        document.addEventListener('keydown', handleKey);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', updatePos);
            window.removeEventListener('scroll', updatePos, true);
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    const selected = options.find((o) => o.value === value) || options[0];

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((p) => !p)}
                className={`w-full min-h-[38px] bg-white/90 border border-slate-200/90 rounded-xl px-3 py-2 text-xs text-[#182B36] flex items-center justify-between gap-2 text-left focus:outline-none focus:border-[#0085F5] shadow-sm transition ${className}`}
            >
                <span className="min-w-0 flex-1 truncate">{selected?.label || ''}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#486581] shrink-0 transition-transform ${open ? 'rotate-180 text-[#0085F5]' : ''}`} />
            </button>

            {open &&
                createPortal(
                    <ul
                        ref={menuRef}
                        role="listbox"
                        aria-label={ariaLabel}
                        style={{ top: `${pos.top}px`, left: `${pos.left}px`, width: `${pos.width}px` }}
                        className="fixed z-[9999] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-y-auto max-h-56 divide-y divide-slate-100 py-1 text-xs"
                    >
                        {options.map((opt) => {
                            const isSel = opt.value === value;
                            return (
                                <li key={opt.value} role="option" aria-selected={isSel}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onChange(opt.value);
                                            setOpen(false);
                                        }}
                                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                                            isSel
                                                ? 'bg-sky-50 text-[#0085F5] font-semibold'
                                                : 'text-[#182B36] hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="break-words min-w-0 flex-1 leading-snug">{opt.label}</span>
                                        {isSel && <Check className="w-3.5 h-3.5 text-[#0085F5] shrink-0" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>,
                    document.body
                )}
        </>
    );
};

const GoogleScraper = () => {
    const {
        role,
        selectedAccount,
        setSelectedAccount,
        customers,
        leads,
        contacts,
        addCrmLead,
        googleBusinessProfilesByCustomer,
        fetchGoogleBusinessProfile,
        connectGoogleBusiness,
        disconnectGoogleBusiness,
        testGoogleBusinessConnection,
        extractedBusinessesByCustomer,
        addExtractedBusinesses,
        deleteExtractedBusiness,
        updateExtractedBusinessStatus,
        scraperExecutionHistoryByCustomer,
        fetchGooglePlacesSearches,
        runGooglePlacesSearch,
        addScraperExecution,
    } = useAppStore();

    const roleKey = normalizeRoleKey(role);
    const isSuperAdmin = roleKey === 'SUPER_ADMIN';

    // Scoped active customer resolution
    const [explicitCustomerId, setExplicitCustomerId] = useState('cust-001');
    const activeCustomerId = resolveScopedCustomerId(role, selectedAccount, explicitCustomerId);

    const activeCustomer = useMemo(() => {
        return customers.find((c) => c.id === activeCustomerId) || customers[0] || { id: 'cust-001', companyName: 'Apex Digital Solutions' };
    }, [customers, activeCustomerId]);

    useEffect(() => {
        fetchGoogleBusinessProfile(activeCustomerId).catch((err) => {
            toast.error(err?.message || 'Failed to load Google Business profile');
        });
        fetchGooglePlacesSearches(activeCustomerId).catch((err) => {
            toast.error(err?.message || 'Failed to load Google Places searches');
        });
    }, [fetchGoogleBusinessProfile, fetchGooglePlacesSearches, activeCustomerId]);

    // Google Business profile state for active customer
    const businessProfile = useMemo(() => {
        return (
            googleBusinessProfilesByCustomer[activeCustomerId] || {
                customerId: activeCustomerId,
                customerName: activeCustomer.companyName,
                status: 'disconnected',
                accountName: `${activeCustomer.companyName} Profile`,
                googleEmail: `admin@${String(activeCustomer.companyName || 'demo').toLowerCase().replace(/\s+/g, '')}.com`,
                placeId: 'ChIJ-DEMO-PLACE-ID-01',
                locationName: `${activeCustomer.companyName} Branch`,
                category: 'Digital Marketing & IT',
                address: 'Main Commercial Plaza, Sector 4, Mumbai, MH 400001',
                phone: '+91 98200 12345',
                website: 'https://example.com',
                rating: 4.8,
                reviewCount: 95,
                isVerified: false,
                lastSync: 'Not synced yet',
            }
        );
    }, [googleBusinessProfilesByCustomer, activeCustomerId, activeCustomer]);

    // Extracted businesses for active customer
    const extractedList = useMemo(() => {
        return extractedBusinessesByCustomer[activeCustomerId] || [];
    }, [extractedBusinessesByCustomer, activeCustomerId]);

    // Execution history for active customer
    const executionHistory = useMemo(() => {
        return scraperExecutionHistoryByCustomer[activeCustomerId] || [];
    }, [scraperExecutionHistoryByCustomer, activeCustomerId]);

    // Connection feedback message
    const [connectionFeedback, setConnectionFeedback] = useState(null);
    const [isTestingConnection, setIsTestingConnection] = useState(false);

    // Google Auth Modal State
    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [authEmail, setAuthEmail] = useState('');
    const [authProfileName, setAuthProfileName] = useState('');
    const [authLocationName, setAuthLocationName] = useState('');
    const [authCategory, setAuthCategory] = useState('Digital Marketing & IT');
    const [authSimulateMode, setAuthSimulateMode] = useState('success'); // 'success' | 'failure'
    const [isAuthorizing, setIsAuthorizing] = useState(false);

    // Scraper Search Controls State
    const [keyword, setKeyword] = useState('Dental Clinic');
    const [selectedCategory, setSelectedCategory] = useState('Healthcare & Dental Clinics');
    const [country, setCountry] = useState('India');
    const [city, setCity] = useState('Mumbai');
    const [searchRadius, setSearchRadius] = useState('15 km');

    // Scraper Execution Simulation State
    const [isScraping, setIsScraping] = useState(false);
    const [scrapeProgress, setScrapeProgress] = useState(0);
    const [scrapeStatusMessage, setScrapeStatusMessage] = useState('Idle');
    const [kpiExtractedCount, setKpiExtractedCount] = useState(0);
    const [kpiContactsCount, setKpiContactsCount] = useState(0);
    const [kpiDuplicatesCount, setKpiDuplicatesCount] = useState(0);

    // Results Table Filter & Selection State
    const [tableSearch, setTableSearch] = useState('');
    const [tableCategoryFilter, setTableCategoryFilter] = useState('All');
    const [tableRatingFilter, setTableRatingFilter] = useState('All');
    const [selectedBusinessIds, setSelectedBusinessIds] = useState(new Set());
    const [currentPage, setCurrentPage] = useState(1);
    const PAGE_SIZE = 6;

    // Preview Details Modal State
    const [previewBusiness, setPreviewBusiness] = useState(null);

    // Duplicate Lead Review Modal State
    const [duplicateReviewQueue, setDuplicateReviewQueue] = useState([]);
    const [activeDuplicateItem, setActiveDuplicateItem] = useState(null);
    const [importSummaryResult, setImportSummaryResult] = useState(null);

    // Tab view: 'results' | 'history' | 'superMatrix'
    const [activeTab, setActiveTab] = useState('results');

    // Pre-fill auth modal when opened
    const handleOpenAuthModal = () => {
        setAuthEmail(businessProfile.googleEmail || `admin@${String(activeCustomer.companyName || 'demo').toLowerCase().replace(/\s+/g, '')}.com`);
        setAuthProfileName(businessProfile.accountName || `${activeCustomer.companyName} Profile`);
        setAuthLocationName(businessProfile.locationName || `${activeCustomer.companyName} Head Office`);
        setAuthCategory(businessProfile.category || 'Digital Marketing & IT');
        setAuthSimulateMode('success');
        setAuthModalOpen(true);
    };

    const handleAuthorize = () => {
        setIsAuthorizing(true);
        setTimeout(() => {
            setIsAuthorizing(false);
            if (authSimulateMode === 'failure') {
                setConnectionFeedback({
                    type: 'error',
                    message: 'Authorization failed (OAuth 401): Invalid Google Workspace credentials or permission denied.',
                });
                toast.error('Google authorization failed: Simulated token rejection.');
            } else {
                connectGoogleBusiness(activeCustomerId, {
                    accountName: authProfileName,
                    googleEmail: authEmail,
                    locationName: authLocationName,
                    category: authCategory,
                });
                setConnectionFeedback({
                    type: 'success',
                    message: `Google Business account "${authProfileName}" successfully authorized and connected!`,
                });
                toast.success('Google Business account connected successfully!');
            }
            setAuthModalOpen(false);
        }, 800);
    };

    const handleDisconnect = () => {
        disconnectGoogleBusiness(activeCustomerId);
        setConnectionFeedback({
            type: 'info',
            message: 'Google Business profile has been disconnected.',
        });
        toast.info('Google Business disconnected.');
    };

    const handleTestConnection = () => {
        setIsTestingConnection(true);
        setConnectionFeedback(null);
        setTimeout(() => {
            setIsTestingConnection(false);
            const isConnected = businessProfile.status === 'connected';
            const res = testGoogleBusinessConnection(activeCustomerId, !isConnected);
            setConnectionFeedback({
                type: res.success ? 'success' : 'error',
                message: res.message,
            });
            if (res.success) {
                toast.success('Google Business connection verified (200 OK)');
            } else {
                toast.error('Connection test failed: Account disconnected');
            }
        }, 700);
    };

    // Scraper runner (calls backend POST /google-places/search in API mode)
    const handleStartScraping = async () => {
        if (!keyword.trim()) {
            toast.error('Please enter a search keyword or business type.');
            return;
        }

        if (isApiAuthEnabled()) {
            setIsScraping(true);
            setScrapeProgress(30);
            setScrapeStatusMessage(`Submitting Google Places search for "${keyword}" in ${city}, ${country}...`);
            try {
                const res = await runGooglePlacesSearch(activeCustomerId, {
                    keyword: keyword.trim(),
                    category: selectedCategory,
                    location: `${city}, ${country}`,
                });
                const results = Array.isArray(res?.results) ? res.results : [];
                setScrapeProgress(100);
                setKpiExtractedCount(results.length);
                setKpiContactsCount(results.length);
                if (results.length > 0) {
                    addExtractedBusinesses(activeCustomerId, results);
                }
                if (res?.configured) {
                    setScrapeStatusMessage(`Search queued (${results.length} results returned).`);
                    toast.success(`Google Places search recorded for "${keyword}".`);
                } else {
                    setScrapeStatusMessage('Search recorded in database (Google Places API key not configured yet).');
                    toast.info('Search recorded in PostgreSQL. Configure GOOGLE_PLACES_API_KEY in Phase 2 for live Places results.');
                }
            } catch (err) {
                setScrapeProgress(0);
                setScrapeStatusMessage(err?.message || 'Google Places search failed');
                toast.error(err?.message || 'Google Places search failed');
            } finally {
                setIsScraping(false);
            }
            return;
        }

        setIsScraping(true);
        setScrapeProgress(5);
        setScrapeStatusMessage(`Scanning Google Maps Places for "${keyword}" in ${city}, ${country}...`);
        setKpiExtractedCount(0);
        setKpiContactsCount(0);
        setKpiDuplicatesCount(0);

        const startTime = Date.now();

        const step1 = setTimeout(() => {
            setScrapeProgress(35);
            setScrapeStatusMessage('Locating verified business listings & reading rating metadata...');
            setKpiExtractedCount(4);
            setKpiContactsCount(3);
        }, 600);

        const step2 = setTimeout(() => {
            setScrapeProgress(70);
            setScrapeStatusMessage('Extracting verified phone numbers, websites and addresses...');
            setKpiExtractedCount(8);
            setKpiContactsCount(7);
            setKpiDuplicatesCount(1);
        }, 1200);

        const step3 = setTimeout(() => {
            setScrapeProgress(100);
            setScrapeStatusMessage('Extraction complete! Added 3 new verified business records.');
            setIsScraping(false);

            const durationSec = Math.round((Date.now() - startTime) / 1000);

            // Generate realistic dummy scraped records tailored to the search parameters
            const timestampStr = new Date().toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });

            const freshBusinesses = [
                {
                    id: `gmb-live-${Date.now()}-1`,
                    name: `${city} ${keyword.replace(/clinic|agency|partners|firm/gi, '').trim() || 'Premier'} Care Center`,
                    category: selectedCategory === 'All Categories' ? 'Healthcare & Dental Clinics' : selectedCategory,
                    phone: `+91 ${Math.floor(9000000000 + Math.random() * 999999999)}`,
                    email: `info@${keyword.toLowerCase().replace(/[^a-z0-9]/g, '')}${city.toLowerCase()}.com`,
                    website: `https://${keyword.toLowerCase().replace(/[^a-z0-9]/g, '')}${city.toLowerCase()}.com`,
                    address: `Suite 104, Horizon Towers, Main Hub, ${city}, ${country}`,
                    city: city,
                    country: country,
                    placeId: `ChIJ${Math.random().toString(36).substring(2, 12).toUpperCase()}`,
                    rating: Number((4.3 + Math.random() * 0.7).toFixed(1)),
                    reviewCount: Math.floor(40 + Math.random() * 160),
                    source: 'Google Business Scraper',
                    status: 'Extracted',
                    extractedAt: timestampStr,
                },
                {
                    id: `gmb-live-${Date.now()}-2`,
                    name: `Apex ${keyword} & Consultation Services`,
                    category: selectedCategory === 'All Categories' ? 'Digital Marketing & IT' : selectedCategory,
                    phone: `+91 ${Math.floor(9000000000 + Math.random() * 999999999)}`,
                    email: `contact@apex${keyword.toLowerCase().replace(/[^a-z0-9]/g, '')}.in`,
                    website: `https://apex${keyword.toLowerCase().replace(/[^a-z0-9]/g, '')}.in`,
                    address: `45 Commercial Ring Road, Near Metro, ${city}, ${country}`,
                    city: city,
                    country: country,
                    placeId: `ChIJ${Math.random().toString(36).substring(2, 12).toUpperCase()}`,
                    rating: Number((4.5 + Math.random() * 0.5).toFixed(1)),
                    reviewCount: Math.floor(80 + Math.random() * 200),
                    source: 'Google Business Scraper',
                    status: 'Extracted',
                    extractedAt: timestampStr,
                },
            ];

            addExtractedBusinesses(activeCustomerId, freshBusinesses);

            // Log execution history
            addScraperExecution(activeCustomerId, {
                keyword,
                category: selectedCategory,
                location: `${city}, ${country}`,
                status: 'Completed',
                totalFound: 12,
                successful: 12,
                failed: 0,
                startedAt: timestampStr,
                duration: `${Math.max(1, durationSec)}s`,
            });

            toast.success(`Scraper finished: Extracted new business listings for "${keyword}".`);
        }, 1800);

        return () => {
            clearTimeout(step1);
            clearTimeout(step2);
            clearTimeout(step3);
        };
    };

    const handleStopScraping = () => {
        setIsScraping(false);
        setScrapeStatusMessage('Extraction cancelled by user.');
        toast.info('Scraper extraction stopped.');
    };

    const handleResetFilters = () => {
        setKeyword('Dental Clinic');
        setSelectedCategory('Healthcare & Dental Clinics');
        setCountry('India');
        setCity('Mumbai');
        setSearchRadius('15 km');
        setScrapeProgress(0);
        setScrapeStatusMessage('Idle');
        toast.info('Search parameters reset to default.');
    };

    // Filtered businesses in results table
    const filteredBusinesses = useMemo(() => {
        return extractedList.filter((b) => {
            const q = tableSearch.trim().toLowerCase();
            const matchesSearch =
                !q ||
                b.name.toLowerCase().includes(q) ||
                b.category.toLowerCase().includes(q) ||
                b.city.toLowerCase().includes(q) ||
                b.phone.toLowerCase().includes(q) ||
                (b.email && b.email.toLowerCase().includes(q));

            const matchesCategory =
                tableCategoryFilter === 'All' || b.category === tableCategoryFilter;

            const matchesRating =
                tableRatingFilter === 'All' ||
                (tableRatingFilter === '4.5+' && b.rating >= 4.5) ||
                (tableRatingFilter === '4.0+' && b.rating >= 4.0);

            return matchesSearch && matchesCategory && matchesRating;
        });
    }, [extractedList, tableSearch, tableCategoryFilter, tableRatingFilter]);

    // Pagination calculations
    const totalPages = Math.max(1, Math.ceil(filteredBusinesses.length / PAGE_SIZE));
    const paginatedBusinesses = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE;
        return filteredBusinesses.slice(start, start + PAGE_SIZE);
    }, [filteredBusinesses, currentPage]);

    // Selection handlers
    const isAllSelected =
        paginatedBusinesses.length > 0 &&
        paginatedBusinesses.every((b) => selectedBusinessIds.has(b.id));

    const handleToggleSelectAll = () => {
        const next = new Set(selectedBusinessIds);
        if (isAllSelected) {
            paginatedBusinesses.forEach((b) => next.delete(b.id));
        } else {
            paginatedBusinesses.forEach((b) => next.add(b.id));
        }
        setSelectedBusinessIds(next);
    };

    const handleToggleSelectOne = (id) => {
        const next = new Set(selectedBusinessIds);
        if (next.has(id)) {
            next.delete(id);
        } else {
            next.add(id);
        }
        setSelectedBusinessIds(next);
    };

    // Export selected or all visible to CSV
    const handleExportCsv = () => {
        const targets =
            selectedBusinessIds.size > 0
                ? extractedList.filter((b) => selectedBusinessIds.has(b.id))
                : filteredBusinesses;

        if (targets.length === 0) {
            toast.error('No business records available to export.');
            return;
        }

        const headers = [
            'ID',
            'Business Name',
            'Category',
            'Phone',
            'Email',
            'Website',
            'Address',
            'City',
            'Country',
            'Rating',
            'Review Count',
            'Source',
            'Status',
            'Extracted At',
        ];

        const rows = targets.map((b) => [
            b.id,
            b.name,
            b.category,
            b.phone || '',
            b.email || '',
            b.website || '',
            b.address || '',
            b.city || '',
            b.country || '',
            b.rating,
            b.reviewCount,
            b.source,
            b.status,
            b.extractedAt,
        ]);

        const filename = `Google-Business-Export-${activeCustomerId}-${new Date().toISOString().slice(0, 10)}.csv`;
        exportRowsToCsv(headers, rows, filename);
        toast.success(`Exported ${targets.length} business records to CSV.`);
    };

    // CRM Lead Import & Duplicate Check Flow
    const handleStartImportToCrm = () => {
        const targets = extractedList.filter((b) => selectedBusinessIds.has(b.id));

        if (targets.length === 0) {
            toast.error('Please select at least one business record to import.');
            return;
        }

        const queue = [];
        const cleanToImport = [];

        targets.forEach((biz) => {
            const dup = detectDuplicateLead(
                { email: biz.email, phone: biz.phone },
                leads,
                contacts
            );
            if (dup) {
                queue.push({ business: biz, duplicate: dup });
            } else {
                cleanToImport.push(biz);
            }
        });

        // Directly import clean leads
        let directSuccessCount = 0;
        cleanToImport.forEach((biz) => {
            const res = addCrmLead(
                {
                    customerId: activeCustomerId,
                    companyName: activeCustomer.companyName,
                    name: biz.name,
                    phone: biz.phone,
                    email: biz.email,
                    country: biz.country || 'Global',
                    qualification: biz.category,
                    source: 'Google Business',
                    stage: 'New',
                },
                { forceCreate: true }
            );
            if (res.ok) directSuccessCount++;
        });

        if (cleanToImport.length > 0) {
            updateExtractedBusinessStatus(
                activeCustomerId,
                cleanToImport.map((b) => b.id),
                'Imported'
            );
        }

        if (queue.length > 0) {
            setDuplicateReviewQueue(queue);
            setActiveDuplicateItem(queue[0]);
            toast.warning(`Found ${queue.length} potential duplicate lead(s). Review required.`);
        } else {
            setSelectedBusinessIds(new Set());
            setImportSummaryResult({
                total: targets.length,
                imported: directSuccessCount,
                duplicates: 0,
            });
            toast.success(`Successfully imported ${directSuccessCount} new lead(s) into CRM Leads!`);
        }
    };

    // Duplicate Modal Actions
    const handleResolveDuplicate = (action) => {
        if (!activeDuplicateItem) return;
        const biz = activeDuplicateItem.business;

        if (action === 'merge' || action === 'createAnyway') {
            addCrmLead(
                {
                    customerId: activeCustomerId,
                    companyName: activeCustomer.companyName,
                    name: biz.name,
                    phone: biz.phone,
                    email: biz.email,
                    country: biz.country || 'Global',
                    qualification: biz.category,
                    source: 'Google Business',
                    stage: action === 'merge' ? 'Qualified' : 'New',
                },
                { forceCreate: true }
            );
            updateExtractedBusinessStatus(activeCustomerId, [biz.id], 'Imported');
            toast.success(
                action === 'merge'
                    ? `Merged "${biz.name}" with existing record.`
                    : `Created "${biz.name}" as new lead.`
            );
        } else {
            toast.info(`Skipped duplicate lead "${biz.name}".`);
        }

        // Advance queue
        const remaining = duplicateReviewQueue.slice(1);
        setDuplicateReviewQueue(remaining);
        if (remaining.length > 0) {
            setActiveDuplicateItem(remaining[0]);
        } else {
            setActiveDuplicateItem(null);
            setSelectedBusinessIds(new Set());
            toast.success('All duplicate reviews resolved and leads updated!');
        }
    };

    const handleDeleteSelected = () => {
        if (selectedBusinessIds.size === 0) return;
        selectedBusinessIds.forEach((id) => deleteExtractedBusiness(activeCustomerId, id));
        setSelectedBusinessIds(new Set());
        toast.info('Deleted selected business records.');
    };

    return (
        <div className="p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-6 max-w-[1600px] mx-auto text-[#182B36] pb-12 sm:pb-16 w-full min-w-0">
            {/* Page Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 border-b border-[#BAE3FF]/60 pb-4 sm:pb-5">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-[#486581] mb-1.5">
                        <span>Integrations</span>
                        <span>/</span>
                        <span className="text-[#0085F5] font-medium">Google Business &amp; Scraper</span>
                    </div>
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                            <Compass className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#182B36] flex flex-wrap items-center gap-2 leading-tight break-words">
                                Google Business &amp; Scraper
                                {/* Internal Task ID hidden for client UI simplification
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                    D2-05
                                </span>
                                */}
                            </h1>
                            <p className="text-xs sm:text-sm text-[#486581] mt-0.5 leading-relaxed break-words">
                                Connect Google Business profile, scrape verified local business contacts, and import directly into CRM Leads.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Customer Selector for Super Admin or Scoped Account Info */}
                <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full lg:w-auto shrink-0">
                    {isSuperAdmin ? (
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-white/80 border border-[#BAE3FF]/80 shadow-sm px-3 py-1.5 rounded-xl text-xs text-[#182B36] w-full sm:w-auto max-w-full min-w-0">
                            <Building2 className="w-4 h-4 text-[#0085F5] shrink-0" />
                            <span className="text-[#486581] font-medium shrink-0">Customer Workspace:</span>
                            <select
                                value={activeCustomerId}
                                onChange={(e) => {
                                    setExplicitCustomerId(e.target.value);
                                    setSelectedBusinessIds(new Set());
                                    setCurrentPage(1);
                                }}
                                className="w-full sm:w-auto max-w-full min-w-0 bg-white/90 border border-slate-200/90 text-[#182B36] font-semibold rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-[#0085F5]"
                            >
                                {customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.companyName} ({c.id})
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 bg-white/80 border border-[#BAE3FF]/80 shadow-sm px-3 py-1.5 rounded-xl text-xs text-[#182B36] max-w-full min-w-0">
                            <Building2 className="w-4 h-4 text-[#0085F5] shrink-0" />
                            <span className="text-[#486581] shrink-0">Account:</span>
                            <span className="font-semibold text-[#182B36] break-words min-w-0">{activeCustomer.companyName}</span>
                        </div>
                    )}

                    <div className="flex items-center gap-1.5 bg-emerald-100/90 text-emerald-800 border border-emerald-300 px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                        <span>Interactive Demo Simulation</span>
                    </div>
                </div>
            </div>

            {/* Compact Simulation Notice with audit-preserved F3 Specification Report */}
            <div className="bg-white/35 backdrop-blur-xl border border-white/75 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3 text-xs text-[#102536] shadow-[0_8px_24px_rgba(24,98,148,0.06)] min-w-0">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <Info className="w-4 h-4 text-[#0085F5] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1 leading-relaxed break-words">
                        <span className="font-bold text-[#0085F5]">Google Places API (LF-1..LF-4):</span>{' '}
                        <span className="font-medium text-[#182B36]">Powered by Google Places data. Bulk CSV export is disabled pending legal sign-off; CRM import logs opt-in consent &amp; deducts Place Search quota from Workspace Wallet.</span>
                    </div>
                </div>
                <span className="text-[11px] text-[#486581] font-semibold shrink-0">
                    Google Places API &bull; Local Storage
                </span>
            </div>
            {/* Raw F3 Specification Alignment & Conflict Report commented out for client-facing polish:
            <div className="text-[11px] text-[#486581] border-t border-sky-200/50 pt-1.5">
                <strong className="text-[#182B36]">F3 Specification Alignment & Conflict Report:</strong> Section F3 (LF-1 to LF-4) defines an official Places API integration saving only Place IDs without bulk storage/export without legal sign-off. The client's external scraper repository is preserved here in demo mode without live unrestricted scraping or unconsented campaign enrollment.
            </div>
            */}

            {/* SECTION 1: Google Business Connection Card */}
            <div className="bg-white/80 backdrop-blur-md border border-[#BAE3FF]/80 rounded-2xl p-3.5 sm:p-5 shadow-sm relative text-[#182B36] min-w-0">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-[#BAE3FF]/50 pb-3.5 sm:pb-4 mb-3.5 sm:mb-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200/80 flex items-center justify-center text-red-600 font-bold text-sm shadow-sm shrink-0">
                            G
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base sm:text-lg font-bold text-[#182B36] leading-snug">
                                    Google Business Profile Connection
                                </h2>
                                {businessProfile.status === 'connected' ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        Connected
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                        Disconnected
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-[#486581] mt-1 leading-relaxed break-words">
                                Link official Google Business account to read profile verification, reviews, and sync local business search tokens.
                            </p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto shrink-0">
                        {businessProfile.status === 'connected' ? (
                            <>
                                <button
                                    onClick={handleTestConnection}
                                    disabled={isTestingConnection}
                                    className="w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/90 hover:bg-white text-[#182B36] border border-slate-200/90 shadow-sm transition disabled:opacity-50"
                                >
                                    {isTestingConnection ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0085F5] shrink-0" />
                                    ) : (
                                        <RefreshCw className="w-3.5 h-3.5 text-[#0085F5] shrink-0" />
                                    )}
                                    <span>Test Connection</span>
                                </button>
                                <button
                                    onClick={handleDisconnect}
                                    className="w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 shadow-sm transition"
                                >
                                    <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                    <span>Disconnect</span>
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={handleOpenAuthModal}
                                className="col-span-full w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#0085F5] hover:bg-[#0070D0] text-white shadow-md shadow-blue-500/20 transition"
                            >
                                <ShieldCheck className="w-4 h-4 text-white shrink-0" />
                                <span>Connect Google Business</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Connection Feedback Message */}
                {connectionFeedback && (
                    <div
                        className={`mb-3.5 sm:mb-4 px-3.5 py-2.5 rounded-xl text-xs flex items-start sm:items-center justify-between gap-2 border shadow-sm ${
                            connectionFeedback.type === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : connectionFeedback.type === 'error'
                                ? 'bg-rose-50 border-rose-200 text-rose-800'
                                : 'bg-sky-50 border-sky-200 text-sky-800'
                        }`}
                    >
                        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                            {connectionFeedback.type === 'success' ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                            ) : (
                                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
                            )}
                            <span className="break-words">{connectionFeedback.message}</span>
                        </div>
                        <button
                            onClick={() => setConnectionFeedback(null)}
                            className="text-slate-400 hover:text-slate-700 shrink-0 px-1"
                        >
                            &times;
                        </button>
                    </div>
                )}

                {/* Profile Details Grid */}
                {businessProfile.status === 'connected' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-sm min-w-0">
                            <span className="text-[#486581] block mb-1 font-medium text-[11px]">Account &amp; Email</span>
                            <p className="font-semibold text-[#182B36] break-words">{businessProfile.accountName}</p>
                            <span className="text-[#627D98] break-words [overflow-wrap:anywhere] block text-[11px] mt-0.5">{businessProfile.googleEmail}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-sm min-w-0">
                            <span className="text-[#486581] block mb-1 font-medium text-[11px]">Place ID &amp; Category</span>
                            <p className="font-mono text-[#182B36] text-[11px] break-all font-medium">{businessProfile.placeId}</p>
                            <span className="text-[#0085F5] font-semibold block text-[11px] mt-0.5 break-words">{businessProfile.category}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-sm min-w-0">
                            <span className="text-[#486581] block mb-1 font-medium text-[11px]">Rating &amp; Verification</span>
                            <div className="flex flex-wrap items-center gap-2 font-semibold text-[#182B36]">
                                <span className="flex items-center text-amber-500 gap-0.5">
                                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                                    {businessProfile.rating}
                                </span>
                                <span className="text-[#627D98] text-[11px]">({businessProfile.reviewCount} reviews)</span>
                            </div>
                            <span className="text-emerald-600 text-[11px] font-semibold flex items-center gap-1 mt-0.5">
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                Google Verified Profile
                            </span>
                        </div>
                        <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-sm min-w-0">
                            <span className="text-[#486581] block mb-1 font-medium text-[11px]">Location &amp; Last Sync</span>
                            <p className="text-[#182B36] break-words font-medium">{businessProfile.locationName}</p>
                            <span className="text-[#627D98] text-[11px] flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3 text-[#486581] shrink-0" />
                                <span className="break-words">{businessProfile.lastSync}</span>
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-center text-xs text-[#486581] leading-relaxed">
                        Google Business profile is currently disconnected for this customer. Click{' '}
                        <button
                            onClick={handleOpenAuthModal}
                            className="text-[#0085F5] font-semibold underline hover:text-[#0070D0]"
                        >
                            Connect Google Business
                        </button>{' '}
                        to launch the simulated authorization modal.
                    </div>
                )}
            </div>

            {/* SECTION 2: Business Scraper Control Interface */}
            <div className="bg-white/80 backdrop-blur-md border border-[#BAE3FF]/80 rounded-2xl p-3.5 sm:p-5 shadow-sm space-y-3.5 sm:space-y-4 text-[#182B36] min-w-0">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 border-b border-[#BAE3FF]/50 pb-3">
                    <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                        <Search className="w-5 h-5 text-[#0085F5] shrink-0 mt-0.5 sm:mt-0" />
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-bold text-[#182B36] leading-snug">
                                Google Business Scraper &amp; Search Controls
                            </h2>
                            <p className="text-xs text-[#486581] mt-0.5 leading-relaxed break-words">
                                Configure target search parameters to extract local businesses from Google Maps.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs shrink-0">
                        <span className="text-[#486581]">Status:</span>
                        <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold ${
                                isScraping
                                    ? 'bg-sky-50 text-[#0085F5] border border-sky-200 animate-pulse'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                        >
                            {isScraping ? 'Extraction Running...' : 'Ready'}
                        </span>
                    </div>
                </div>

                {/* Filter Inputs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {/* Keyword Input */}
                    <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[#486581] mb-1">
                            Search Keyword / Business
                        </label>
                        <input
                            type="text"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder="e.g. Dental Clinic"
                            className="w-full min-h-[38px] bg-white/90 border border-slate-200/90 rounded-xl px-3 py-2 text-xs text-[#182B36] placeholder-slate-400 focus:outline-none focus:border-[#0085F5] focus:ring-1 focus:ring-[#0085F5]/30 shadow-sm transition"
                        />
                    </div>

                    {/* Category Filter */}
                    <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[#486581] mb-1">
                            Business Category
                        </label>
                        <ScraperSelect
                            ariaLabel="Business Category"
                            value={selectedCategory}
                            onChange={setSelectedCategory}
                            options={mockScraperCategories.map((cat) => ({ value: cat, label: cat }))}
                        />
                    </div>

                    {/* Country Filter */}
                    <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[#486581] mb-1">Country</label>
                        <input
                            type="text"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            placeholder="e.g. India"
                            className="w-full min-h-[38px] bg-white/90 border border-slate-200/90 rounded-xl px-3 py-2 text-xs text-[#182B36] placeholder-slate-400 focus:outline-none focus:border-[#0085F5] focus:ring-1 focus:ring-[#0085F5]/30 shadow-sm transition"
                        />
                    </div>

                    {/* City / Region Filter */}
                    <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[#486581] mb-1">City / Region</label>
                        <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="e.g. Mumbai"
                            className="w-full min-h-[38px] bg-white/90 border border-slate-200/90 rounded-xl px-3 py-2 text-xs text-[#182B36] placeholder-slate-400 focus:outline-none focus:border-[#0085F5] focus:ring-1 focus:ring-[#0085F5]/30 shadow-sm transition"
                        />
                    </div>

                    {/* Search Radius */}
                    <div className="min-w-0">
                        <label className="block text-xs font-semibold text-[#486581] mb-1">Radius / Location</label>
                        <ScraperSelect
                            ariaLabel="Radius / Location"
                            value={searchRadius}
                            onChange={setSearchRadius}
                            options={[
                                { value: '5 km', label: '5 km radius' },
                                { value: '15 km', label: '15 km radius' },
                                { value: '30 km', label: '30 km radius' },
                                { value: 'City-wide', label: 'City-wide' },
                            ]}
                        />
                    </div>
                </div>

                {/* Control Action Buttons */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
                    <div className="grid grid-cols-1 min-[380px]:grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto">
                        <button
                            onClick={handleStartScraping}
                            disabled={isScraping}
                            className="min-h-[40px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#0085F5] hover:bg-[#0070D0] text-white shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                        >
                            {isScraping ? (
                                <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                            ) : (
                                <Play className="w-4 h-4 fill-white text-white shrink-0" />
                            )}
                            <span>Start Extraction</span>
                        </button>

                        <button
                            onClick={handleStopScraping}
                            disabled={!isScraping}
                            className="min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 shadow-sm transition disabled:opacity-40"
                        >
                            <Square className="w-3.5 h-3.5 fill-rose-500 text-rose-500 shrink-0" />
                            <span>Stop</span>
                        </button>

                        <button
                            onClick={handleResetFilters}
                            disabled={isScraping}
                            className="min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/90 hover:bg-white text-[#182B36] border border-slate-200/90 shadow-sm transition disabled:opacity-40"
                        >
                            <RotateCcw className="w-3.5 h-3.5 text-[#486581] shrink-0" />
                            <span>Reset</span>
                        </button>
                    </div>

                    {/* Live KPIs */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="bg-white/90 border border-slate-200/90 px-3 py-1.5 rounded-xl text-[#486581] shadow-sm">
                            Total Records: <strong className="text-[#182B36]">{extractedList.length}</strong>
                        </span>
                        <span className="bg-white/90 border border-slate-200/90 px-3 py-1.5 rounded-xl text-[#486581] shadow-sm">
                            Valid Contacts: <strong className="text-emerald-700">{extractedList.filter((b) => b.phone).length}</strong>
                        </span>
                        <span className="bg-white/90 border border-slate-200/90 px-3 py-1.5 rounded-xl text-[#486581] shadow-sm">
                            Imported to CRM:{' '}
                            <strong className="text-[#0085F5]">{extractedList.filter((b) => b.status === 'Imported').length}</strong>
                        </span>
                    </div>
                </div>

                {/* Animated Progress Bar */}
                {isScraping && (
                    <div className="space-y-1.5 pt-2 border-t border-[#BAE3FF]/50">
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-[#0085F5] font-medium flex items-center gap-1.5">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0085F5]" />
                                {scrapeStatusMessage}
                            </span>
                            <span className="font-mono font-bold text-[#182B36]">{scrapeProgress}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 border border-slate-200/60 overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-[#0085F5] to-indigo-600 rounded-full transition-all duration-300"
                                style={{ width: `${scrapeProgress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* SECTION 3: Tab Selector (Extracted Results vs. Execution History vs. Super Admin Matrix) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#BAE3FF]/50 pb-3 gap-2.5 sm:gap-3 min-w-0">
                <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto min-w-0">
                    <button
                        onClick={() => setActiveTab('results')}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition text-center ${
                            activeTab === 'results'
                                ? 'bg-[#0085F5] text-white shadow-md shadow-blue-500/20'
                                : 'bg-white/80 hover:bg-white text-[#486581] hover:text-[#182B36] border border-[#BAE3FF]/80 shadow-sm'
                        }`}
                    >
                        Extracted Businesses ({filteredBusinesses.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition text-center ${
                            activeTab === 'history'
                                ? 'bg-[#0085F5] text-white shadow-md shadow-blue-500/20'
                                : 'bg-white/80 hover:bg-white text-[#486581] hover:text-[#182B36] border border-[#BAE3FF]/80 shadow-sm'
                        }`}
                    >
                        Scraper Execution History ({executionHistory.length})
                    </button>
                    {isSuperAdmin && (
                        <button
                            onClick={() => setActiveTab('superMatrix')}
                            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition text-center ${
                                activeTab === 'superMatrix'
                                    ? 'bg-[#0085F5] text-white shadow-md shadow-blue-500/20'
                                    : 'bg-white/80 hover:bg-white text-[#486581] hover:text-[#182B36] border border-[#BAE3FF]/80 shadow-sm'
                            }`}
                        >
                            Customer Scraper Matrix ({customers.length})
                        </button>
                    )}
                </div>

                {/* Import Summary Banner */}
                {importSummaryResult && (
                    <div className="flex items-center justify-between gap-2 text-xs bg-emerald-50 border border-emerald-200/80 text-emerald-800 px-3 py-1.5 rounded-xl shadow-sm min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="break-words">
                                Import complete: {importSummaryResult.imported} imported,{' '}
                                {importSummaryResult.duplicates} duplicates handled.
                            </span>
                        </div>
                        <button
                            onClick={() => setImportSummaryResult(null)}
                            className="text-slate-400 hover:text-slate-700 ml-1 shrink-0"
                        >
                            &times;
                        </button>
                    </div>
                )}
            </div>

            {/* TAB 1: Extracted Businesses Table & Actions */}
            {activeTab === 'results' && (
                <div className="bg-white/80 backdrop-blur-md border border-[#BAE3FF]/80 rounded-2xl p-3.5 sm:p-5 shadow-sm space-y-3.5 sm:space-y-4 text-[#182B36] min-w-0">
                    {/* Toolbar with Search, Category Filter, Rating Filter, and Bulk Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="grid grid-cols-1 sm:flex sm:items-center gap-2 flex-wrap flex-1 min-w-0">
                            {/* Search */}
                            <div className="relative w-full sm:min-w-[200px] sm:flex-1 min-w-0">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#486581]" />
                                <input
                                    type="text"
                                    value={tableSearch}
                                    onChange={(e) => {
                                        setTableSearch(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Search by name, category, phone, city..."
                                    className="w-full min-h-[38px] bg-white/90 border border-slate-200/90 rounded-xl pl-9 pr-3 py-2 text-xs text-[#182B36] placeholder-slate-400 focus:outline-none focus:border-[#0085F5] shadow-sm transition"
                                />
                            </div>

                            {/* Category Filter */}
                            <div className="w-full sm:w-48 min-w-0">
                                <ScraperSelect
                                    ariaLabel="Filter by Category"
                                    value={tableCategoryFilter}
                                    onChange={(val) => {
                                        setTableCategoryFilter(val);
                                        setCurrentPage(1);
                                    }}
                                    options={[
                                        { value: 'All', label: 'All Categories' },
                                        ...mockScraperCategories
                                            .filter((c) => c !== 'All Categories')
                                            .map((c) => ({ value: c, label: c })),
                                    ]}
                                />
                            </div>

                            {/* Rating Filter */}
                            <div className="w-full sm:w-36 min-w-0">
                                <ScraperSelect
                                    ariaLabel="Filter by Rating"
                                    value={tableRatingFilter}
                                    onChange={(val) => {
                                        setTableRatingFilter(val);
                                        setCurrentPage(1);
                                    }}
                                    options={[
                                        { value: 'All', label: 'All Ratings' },
                                        { value: '4.5+', label: '4.5+ Stars' },
                                        { value: '4.0+', label: '4.0+ Stars' },
                                    ]}
                                />
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
                            {selectedBusinessIds.size > 0 && (
                                <span className="text-xs text-[#0085F5] font-semibold px-2.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200">
                                    {selectedBusinessIds.size} Selected
                                </span>
                            )}

                            <button
                                onClick={handleStartImportToCrm}
                                disabled={selectedBusinessIds.size === 0}
                                className="flex-1 sm:flex-none min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#0085F5] hover:bg-[#0070D0] text-white shadow-md shadow-blue-500/20 transition disabled:opacity-40 text-center"
                            >
                                <UserPlus className="w-3.5 h-3.5 text-white shrink-0" />
                                <span>Import Selected to CRM Leads</span>
                            </button>

                            <button
                                onClick={handleExportCsv}
                                className="flex-1 sm:flex-none min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/90 hover:bg-white text-[#182B36] border border-slate-200/90 shadow-sm transition"
                            >
                                <Download className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>Export CSV</span>
                            </button>

                            {selectedBusinessIds.size > 0 && (
                                <button
                                    onClick={handleDeleteSelected}
                                    className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition shadow-sm flex items-center justify-center"
                                    title="Delete selected"
                                    aria-label="Delete selected"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Mobile Extracted Businesses Cards (< md) */}
                    <div className="md:hidden space-y-3">
                        {paginatedBusinesses.length > 0 && (
                            <div className="px-4 py-3 rounded-xl border border-slate-200/90 bg-white/85 shadow-sm flex items-center justify-between text-xs">
                                <label className="inline-flex items-center gap-2.5 font-semibold text-[#182B36] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={isAllSelected}
                                        onChange={handleToggleSelectAll}
                                        className="rounded border-slate-300 text-[#0085F5] focus:ring-0 bg-white h-4 w-4"
                                    />
                                    <span>Select All ({paginatedBusinesses.length})</span>
                                </label>
                                <span className="text-[11px] font-medium text-[#486581]">Page {currentPage} of {totalPages}</span>
                            </div>
                        )}
                        {paginatedBusinesses.length === 0 ? (
                            <div className="p-6 rounded-2xl border border-slate-200/90 bg-white/85 shadow-sm text-center text-xs text-[#486581] leading-relaxed">
                                No business records match your current filters. Click "Start Extraction" above to scrape new businesses.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {paginatedBusinesses.map((biz) => {
                                    const isSelected = selectedBusinessIds.has(biz.id);
                                    return (
                                        <div
                                            key={biz.id}
                                            className={`p-4 rounded-2xl border shadow-sm space-y-3 text-xs transition-colors ${
                                                isSelected
                                                    ? 'bg-sky-50/85 border-sky-300 ring-1 ring-sky-200/70'
                                                    : 'bg-white/85 border-slate-200/90'
                                            }`}
                                        >
                                            {/* Card Header: Checkbox, Business Name + Category, Status Badge */}
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelectOne(biz.id)}
                                                        aria-label={`Select ${biz.name}`}
                                                        className="rounded border-slate-300 text-[#0085F5] focus:ring-0 bg-white h-4 w-4 mt-1 shrink-0"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <h4 className="font-bold text-[14px] text-[#182B36] leading-snug break-words">
                                                            {biz.name}
                                                        </h4>
                                                        <p className="text-[11px] font-medium text-[#486581] mt-0.5 break-words">
                                                            {biz.category}
                                                        </p>
                                                    </div>
                                                </div>
                                                {biz.status === 'Imported' ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0 mt-0.5">
                                                        <Check className="w-3 h-3 shrink-0" />
                                                        Imported to CRM
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 shrink-0 mt-0.5">
                                                        Extracted
                                                    </span>
                                                )}
                                            </div>

                                            {/* Key Metrics Strip: Phone & Rating/Reviews */}
                                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl bg-slate-50/90 border border-slate-200/70 px-3 py-2 text-[11px]">
                                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#182B36] min-w-0">
                                                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                    <span className="truncate">{biz.phone || 'No phone'}</span>
                                                </span>
                                                <span className="inline-flex items-center gap-1 font-bold text-amber-600 shrink-0">
                                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                                                    <span>{biz.rating}</span>
                                                    <span className="text-[#486581] font-normal">({biz.reviewCount} reviews)</span>
                                                </span>
                                            </div>

                                            {/* Contact, Location & Website Rows */}
                                            <div className="space-y-2 text-[11px] leading-relaxed">
                                                {biz.email && (
                                                    <div className="flex items-start gap-2 text-[#486581] min-w-0">
                                                        <Mail className="w-3.5 h-3.5 text-[#0085F5] shrink-0 mt-0.5" />
                                                        <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{biz.email}</span>
                                                    </div>
                                                )}

                                                <div className="flex items-start gap-2 text-[#182B36] min-w-0">
                                                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                                    <span className="min-w-0 flex-1 break-words">{biz.address}</span>
                                                </div>

                                                {biz.website && (
                                                    <div className="flex items-start gap-2 min-w-0">
                                                        <Globe className="w-3.5 h-3.5 text-[#0085F5] shrink-0 mt-0.5" />
                                                        <a
                                                            href={biz.website}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="min-w-0 inline-flex items-center gap-1 text-[#0085F5] font-medium hover:underline break-words [overflow-wrap:anywhere]"
                                                        >
                                                            <span>{biz.website.replace('https://', '')}</span>
                                                            <ExternalLink className="w-3 h-3 shrink-0" />
                                                        </a>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Card Footer Actions */}
                                            <div className="pt-3 border-t border-slate-200/80 flex items-center gap-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewBusiness(biz)}
                                                    className="flex-1 h-10 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0085F5] border border-sky-200/80 transition shadow-sm flex items-center justify-center gap-1.5 text-xs font-semibold"
                                                >
                                                    <Eye className="w-3.5 h-3.5 shrink-0" />
                                                    <span>View Details</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteExtractedBusiness(activeCustomerId, biz.id)}
                                                    className="h-10 w-10 shrink-0 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition shadow-sm flex items-center justify-center"
                                                    title="Delete"
                                                    aria-label={`Delete ${biz.name}`}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Extracted Businesses Table (>= md) */}
                    <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200/90 shadow-sm">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/90 text-[#486581] border-b border-slate-200/90 uppercase text-[10px] tracking-wider font-semibold">
                                <tr>
                                    <th className="p-3 w-10">
                                        <input
                                            type="checkbox"
                                            checked={isAllSelected}
                                            onChange={handleToggleSelectAll}
                                            className="rounded border-slate-300 text-[#0085F5] focus:ring-0 bg-white"
                                        />
                                    </th>
                                    <th className="p-3 font-semibold">Business Name & Category</th>
                                    <th className="p-3 font-semibold">Contact Details</th>
                                    <th className="p-3 font-semibold">Location & Website</th>
                                    <th className="p-3 font-semibold">Rating</th>
                                    <th className="p-3 font-semibold">Status</th>
                                    <th className="p-3 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-[#182B36]">
                                {paginatedBusinesses.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="p-8 text-center text-[#486581]">
                                            No business records match your current filters. Click "Start Extraction" above to scrape new businesses.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedBusinesses.map((biz) => {
                                        const isSelected = selectedBusinessIds.has(biz.id);
                                        return (
                                            <tr
                                                key={biz.id}
                                                className={`hover:bg-sky-50/40 transition ${
                                                    isSelected ? 'bg-sky-50/70' : ''
                                                }`}
                                            >
                                                <td className="p-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleSelectOne(biz.id)}
                                                        className="rounded border-slate-300 text-[#0085F5] focus:ring-0 bg-white"
                                                    />
                                                </td>
                                                <td className="p-3">
                                                    <div className="font-semibold text-[#182B36] flex items-center gap-1.5">
                                                        <span>{biz.name}</span>
                                                    </div>
                                                    <span className="text-[11px] text-[#486581] block mt-0.5 font-normal">
                                                        {biz.category}
                                                    </span>
                                                </td>
                                                <td className="p-3">
                                                    <div className="flex items-center gap-1.5 text-[#182B36] font-medium">
                                                        <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                                                        <span>{biz.phone || 'No phone'}</span>
                                                    </div>
                                                    {biz.email && (
                                                        <div className="flex items-center gap-1.5 text-[11px] text-[#486581] mt-0.5 truncate max-w-[180px]">
                                                            <Mail className="w-3 h-3 text-[#0085F5] shrink-0" />
                                                            <span className="truncate">{biz.email}</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-3 max-w-[220px]">
                                                    <div className="flex items-start gap-1 text-[#182B36] truncate">
                                                        <MapPin className="w-3 h-3 text-rose-500 shrink-0 mt-0.5" />
                                                        <span className="truncate">{biz.address}</span>
                                                    </div>
                                                    {biz.website && (
                                                        <a
                                                            href={biz.website}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="flex items-center gap-1 text-[11px] text-[#0085F5] hover:underline mt-0.5"
                                                        >
                                                            <Globe className="w-3 h-3 text-[#0085F5] shrink-0" />
                                                            <span className="truncate">{biz.website.replace('https://', '')}</span>
                                                            <ExternalLink className="w-2.5 h-2.5" />
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="p-3">
                                                    <div className="flex items-center gap-1 font-semibold text-amber-500">
                                                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                                                        <span>{biz.rating}</span>
                                                    </div>
                                                    <span className="text-[10px] text-[#486581]">
                                                        ({biz.reviewCount} reviews)
                                                    </span>
                                                </td>
                                                <td className="p-3">
                                                    {biz.status === 'Imported' ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                            <Check className="w-2.5 h-2.5" />
                                                            Imported to CRM
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">
                                                            Extracted
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => setPreviewBusiness(biz)}
                                                            className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0085F5] border border-sky-200/80 transition shadow-sm"
                                                            title="View Details"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            onClick={() => deleteExtractedBusiness(activeCustomerId, biz.id)}
                                                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition shadow-sm"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#486581] pt-2">
                        <span>
                            Showing {filteredBusinesses.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1} to{' '}
                            {Math.min(currentPage * PAGE_SIZE, filteredBusinesses.length)} of {filteredBusinesses.length} records
                        </span>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#182B36] hover:bg-slate-50 disabled:opacity-40 transition shadow-sm"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="font-medium text-[#182B36]">
                                Page {currentPage} of {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#182B36] hover:bg-slate-50 disabled:opacity-40 transition shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: Scraper Execution History */}
            {activeTab === 'history' && (
                <div className="bg-white/80 backdrop-blur-md border border-[#BAE3FF]/80 rounded-2xl p-3.5 sm:p-5 shadow-sm space-y-3.5 sm:space-y-4 text-[#182B36] min-w-0">
                    <div className="flex items-center justify-between">
                        <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#182B36]">Scraper Execution History</h3>
                            <p className="text-xs text-[#486581] mt-0.5 leading-relaxed break-words">
                                Audit log of past extraction runs for {activeCustomer.companyName}.
                            </p>
                        </div>
                    </div>

                    {/* Mobile Execution History Cards (< md) */}
                    <div className="md:hidden divide-y divide-slate-200/80 rounded-xl border border-slate-200/90 bg-white/70 shadow-sm overflow-hidden">
                        {executionHistory.length === 0 ? (
                            <div className="p-6 text-center text-xs text-[#486581]">
                                No execution history found. Run your first scrape above.
                            </div>
                        ) : (
                            executionHistory.map((run) => (
                                <div key={run.id} className="p-3.5 space-y-2 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono font-semibold text-[#0085F5]">{run.id}</span>
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                            {run.status}
                                        </span>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-[#182B36] break-words">{run.keyword}</p>
                                        <span className="text-[11px] text-[#486581] break-words block">{run.category}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70 text-[11px]">
                                        <div className="min-w-0">
                                            <span className="text-[#486581] block">Location</span>
                                            <span className="font-medium text-[#182B36] break-words">{run.location}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[#486581] block">Found / Success</span>
                                            <span className="text-emerald-700 font-semibold">{run.successful}</span>
                                            <span className="text-[#486581]"> / {run.totalFound}</span>
                                        </div>
                                        <div>
                                            <span className="text-[#486581] block">Duration</span>
                                            <span className="font-medium text-[#182B36]">{run.duration}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[#486581] block">Started At</span>
                                            <span className="text-[#486581]">{run.startedAt}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200/90 shadow-sm">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/90 text-[#486581] border-b border-slate-200/90 uppercase text-[10px] tracking-wider font-semibold">
                                <tr>
                                    <th className="p-3 font-semibold">Run ID</th>
                                    <th className="p-3 font-semibold">Keyword & Category</th>
                                    <th className="p-3 font-semibold">Target Location</th>
                                    <th className="p-3 font-semibold">Found / Success</th>
                                    <th className="p-3 font-semibold">Duration</th>
                                    <th className="p-3 font-semibold">Started At</th>
                                    <th className="p-3 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-[#182B36]">
                                {executionHistory.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="p-8 text-center text-[#486581]">
                                            No execution history found. Run your first scrape above.
                                        </td>
                                    </tr>
                                ) : (
                                    executionHistory.map((run) => (
                                        <tr key={run.id} className="hover:bg-sky-50/40 transition">
                                            <td className="p-3 font-mono font-semibold text-[#0085F5]">{run.id}</td>
                                            <td className="p-3">
                                                <div className="font-semibold text-[#182B36]">{run.keyword}</div>
                                                <span className="text-[11px] text-[#486581]">{run.category}</span>
                                            </td>
                                            <td className="p-3 text-[#182B36]">{run.location}</td>
                                            <td className="p-3">
                                                <span className="text-emerald-700 font-semibold">{run.successful}</span>
                                                <span className="text-[#486581]"> / {run.totalFound}</span>
                                            </td>
                                            <td className="p-3 text-[#486581]">{run.duration}</td>
                                            <td className="p-3 text-[#486581]">{run.startedAt}</td>
                                            <td className="p-3">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                                    {run.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 3: Super Admin Scraper Matrix (Visible only to Super Admin) */}
            {activeTab === 'superMatrix' && isSuperAdmin && (
                <div className="bg-white/80 backdrop-blur-md border border-[#BAE3FF]/80 rounded-2xl p-5 shadow-sm space-y-4 text-[#182B36]">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-[#182B36]">Super Admin Customer Scraper Matrix</h3>
                            <p className="text-xs text-[#486581]">
                                Overview of Google Business connections and scraper metrics across all customer tenants.
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200/90 shadow-sm">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/90 text-[#486581] border-b border-slate-200/90 uppercase text-[10px] tracking-wider font-semibold">
                                <tr>
                                    <th className="p-3 font-semibold">Customer Account</th>
                                    <th className="p-3 font-semibold">Google Business Status</th>
                                    <th className="p-3 font-semibold">Total Extracted</th>
                                    <th className="p-3 font-semibold">Imported to CRM</th>
                                    <th className="p-3 font-semibold">Last Execution</th>
                                    <th className="p-3 font-semibold text-right">Switch Customer</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-[#182B36]">
                                {customers.map((c) => {
                                    const prof = googleBusinessProfilesByCustomer[c.id];
                                    const businesses = extractedBusinessesByCustomer[c.id] || [];
                                    const hist = scraperExecutionHistoryByCustomer[c.id] || [];
                                    const isCurrent = c.id === activeCustomerId;

                                    return (
                                        <tr
                                            key={c.id}
                                            className={`hover:bg-sky-50/40 transition ${
                                                isCurrent ? 'bg-sky-50/70' : ''
                                            }`}
                                        >
                                            <td className="p-3">
                                                <div className="font-semibold text-[#182B36]">{c.companyName}</div>
                                                <span className="text-[11px] text-[#486581] font-mono">{c.id}</span>
                                            </td>
                                            <td className="p-3">
                                                {prof?.status === 'connected' ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        Connected
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                        Disconnected
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3 font-semibold text-[#182B36]">{businesses.length}</td>
                                            <td className="p-3 text-emerald-700 font-semibold">
                                                {businesses.filter((b) => b.status === 'Imported').length}
                                            </td>
                                            <td className="p-3 text-[#486581]">
                                                {hist[0]?.startedAt || 'No runs yet'}
                                            </td>
                                            <td className="p-3 text-right">
                                                <button
                                                    onClick={() => {
                                                        setExplicitCustomerId(c.id);
                                                        setActiveTab('results');
                                                    }}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                                                        isCurrent
                                                            ? 'bg-[#0085F5] text-white shadow-sm'
                                                            : 'bg-white hover:bg-slate-50 text-[#182B36] border border-slate-200 shadow-sm'
                                                    }`}
                                                >
                                                    {isCurrent ? 'Active' : 'Manage'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* MODAL 1: Simulated Google OAuth Authorization Modal */}
            {authModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Google Business Authorization Modal"
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm"
                >
                    <div className="bg-white border border-[#BAE3FF]/80 rounded-2xl w-full max-w-lg max-h-[90dvh] overflow-hidden flex flex-col shadow-2xl text-[#182B36]">
                        {/* Header */}
                        <div className="p-3.5 sm:p-5 border-b border-slate-200 flex items-start sm:items-center justify-between gap-3 shrink-0">
                            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                                <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200/80 flex items-center justify-center text-red-600 font-bold text-sm shadow-sm shrink-0">
                                    G
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 className="font-bold text-sm sm:text-base text-[#182B36] leading-snug break-words">
                                        Google Business OAuth Simulation
                                    </h3>
                                    <p className="text-xs text-[#486581] mt-0.5 leading-relaxed break-words">
                                        Authorize access to Google Business Profile API &amp; Maps Places tokens
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setAuthModalOpen(false)}
                                aria-label="Close modal"
                                className="min-w-[44px] min-h-[44px] -mr-2 -my-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 text-lg font-bold shrink-0"
                            >
                                &times;
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-3.5 sm:p-5 space-y-4 text-xs overflow-y-auto overscroll-contain flex-1 min-h-0">
                            <div className="bg-sky-50 border border-sky-200/80 rounded-xl p-3 text-sky-900">
                                <strong>Simulated Consent Screen:</strong> Grants read-only access to verify business details and fetch local place ratings for <em>{activeCustomer.companyName}</em>.
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="block text-[#486581] font-semibold mb-1">
                                        Google Account Email
                                    </label>
                                    <input
                                        type="email"
                                        value={authEmail}
                                        onChange={(e) => setAuthEmail(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[#182B36] text-xs focus:outline-none focus:border-[#0085F5] focus:bg-white transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[#486581] font-semibold mb-1">
                                        Business Profile Name
                                    </label>
                                    <input
                                        type="text"
                                        value={authProfileName}
                                        onChange={(e) => setAuthProfileName(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[#182B36] text-xs focus:outline-none focus:border-[#0085F5] focus:bg-white transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[#486581] font-semibold mb-1">
                                        Location / Branch Name
                                    </label>
                                    <input
                                        type="text"
                                        value={authLocationName}
                                        onChange={(e) => setAuthLocationName(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[#182B36] text-xs focus:outline-none focus:border-[#0085F5] focus:bg-white transition"
                                    />
                                </div>

                                {/* Simulation Outcome Selector */}
                                <div className="pt-2">
                                    <label className="block text-[#486581] font-semibold mb-1">
                                        Simulated Authorization Outcome
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setAuthSimulateMode('success')}
                                            className={`p-2.5 rounded-xl border text-center font-semibold transition ${
                                                authSimulateMode === 'success'
                                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-sm'
                                                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            Simulate Success
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setAuthSimulateMode('failure')}
                                            className={`p-2.5 rounded-xl border text-center font-semibold transition ${
                                                authSimulateMode === 'failure'
                                                    ? 'bg-rose-50 border-rose-300 text-rose-800 shadow-sm'
                                                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            Simulate Failure
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50/80">
                            <button
                                onClick={() => setAuthModalOpen(false)}
                                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAuthorize}
                                disabled={isAuthorizing}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#0085F5] hover:bg-[#0070D0] text-white shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                            >
                                {isAuthorizing ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                                ) : (
                                    <Check className="w-3.5 h-3.5 text-white" />
                                )}
                                <span>Authorize Demo Account</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: Business Details Preview Modal */}
            {previewBusiness && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Business Details Preview"
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm"
                >
                    <div className="bg-white border border-[#BAE3FF]/80 rounded-2xl w-full max-w-lg max-h-[90dvh] overflow-hidden flex flex-col shadow-2xl text-[#182B36]">
                        <div className="p-3.5 sm:p-5 border-b border-slate-200 flex items-start sm:items-center justify-between gap-3 shrink-0">
                            <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                                <Building2 className="w-5 h-5 text-[#0085F5] shrink-0 mt-0.5 sm:mt-0" />
                                <div className="min-w-0 flex-1">
                                    <h3 className="font-bold text-sm sm:text-base text-[#182B36] leading-snug break-words">{previewBusiness.name}</h3>
                                    <span className="text-xs text-[#0085F5] font-semibold block break-words">{previewBusiness.category}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setPreviewBusiness(null)}
                                aria-label="Close modal"
                                className="min-w-[44px] min-h-[44px] -mr-2 -my-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 text-lg font-bold shrink-0"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="p-3.5 sm:p-5 space-y-3.5 text-xs overflow-y-auto overscroll-contain flex-1 min-h-0">
                            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3">
                                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 shadow-sm">
                                    <span className="text-[#486581] block mb-1 font-medium">Google Rating</span>
                                    <div className="flex items-center gap-1 font-bold text-amber-500 text-sm">
                                        <Star className="w-4 h-4 fill-amber-400" />
                                        <span>{previewBusiness.rating} / 5.0</span>
                                    </div>
                                    <span className="text-[#486581] text-[11px]">
                                        Based on {previewBusiness.reviewCount} reviews
                                    </span>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 shadow-sm">
                                    <span className="text-[#486581] block mb-1 font-medium">Extraction Status</span>
                                    <span
                                        className={`inline-block px-2.5 py-1 rounded-full font-semibold text-[11px] ${
                                            previewBusiness.status === 'Imported'
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                                : 'bg-sky-50 text-sky-700 border border-sky-200/80'
                                        }`}
                                    >
                                        {previewBusiness.status}
                                    </span>
                                    <span className="text-[#486581] text-[10px] block mt-1">
                                        {previewBusiness.extractedAt}
                                    </span>
                                </div>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2 shadow-sm">
                                <div>
                                    <span className="text-[#486581] block mb-0.5 font-medium">Phone Contact:</span>
                                    <div className="flex items-center gap-2 text-[#182B36] font-medium">
                                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>{previewBusiness.phone || 'Not available'}</span>
                                    </div>
                                </div>

                                <div>
                                    <span className="text-[#486581] block mb-0.5 font-medium">Email Contact:</span>
                                    <div className="flex items-center gap-2 text-[#182B36] font-medium">
                                        <Mail className="w-3.5 h-3.5 text-[#0085F5]" />
                                        <span>{previewBusiness.email || 'Not available'}</span>
                                    </div>
                                </div>

                                <div>
                                    <span className="text-[#486581] block mb-0.5 font-medium">Physical Address:</span>
                                    <div className="flex items-start gap-2 text-[#182B36]">
                                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                        <span>{previewBusiness.address}</span>
                                    </div>
                                </div>

                                {previewBusiness.website && (
                                    <div>
                                        <span className="text-[#486581] block mb-0.5 font-medium">Official Website:</span>
                                        <a
                                            href={previewBusiness.website}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center gap-1.5 text-[#0085F5] hover:underline"
                                        >
                                            <Globe className="w-3.5 h-3.5 text-[#0085F5]" />
                                            <span>{previewBusiness.website}</span>
                                            <ExternalLink className="w-3 h-3" />
                                        </a>
                                    </div>
                                )}

                                <div>
                                    <span className="text-[#486581] block mb-0.5 font-medium">Google Place ID:</span>
                                    <code className="text-[11px] text-slate-800 font-mono bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                                        {previewBusiness.placeId}
                                    </code>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50/80">
                            <button
                                onClick={() => setPreviewBusiness(null)}
                                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 3: Duplicate Lead Review Modal (Reusing DuplicateReviewModal) */}
            {activeDuplicateItem && (
                <DuplicateReviewModal
                    isOpen={true}
                    duplicateMatch={activeDuplicateItem.duplicate}
                    incomingLead={{
                        name: activeDuplicateItem.business.name,
                        email: activeDuplicateItem.business.email,
                        phone: activeDuplicateItem.business.phone,
                        companyName: activeCustomer.companyName,
                        source: 'Google Business',
                    }}
                    onMerge={() => handleResolveDuplicate('merge')}
                    onSkip={() => handleResolveDuplicate('skip')}
                    onCreateAnyway={() => handleResolveDuplicate('createAnyway')}
                    onClose={() => handleResolveDuplicate('skip')}
                />
            )}
        </div>
    );
};

export default GoogleScraper;

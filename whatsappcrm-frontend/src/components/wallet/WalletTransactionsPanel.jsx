import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Search,
    ArrowDownLeft,
    ArrowUpRight,
    FileText,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    Calendar,
} from 'lucide-react';
import { filterWalletTransactions, formatCurrency, formatUnitPrice } from '../../lib/walletUtils';

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const formatDisplayDate = (iso) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const [y, m, d] = iso.split('-');
    return `${d}-${m}-${y}`;
};

const toIsoDate = (dateObj) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const ResponsiveDatePicker = ({ value, onChange, ariaLabel }) => {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef(null);
    const popupRef = useRef(null);
    const [pos, setPos] = useState({ top: 0, left: 12, width: 280 });

    const initialDate = useMemo(() => {
        if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            const [y, m, d] = value.split('-').map(Number);
            return new Date(y, m - 1, d);
        }
        return new Date();
    }, [value]);

    const [viewYear, setViewYear] = useState(initialDate.getFullYear());
    const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

    useEffect(() => {
        if (open) {
            setViewYear(initialDate.getFullYear());
            setViewMonth(initialDate.getMonth());
        }
    }, [open, initialDate]);

    useEffect(() => {
        if (!open) return;

        const updatePosition = () => {
            if (!triggerRef.current) return;
            const rect = triggerRef.current.getBoundingClientRect();
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const popupWidth = Math.min(288, vw - 24);
            const popupHeight = popupRef.current?.offsetHeight || 320;

            const left = Math.max(12, Math.min(rect.left, vw - popupWidth - 12));
            const spaceBelow = vh - rect.bottom - 12;
            const spaceAbove = rect.top - 12;

            let top = rect.bottom + 6;
            if (spaceBelow < popupHeight && spaceAbove >= popupHeight) {
                top = rect.top - popupHeight - 6;
            } else if (spaceBelow < popupHeight) {
                top = Math.max(12, vh - popupHeight - 12);
            }

            setPos({ top, left, width: popupWidth });
        };

        updatePosition();
        const raf = requestAnimationFrame(updatePosition);

        const handleOutside = (e) => {
            if (triggerRef.current?.contains(e.target) || popupRef.current?.contains(e.target)) return;
            setOpen(false);
        };
        const handleKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };

        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        document.addEventListener('keydown', handleKey);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const todayIso = toIsoDate(new Date());

    const handlePrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const handleNextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full min-w-0 flex-1 min-h-[40px] bg-[#111318] border rounded-xl px-2.5 py-2 text-[11px] sm:text-xs flex items-center justify-between gap-1.5 text-left transition-colors focus:outline-none ${
                    open ? 'border-[#8B5CF6]' : 'border-[#2D333B] hover:border-slate-600'
                }`}
            >
                <span className={`truncate tabular-nums ${value ? 'text-slate-200 font-medium' : 'text-slate-400'}`}>
                    {value ? formatDisplayDate(value) : 'dd-mm-yyyy'}
                </span>
                <Calendar size={13} className="text-slate-400 shrink-0" />
            </button>

            {open &&
                createPortal(
                    <div
                        ref={popupRef}
                        role="dialog"
                        aria-label={`${ariaLabel} calendar`}
                        style={{ top: `${pos.top}px`, left: `${pos.left}px`, width: `${pos.width}px` }}
                        className="glassmorphism-admin-root fixed z-[9999]"
                    >
                        <div className="glass-modal-dialog bg-[#16181D] border border-[#2D333B] rounded-2xl shadow-2xl p-3 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    aria-label="Previous month"
                                    onClick={handlePrevMonth}
                                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#111318] border border-[#2D333B] text-slate-300 hover:border-[#8B5CF6]"
                                >
                                    <ChevronLeft size={15} />
                                </button>
                                <span className="text-xs font-bold text-slate-200">
                                    {MONTH_NAMES[viewMonth]} {viewYear}
                                </span>
                                <button
                                    type="button"
                                    aria-label="Next month"
                                    onClick={handleNextMonth}
                                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#111318] border border-[#2D333B] text-slate-300 hover:border-[#8B5CF6]"
                                >
                                    <ChevronRight size={15} />
                                </button>
                            </div>

                            <div className="grid grid-cols-7 gap-1 text-center">
                                {WEEKDAYS.map((wd) => (
                                    <span key={wd} className="text-[10px] font-bold uppercase text-slate-400 py-1">
                                        {wd}
                                    </span>
                                ))}
                            </div>

                            <div className="grid grid-cols-7 gap-1">
                                {cells.map((day, idx) => {
                                    if (!day) return <span key={`empty-${idx}`} />;
                                    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                    const isSelected = value === iso;
                                    const isToday = todayIso === iso;
                                    return (
                                        <button
                                            key={iso}
                                            type="button"
                                            onClick={() => {
                                                onChange(iso);
                                                setOpen(false);
                                            }}
                                            className={`min-h-[34px] w-full rounded-lg text-xs font-semibold flex items-center justify-center transition-colors ${
                                                isSelected
                                                    ? 'bg-[#8B5CF6] text-white font-bold'
                                                    : isToday
                                                    ? 'bg-[#111318] border border-[#8B5CF6] text-slate-200'
                                                    : 'text-slate-200 hover:bg-[#1C1F26]'
                                            }`}
                                        >
                                            {day}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2D333B]/70">
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange('');
                                        setOpen(false);
                                    }}
                                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#111318] border border-[#2D333B] text-xs font-bold text-slate-300 hover:border-slate-500"
                                >
                                    Clear
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange(todayIso);
                                        setOpen(false);
                                    }}
                                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#8B5CF6] text-xs font-bold text-white"
                                >
                                    Today
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
};

const TYPE_STYLES = {
    Recharge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    Credit: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
    Hold: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    Debit: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    Release: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    Refund: 'bg-purple-500/10 text-purple-300 border-purple-500/20',
    Adjustment: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
    Deduction: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

const STATUS_STYLES = {
    Success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    Failed: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    Pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

const WalletTransactionsPanel = ({
    transactions = [],
    customers = [],
    showCustomerColumn = false,
    title = 'Recharge & Transaction History',
    subtitle = 'Search, filter by date range, type, or payment status',
    onSelectInvoice = null,
    pageSize = 6,
}) => {
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [customerFilter, setCustomerFilter] = useState('All');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [page, setPage] = useState(1);

    const filtered = useMemo(
        () =>
            filterWalletTransactions(transactions, {
                search,
                type: typeFilter,
                status: statusFilter,
                category: categoryFilter,
                customerId: showCustomerColumn ? customerFilter : 'All',
                dateFrom,
                dateTo,
            }),
        [transactions, search, typeFilter, statusFilter, categoryFilter, showCustomerColumn, customerFilter, dateFrom, dateTo]
    );

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

    const hasActiveFilters =
        Boolean(search) ||
        typeFilter !== 'All' ||
        statusFilter !== 'All' ||
        categoryFilter !== 'All' ||
        (showCustomerColumn && customerFilter !== 'All') ||
        Boolean(dateFrom) ||
        Boolean(dateTo);

    const resetFilters = () => {
        setSearch('');
        setTypeFilter('All');
        setStatusFilter('All');
        setCategoryFilter('All');
        setCustomerFilter('All');
        setDateFrom('');
        setDateTo('');
        setPage(1);
    };

    return (
        <div className="bg-[#1C1F26] rounded-[20px] border border-[#2D333B] overflow-hidden flex flex-col min-w-0">
            <div className="p-4 sm:p-6 border-b border-[#2D333B] bg-[#16181D] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-[16px] font-bold text-white">{title}</h2>
                        <p className="text-xs text-slate-400">{subtitle}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-300 bg-[#111318] border border-[#2D333B] px-3 py-1.5 rounded-xl">
                            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
                        </span>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111318] border border-[#2D333B] hover:border-[#4B5563] text-xs font-bold text-slate-300 transition-colors"
                            >
                                <RotateCcw size={13} />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Search & Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                    <div className={`relative ${showCustomerColumn ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                            type="text"
                            aria-label="Search transactions"
                            placeholder="Search ID, note, method, invoice..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8B5CF6]"
                        />
                    </div>

                    {showCustomerColumn && (
                        <select
                            aria-label="Filter by customer"
                            value={customerFilter}
                            onChange={(e) => {
                                setCustomerFilter(e.target.value);
                                setPage(1);
                            }}
                            className="lg:col-span-2 min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6] cursor-pointer"
                        >
                            <option value="All">All Customers</option>
                            {customers.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.companyName}
                                </option>
                            ))}
                        </select>
                    )}

                    <select
                        aria-label="Filter by transaction type"
                        value={typeFilter}
                        onChange={(e) => {
                            setTypeFilter(e.target.value);
                            setPage(1);
                        }}
                        className="lg:col-span-2 min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6] cursor-pointer"
                    >
                        <option value="All">All Types</option>
                        <option value="Recharge">Recharge</option>
                        <option value="Deduction">Deduction</option>
                        <option value="Hold">Campaign Hold</option>
                        <option value="Release">Hold Release / Refund</option>
                        <option value="Credit">Manual Credit</option>
                        <option value="Debit">Manual Debit</option>
                    </select>

                    <select
                        aria-label="Filter by transaction status"
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        className="lg:col-span-2 min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6] cursor-pointer"
                    >
                        <option value="All">All Status</option>
                        <option value="Success">Success</option>
                        <option value="Held">Held</option>
                        <option value="Released">Released</option>
                        <option value="Failed">Failed</option>
                    </select>

                    <select
                        aria-label="Filter by message category"
                        value={categoryFilter}
                        onChange={(e) => {
                            setCategoryFilter(e.target.value);
                            setPage(1);
                        }}
                        className={`${showCustomerColumn ? 'lg:col-span-1' : 'lg:col-span-2'} min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6] cursor-pointer`}
                    >
                        <option value="All">Category</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Utility">Utility</option>
                        <option value="Authentication">Authentication</option>
                        <option value="Service">Service</option>
                        <option value="AI_Chat">AI Chat</option>
                        <option value="LeadFinder_Search">Lead Finder</option>
                    </select>

                    <div className="sm:col-span-2 lg:col-span-2 flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2 min-w-0">
                        <ResponsiveDatePicker
                            ariaLabel="From date"
                            value={dateFrom}
                            onChange={(val) => {
                                setDateFrom(val);
                                setPage(1);
                            }}
                        />
                        <ResponsiveDatePicker
                            ariaLabel="To date"
                            value={dateTo}
                            onChange={(val) => {
                                setDateTo(val);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse whitespace-nowrap min-w-[820px]">
                    <thead className="bg-[#111318]">
                        <tr>
                            <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B]">Transaction</th>
                            {showCustomerColumn && (
                                <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B]">Customer</th>
                            )}
                            <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B]">Type</th>
                            <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B]">Details & Usage</th>
                            <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B] text-right">Amount</th>
                            <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B] text-right">Balance After</th>
                            <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B]">Status</th>
                            {onSelectInvoice && (
                                <th className="py-3.5 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-[#2D333B] text-right">Invoice</th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {pagedRows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={showCustomerColumn ? (onSelectInvoice ? 8 : 7) : (onSelectInvoice ? 7 : 6)}
                                    className="py-10 text-center text-sm text-slate-400"
                                >
                                    No wallet transactions match the selected filters.
                                </td>
                            </tr>
                        ) : (
                            pagedRows.map((txn) => {
                                const isCredit = txn.type === 'Recharge' || txn.type === 'Credit';
                                const isSuccess = txn.status === 'Success';
                                return (
                                    <tr key={txn.id} className="border-b border-[#2D333B]/50 hover:bg-[#111318] transition-colors">
                                        <td className="py-3.5 px-4">
                                            <p className="text-xs font-mono font-bold text-white">{txn.id}</p>
                                            <p className="text-[11px] text-slate-400">{txn.timestamp || txn.date}</p>
                                        </td>
                                        {showCustomerColumn && (
                                            <td className="py-3.5 px-4">
                                                <p className="text-xs font-bold text-white">{txn.customerName}</p>
                                                <p className="text-[11px] text-slate-400">{txn.actor}</p>
                                            </td>
                                        )}
                                        <td className="py-3.5 px-4">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border ${TYPE_STYLES[txn.type] || TYPE_STYLES.Recharge}`}>
                                                {isCredit ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                                                {txn.type}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 max-w-[280px] whitespace-normal">
                                            <p className="text-xs font-medium text-slate-200 leading-snug">
                                                {txn.note}
                                            </p>
                                            <p className="text-[11px] text-slate-400 mt-0.5">
                                                {txn.category
                                                    ? `${txn.category} • ${Number(txn.quantity || 0).toLocaleString()} msgs × ${formatUnitPrice(txn.unitPrice)}`
                                                    : txn.paymentMethod}
                                            </p>
                                        </td>
                                        <td className={`py-3.5 px-4 text-sm font-black text-right ${
                                            !isSuccess
                                                ? 'text-slate-400 line-through'
                                                : isCredit
                                                ? 'text-emerald-400'
                                                : 'text-amber-300'
                                        }`}>
                                            {isCredit ? '+' : '-'}{formatCurrency(txn.amount)}
                                        </td>
                                        <td className="py-3.5 px-4 text-xs font-mono text-slate-200 text-right">
                                            {formatCurrency(txn.balanceAfter)}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border ${STATUS_STYLES[txn.status] || STATUS_STYLES.Success}`}>
                                                {txn.status}
                                            </span>
                                        </td>
                                        {onSelectInvoice && (
                                            <td className="py-3.5 px-4 text-right">
                                                {txn.invoiceNumber && txn.status === 'Success' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => onSelectInvoice(txn)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111318] border border-[#2D333B] hover:border-[#8B5CF6] text-xs font-bold text-indigo-300 transition-colors"
                                                    >
                                                        <FileText size={13} />
                                                        <span>{txn.invoiceNumber}</span>
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-slate-600">—</span>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="p-4 border-t border-[#2D333B] bg-[#16181D] flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                        Page {safePage} of {totalPages}
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            aria-label="Previous transaction page"
                            className="h-9 w-9 rounded-xl bg-[#111318] border border-[#2D333B] flex items-center justify-center text-slate-300 hover:border-[#8B5CF6] disabled:opacity-40"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            aria-label="Next transaction page"
                            className="h-9 w-9 rounded-xl bg-[#111318] border border-[#2D333B] flex items-center justify-center text-slate-300 hover:border-[#8B5CF6] disabled:opacity-40"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default WalletTransactionsPanel;

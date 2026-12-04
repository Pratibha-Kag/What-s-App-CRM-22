import { create } from 'zustand'

const toastTimers = new Map()

const useToastStore = create((set) => ({
    toasts: [],
    addToast: (message, type = 'info', duration = 3000) => {
        const id = Math.random().toString(36).substr(2, 9)
        set((state) => ({
            toasts: [...state.toasts, { id, message, type }]
        }))
        const timer = setTimeout(() => {
            toastTimers.delete(id)
            set((state) => ({
                toasts: state.toasts.filter((t) => t.id !== id)
            }))
        }, duration)
        toastTimers.set(id, timer)
    },
    removeToast: (id) => {
        const timer = toastTimers.get(id)
        if (timer) {
            clearTimeout(timer)
            toastTimers.delete(id)
        }
        set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id)
        }))
    }
}))

export const toast = {
    success: (msg, duration = 3000) => useToastStore.getState().addToast(msg, 'success', duration),
    error: (msg, duration = 3000) => useToastStore.getState().addToast(msg, 'error', duration),
    info: (msg, duration = 3000) => useToastStore.getState().addToast(msg, 'info', duration),
    warning: (msg, duration = 3000) => useToastStore.getState().addToast(msg, 'warning', duration),
}

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react'

export const ToastContainer = () => {
    const toasts = useToastStore((state) => state.toasts)
    const removeToast = useToastStore((state) => state.removeToast)

    const icons = {
        success: <CheckCircle className="text-emerald-500 shrink-0" size={18} />,
        error: <XCircle className="text-rose-500 shrink-0" size={18} />,
        info: <Info className="text-blue-500 shrink-0" size={18} />,
        warning: <AlertTriangle className="text-amber-500 shrink-0" size={18} />,
    }

    const styles = {
        success: "border-emerald-100 bg-emerald-50",
        error: "border-rose-100 bg-rose-50",
        info: "border-blue-100 bg-blue-50",
        warning: "border-amber-100 bg-amber-50",
    }

    return (
        <div className="fixed top-[calc(72px+env(safe-area-inset-top,0px))] sm:top-6 left-4 right-4 sm:left-auto sm:right-6 z-[45] sm:z-[100] flex flex-col gap-2 sm:gap-3 w-auto sm:min-w-[300px] sm:max-w-sm pointer-events-none [&>*]:pointer-events-auto">
            <AnimatePresence>
                {toasts.map((t) => (
                    <motion.div
                        key={t.id}
                        initial={{ opacity: 0, y: -10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.96 }}
                        className={`flex items-center gap-2.5 sm:gap-3 px-3.5 py-2.5 sm:p-4 rounded-xl border shadow-lg bg-white ${styles[t.type]}`}
                    >
                        {icons[t.type]}
                        <p className="flex-1 min-w-0 text-[13px] sm:text-sm font-medium leading-snug text-gray-800 break-words">{t.message}</p>
                        <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={() => removeToast(t.id)}
                            className="p-1 -mr-1 shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    )
}



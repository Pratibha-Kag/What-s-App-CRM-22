/**
 * Developer 1 — Common Automation & Trigger Engine Initial Mock Data & Presets
 * Serves as the foundation for:
 * - Phase 4: Common Automation & Trigger Engine
 * - Phase 5: Birthday & Event Automations
 * - Phase 6: Festival & Holiday Campaigns
 * - Phase 7: Appointment & Payment Reminders
 */

export const automationPresets = [
    {
        id: 'birthday',
        name: 'Birthday Wishes',
        category: 'Customer Lifecycle',
        description: 'Automatically send personalized birthday greetings on contact birth date. Stops automatically if contact opts out.',
        defaultTrigger: 'SCHEDULE_ANNUAL',
        suggestedTemplateCategory: 'Marketing',
        suggestedTemplateName: 'birthday_wishes',
        iconName: 'Cake',
        eventField: 'dob',
        defaultOffset: { value: 0, unit: 'days', direction: 'on' },
        defaultTime: '09:00',
        badge: 'Recipe 1'
    },
    {
        id: 'appointment_reminder',
        name: 'Appointment Reminder',
        category: 'Bookings & Meetings',
        description: 'Send automated reminders 24 hours and 2 hours prior to scheduled consultation or visit. Reschedule resets timer, cancellation stops flow.',
        defaultTrigger: 'EVENT_RELATIVE',
        suggestedTemplateCategory: 'Utility',
        suggestedTemplateName: 'appointment_reminder',
        iconName: 'CalendarClock',
        eventField: 'appointment_datetime',
        defaultOffset: { value: 24, unit: 'hours', direction: 'before' },
        defaultTime: '10:00',
        badge: 'Recipe 2'
    },
    {
        id: 'appointment_reschedule',
        name: 'Appointment Rescheduling',
        category: 'Bookings & Meetings',
        description: 'Notify contact whenever a meeting slot or appointment is rescheduled. Resets 24h & 2h countdowns.',
        defaultTrigger: 'EXTERNAL_EVENT',
        suggestedTemplateCategory: 'Utility',
        suggestedTemplateName: 'appointment_rescheduling',
        iconName: 'CalendarSync',
        eventField: 'crm.appointment_rescheduled',
        defaultOffset: { value: 0, unit: 'minutes', direction: 'immediate' },
        defaultTime: 'Immediate',
        badge: 'Recipe 2'
    },
    {
        id: 'fee_due',
        name: 'Fee Due & Invoice Reminder',
        category: 'Finance & Invoicing',
        description: 'Reminders 7 days and 1 day before invoice due date, on due date, and overdue alerts. Stops immediately when payment is received.',
        defaultTrigger: 'EVENT_RELATIVE',
        suggestedTemplateCategory: 'Utility',
        suggestedTemplateName: 'payment_reminder',
        iconName: 'CreditCard',
        eventField: 'invoice_due_date',
        defaultOffset: { value: 7, unit: 'days', direction: 'before' },
        defaultTime: '10:00',
        badge: 'Recipe 3'
    },
    {
        id: 'renewal',
        name: 'Contract & Renewal Reminder',
        category: 'Retention & Renewals',
        description: 'Membership, policy, or contract renewal alerts 30d, 15d, 7d, and 1d before expiry. Stops when renewal is completed.',
        defaultTrigger: 'EVENT_RELATIVE',
        suggestedTemplateCategory: 'Utility',
        suggestedTemplateName: 'renewal_reminder',
        iconName: 'Repeat',
        eventField: 'expiry_date',
        defaultOffset: { value: 30, unit: 'days', direction: 'before' },
        defaultTime: '10:00',
        badge: 'Recipe 4'
    },
    {
        id: 'custom',
        name: 'Custom Reminder & Festivals',
        category: 'Custom Engine',
        description: 'Build user-defined trigger flows with flexible timeline intervals, webhooks (WA-6), and seasonal festival greetings.',
        defaultTrigger: 'SCHEDULE_RECURRING',
        suggestedTemplateCategory: 'Marketing',
        suggestedTemplateName: 'festival_greetings',
        iconName: 'Sliders',
        eventField: 'custom_event',
        defaultOffset: { value: 0, unit: 'days', direction: 'on' },
        defaultTime: '10:00',
        badge: 'Recipe 5'
    }
];

export const initialWhatsAppAutomations = [
    {
        id: 'auto-101',
        customerId: 'cust-001',
        name: 'Customer Birthday Greeting Engine',
        description: 'Scans contact birth dates daily (handles 29 Feb leap years) and sends birthday wishes. Stops automatically on STOP opt-out.',
        type: 'birthday',
        triggerType: 'SCHEDULE_ANNUAL',
        quietHours: { enabled: true, start: '21:00', end: '09:00' },
        conditions: {
            field: 'dob',
            matchType: 'MONTH_DAY_MATCH',
            timezone: 'GMT+5:30 (IST)'
        },
        audienceConfig: {
            source: 'CRM_AUDIENCE',
            group: 'All Contacts',
            targetCount: 12
        },
        templateId: 'tmpl-107',
        templateName: 'birthday_wishes',
        templateCategory: 'Marketing',
        templateSnapshot: {
            header: 'Happy Birthday!',
            body: 'Happy Birthday {{1}}! 🎂 Wishing you a wonderful year ahead. Enjoy {{2}} off your next service renewal with code {{3}}!',
            footer: 'Customer Care Team',
            buttons: [
                { type: 'URL', text: 'Claim Birthday Offer', url: 'https://portal.business.org/bday' }
            ]
        },
        variableMappings: [
            { key: '1', source: 'name', fallback: 'Valued Customer' },
            { key: '2', source: 'custom', customValue: '25% discount' },
            { key: '3', source: 'custom', customValue: 'BDAY2026' }
        ],
        schedule: {
            time: '09:00',
            timezone: 'GMT+5:30 (IST)',
            frequency: 'Annual',
            nextExecutionAt: '2026-11-28T09:00:00.000Z'
        },
        status: 'Active', // 'Draft' | 'Active' | 'Paused' | 'Disabled'
        stats: {
            totalRuns: 14,
            success: 14,
            failed: 0,
            skipped: 2
        },
        createdAt: '2026-09-01T08:00:00.000Z',
        updatedAt: '2026-11-20T10:15:00.000Z'
    },
    {
        id: 'auto-102',
        customerId: 'cust-001',
        name: 'Consultation Appointment 24-Hour Reminder',
        description: 'Sends automated consultation reminders 24 hours & 2 hours prior to appointment slot.',
        type: 'appointment_reminder',
        triggerType: 'EVENT_RELATIVE',
        quietHours: { enabled: true, start: '21:00', end: '09:00' },
        conditions: {
            event: 'appointment.scheduled_time',
            offsetValue: 24,
            offsetUnit: 'hours',
            offsetDirection: 'before',
            intervals: ['24h', '2h'],
            timezone: 'GMT+5:30 (IST)'
        },
        audienceConfig: {
            source: 'CRM_AUDIENCE',
            group: 'Product Inquiries',
            targetCount: 4
        },
        templateId: 'tmpl-102',
        templateName: 'appointment_reminder',
        templateCategory: 'Utility',
        templateSnapshot: {
            header: 'Appointment Reminder Notice',
            body: 'Hello {{1}}, this is a reminder for your upcoming session on {{2}} at {{3}} with our specialist {{4}}. Please be on time.',
            footer: 'Customer Success Advisory',
            buttons: [
                { type: 'QUICK_REPLY', text: 'Confirm Attendance' },
                { type: 'QUICK_REPLY', text: 'Request Reschedule' }
            ]
        },
        variableMappings: [
            { key: '1', source: 'name', fallback: 'Customer' },
            { key: '2', source: 'custom', customValue: 'Tomorrow' },
            { key: '3', source: 'custom', customValue: '11:00 AM' },
            { key: '4', source: 'custom', customValue: 'Account Specialist' }
        ],
        schedule: {
            time: 'Hourly Evaluation',
            timezone: 'GMT+5:30 (IST)',
            frequency: 'Event-driven',
            nextExecutionAt: '2026-11-27T16:00:00.000Z'
        },
        status: 'Active',
        stats: {
            totalRuns: 28,
            success: 27,
            failed: 1,
            skipped: 4
        },
        createdAt: '2026-09-10T12:00:00.000Z',
        updatedAt: '2026-11-22T09:30:00.000Z'
    },
    {
        id: 'auto-103',
        customerId: 'cust-001',
        name: 'Invoice Payment Milestone Reminder',
        description: 'Notifies active clients 7d & 1d before due date, on due date, and +3/+7d overdue.',
        type: 'payment_reminder',
        triggerType: 'EVENT_RELATIVE',
        quietHours: { enabled: true, start: '21:00', end: '09:00' },
        conditions: {
            event: 'payment.due_date',
            offsetValue: 7,
            offsetUnit: 'days',
            offsetDirection: 'before',
            intervals: ['-7d', '-1d', '0d', '+3d', '+7d'],
            timezone: 'GMT+5:30 (IST)'
        },
        audienceConfig: {
            source: 'CRM_AUDIENCE',
            group: 'VIP Leads',
            targetCount: 2
        },
        templateId: 'tmpl-105',
        templateName: 'payment_reminder',
        templateCategory: 'Utility',
        templateSnapshot: {
            header: 'Payment Reminder Notice',
            body: 'Dear {{1}}, friendly reminder that invoice {{2}} of {{3}} is due on {{4}}. Please settle your invoice to avoid service interruption.',
            footer: 'Billing & Finance Office',
            buttons: [
                { type: 'URL', text: 'Pay Online Now', url: 'https://portal.business.org/pay' }
            ]
        },
        variableMappings: [
            { key: '1', source: 'name', fallback: 'Customer' },
            { key: '2', source: 'custom', customValue: 'INV-2026-904' },
            { key: '3', source: 'custom', customValue: '$2,500' },
            { key: '4', source: 'custom', customValue: 'Dec 01, 2026' }
        ],
        schedule: {
            time: '11:00',
            timezone: 'GMT+5:30 (IST)',
            frequency: 'Daily Check',
            nextExecutionAt: '2026-11-28T11:00:00.000Z'
        },
        status: 'Active',
        stats: {
            totalRuns: 12,
            success: 11,
            failed: 1,
            skipped: 1
        },
        createdAt: '2026-10-01T14:20:00.000Z',
        updatedAt: '2026-11-25T11:00:00.000Z'
    },
    {
        id: 'auto-104',
        customerId: 'cust-001',
        name: 'New Year 2027 Global Holiday Greeting',
        description: 'Scheduled broadcast greeting on January 1st to all active contacts and clients.',
        type: 'festival',
        triggerType: 'SCHEDULE_ONCE',
        quietHours: { enabled: true, start: '21:00', end: '09:00' },
        conditions: {
            scheduledDate: '2027-01-01',
            scheduledTime: '08:00',
            timezone: 'GMT+5:30 (IST)'
        },
        audienceConfig: {
            source: 'CRM_AUDIENCE',
            group: 'All Contacts',
            targetCount: 12
        },
        templateId: 'tmpl-108',
        templateName: 'festival_greetings',
        templateCategory: 'Marketing',
        templateSnapshot: {
            header: 'Happy New Year 2027!',
            body: 'Wishing you and your family a joyful {{1}}! May this season bring warmth, success, and prosperity to your business.',
            footer: 'Customer Relations Team'
        },
        variableMappings: [
            { key: '1', source: 'custom', customValue: 'New Year 2027' }
        ],
        schedule: {
            time: '08:00',
            timezone: 'GMT+5:30 (IST)',
            frequency: 'Once',
            nextExecutionAt: '2027-01-01T08:00:00.000Z'
        },
        status: 'Active',
        stats: {
            totalRuns: 0,
            success: 0,
            failed: 0,
            skipped: 0
        },
        createdAt: '2026-10-15T09:00:00.000Z',
        updatedAt: '2026-10-15T09:00:00.000Z'
    },
    {
        id: 'auto-105',
        customerId: 'cust-001',
        name: 'Appointment Rescheduling Instant Notification',
        description: 'Instant notification dispatched when specialist or client moves meeting time.',
        type: 'appointment_reschedule',
        triggerType: 'EXTERNAL_EVENT',
        quietHours: { enabled: false, start: '21:00', end: '09:00' },
        conditions: {
            eventCode: 'crm.appointment_rescheduled',
            payloadField: 'appointment_id'
        },
        audienceConfig: {
            source: 'CRM_AUDIENCE',
            group: 'Enterprise Leads',
            targetCount: 3
        },
        templateId: 'tmpl-103',
        templateName: 'appointment_rescheduling',
        templateCategory: 'Utility',
        templateSnapshot: {
            header: 'Session Rescheduled',
            body: 'Hello {{1}}, your consultation session originally set for {{2}} has been rescheduled to {{3}} at {{4}}. Please confirm if this works.',
            footer: 'Customer Scheduling Services',
            buttons: [
                { type: 'QUICK_REPLY', text: 'Confirm New Time' },
                { type: 'QUICK_REPLY', text: 'Needs Change' }
            ]
        },
        variableMappings: [
            { key: '1', source: 'name', fallback: 'Customer' },
            { key: '2', source: 'custom', customValue: 'Yesterday' },
            { key: '3', source: 'custom', customValue: 'Friday, Nov 28' },
            { key: '4', source: 'custom', customValue: '04:00 PM' }
        ],
        schedule: {
            time: 'Instant Trigger',
            timezone: 'GMT+5:30 (IST)',
            frequency: 'Event-driven',
            nextExecutionAt: 'On Event Trigger'
        },
        status: 'Paused',
        stats: {
            totalRuns: 5,
            success: 5,
            failed: 0,
            skipped: 0
        },
        createdAt: '2026-10-20T11:15:00.000Z',
        updatedAt: '2026-11-26T14:40:00.000Z'
    },
    {
        id: 'auto-106',
        customerId: 'cust-001',
        name: 'Annual Contract & Plan Renewal Cadence',
        description: 'Multi-step renewal reminders at 30d, 15d, 7d, and 1d before expiry. Cancels automatically upon renewal payment.',
        type: 'renewal',
        triggerType: 'EVENT_RELATIVE',
        quietHours: { enabled: true, start: '21:00', end: '09:00' },
        conditions: {
            event: 'contract.expiry_date',
            offsetValue: 30,
            offsetUnit: 'days',
            offsetDirection: 'before',
            intervals: ['30d', '15d', '7d', '1d'],
            timezone: 'GMT+5:30 (IST)'
        },
        audienceConfig: {
            source: 'CRM_AUDIENCE',
            group: 'Enterprise Leads',
            targetCount: 6
        },
        templateId: 'tmpl-105',
        templateName: 'fee_payment_reminder',
        templateCategory: 'Utility',
        templateSnapshot: {
            header: 'Contract Renewal Notice',
            body: 'Hi {{1}}, your subscription plan {{2}} expires in {{3}}. Renew now to keep uninterrupted automation access.',
            footer: 'Account Renewals Desk',
            buttons: [{ type: 'URL', text: 'Renew Plan', url: 'https://portal.business.org/renew' }]
        },
        variableMappings: [
            { key: '1', source: 'name', fallback: 'Customer' },
            { key: '2', source: 'custom', customValue: 'Enterprise Annual' },
            { key: '3', source: 'custom', customValue: '30 days' }
        ],
        schedule: {
            time: '10:00',
            timezone: 'GMT+5:30 (IST)',
            frequency: 'Daily Check',
            nextExecutionAt: '2026-12-01T10:00:00.000Z'
        },
        status: 'Active',
        stats: { totalRuns: 9, success: 9, failed: 0, skipped: 0 },
        createdAt: '2026-11-10T10:00:00.000Z',
        updatedAt: '2026-11-26T10:00:00.000Z'
    },
    {
        id: 'auto-201',
        customerId: 'cust-002',
        name: 'NovaRetail Order Dispatch & Birthday Nurture',
        description: 'Tenant-isolated workflow sending birthday greetings and order updates for NovaRetail.',
        type: 'birthday',
        triggerType: 'SCHEDULE_ANNUAL',
        quietHours: { enabled: true, start: '21:00', end: '09:00' },
        conditions: { field: 'dob', matchType: 'MONTH_DAY_MATCH', timezone: 'GMT+0:00 (UTC)' },
        audienceConfig: { source: 'CRM_AUDIENCE', group: 'VIP Buyers', targetCount: 4 },
        templateId: 'tmpl-107',
        templateName: 'birthday_wishes',
        templateCategory: 'Marketing',
        templateSnapshot: {
            header: 'Happy Birthday from NovaRetail!',
            body: 'Happy Birthday {{1}}! Enjoy {{2}} off your next order with code {{3}}.',
            footer: 'NovaRetail Commerce'
        },
        variableMappings: [
            { key: '1', source: 'name', fallback: 'Customer' },
            { key: '2', source: 'custom', customValue: '20% discount' },
            { key: '3', source: 'custom', customValue: 'NOVA20' }
        ],
        schedule: { time: '09:30', timezone: 'GMT+0:00 (UTC)', frequency: 'Annual', nextExecutionAt: '2026-12-05T09:30:00.000Z' },
        status: 'Active',
        stats: { totalRuns: 6, success: 6, failed: 0, skipped: 0 },
        createdAt: '2026-11-05T09:00:00.000Z',
        updatedAt: '2026-11-25T09:00:00.000Z'
    }
];

export const initialExecutionHistory = [
    {
        id: 'exec-801',
        automationId: 'auto-101',
        automationName: 'Customer Birthday Greeting Engine',
        triggerType: 'SCHEDULE_ANNUAL',
        recipientName: 'Carlos Mendoza',
        recipientPhone: '+1 (555) 234-5678',
        templateName: 'birthday_wishes',
        templateSnapshot: {
            body: 'Happy Birthday Carlos Mendoza! 🎂 Wishing you a wonderful year ahead. Enjoy 25% off your next service renewal with code BDAY2026!'
        },
        status: 'Success', // 'Success' | 'Failed' | 'Skipped'
        reason: 'Delivered to active WhatsApp chat',
        executedAt: '2026-11-27T09:00:15.000Z',
        isTest: false,
        duplicateKey: 'auto-101:+1(555)234-5678:2026-11-27'
    },
    {
        id: 'exec-802',
        automationId: 'auto-101',
        automationName: 'Customer Birthday Greeting Engine',
        triggerType: 'SCHEDULE_ANNUAL',
        recipientName: 'Carlos Mendoza',
        recipientPhone: '+1 (555) 234-5678',
        templateName: 'birthday_wishes',
        templateSnapshot: {
            body: 'Happy Birthday Carlos Mendoza! 🎂 Wishing you a wonderful year ahead.'
        },
        status: 'Skipped',
        reason: 'Duplicate message prevented: already sent for this annual occurrence (2026-11-27)',
        executedAt: '2026-11-27T09:05:00.000Z',
        isTest: false,
        duplicateKey: 'auto-101:+1(555)234-5678:2026-11-27'
    },
    {
        id: 'exec-803',
        automationId: 'auto-102',
        automationName: 'Consultation Appointment 24-Hour Reminder',
        triggerType: 'EVENT_RELATIVE',
        recipientName: 'Fatima Al-Zahra',
        recipientPhone: '+971 50 123 4567',
        templateName: 'appointment_reminder',
        templateSnapshot: {
            body: 'Hello Fatima Al-Zahra, this is a reminder for your upcoming session on Tomorrow at 11:00 AM with our Account Specialist.'
        },
        status: 'Success',
        reason: 'Delivered (Read by client)',
        executedAt: '2026-11-27T10:00:22.000Z',
        isTest: false,
        duplicateKey: 'auto-102:+971501234567:appt-771'
    },
    {
        id: 'exec-804',
        automationId: 'auto-102',
        automationName: 'Consultation Appointment 24-Hour Reminder',
        triggerType: 'EVENT_RELATIVE',
        recipientName: 'Invalid Lead Entry',
        recipientPhone: '+1 (000) 000-0000',
        templateName: 'appointment_reminder',
        templateSnapshot: {
            body: 'Hello Invalid Lead Entry, this is a reminder for your upcoming session on Tomorrow at 11:00 AM.'
        },
        status: 'Failed',
        reason: 'WhatsApp number is invalid or not registered on WhatsApp',
        executedAt: '2026-11-27T10:00:24.000Z',
        isTest: false,
        duplicateKey: 'auto-102:+10000000000:appt-772'
    },
    {
        id: 'exec-805',
        automationId: 'auto-103',
        automationName: 'Invoice Payment Milestone 3-Day Reminder',
        triggerType: 'EVENT_RELATIVE',
        recipientName: 'Tariq Mahmoud',
        recipientPhone: '+20 100 555 1234',
        templateName: 'payment_reminder',
        templateSnapshot: {
            body: 'Dear Tariq Mahmoud, friendly reminder that invoice INV-2026-904 of $2,500 is due on Dec 01, 2026.'
        },
        status: 'Success',
        reason: 'Delivered (Double tick confirmed)',
        executedAt: '2026-11-27T11:00:08.000Z',
        isTest: false,
        duplicateKey: 'auto-103:+201005551234:inv-904'
    },
    {
        id: 'exec-806',
        automationId: 'auto-101',
        automationName: 'Customer Birthday Greeting Engine',
        triggerType: 'SCHEDULE_ANNUAL',
        recipientName: 'Aarav Patel (Test)',
        recipientPhone: '+91 98765 43210',
        templateName: 'birthday_wishes',
        templateSnapshot: {
            body: 'Happy Birthday Aarav Patel! 🎂 Wishing you a wonderful year ahead. Enjoy 25% off your next service renewal with code BDAY2026!'
        },
        status: 'Success',
        reason: 'Simulated Test Execution completed successfully',
        executedAt: '2026-11-27T12:30:10.000Z',
        isTest: true,
        duplicateKey: 'test:auto-101:+919876543210:test-run-1'
    }
];

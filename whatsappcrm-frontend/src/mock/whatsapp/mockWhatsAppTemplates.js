/**
 * Developer 1 — WhatsApp Template Management Mock Data
 * Realistic WhatsApp Business Cloud API Message Templates across Marketing, Utility, and Authentication categories.
 */

export const initialWhatsAppTemplates = [
    {
        id: 'tmpl-101',
        name: 'early_bird_service_offer',
        title: 'Early Bird Service Offer',
        category: 'Marketing',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Exclusive Seasonal Upgrade Offer ✨'
        },
        body: 'Hello {{1}}! Priority onboarding for {{2}} is now open. Activate before {{3}} to receive a {{4}} setup fee waiver and priority account review.',
        footer: 'Reply STOP to unsubscribe • Business CRM',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Aarav Patel' },
            { key: '2', name: 'Plan / Package', sample: 'Enterprise Growth Suite' },
            { key: '3', name: 'Deadline Date', sample: 'October 15, 2026' },
            { key: '4', name: 'Discount / Waiver', sample: '100%' }
        ],
        buttons: [
            { type: 'URL', text: 'Claim Offer', url: 'https://portal.business.org/apply' },
            { type: 'QUICK_REPLY', text: 'Talk to an Advisor' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-10T10:00:00.000Z',
        updatedAt: '2026-08-12T14:30:00.000Z'
    },
    {
        id: 'tmpl-102',
        name: 'appointment_confirmation_reminder',
        title: 'Consultation Appointment Reminder',
        category: 'Utility',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Upcoming Strategy Consultation 📅'
        },
        body: 'Hi {{1}}, this is a reminder for your scheduled 1-on-1 consultation session on {{2}} at {{3}} with specialist {{4}}. Please have your project brief ready.',
        footer: 'Customer Advisory Services',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Fatima Al-Zahra' },
            { key: '2', name: 'Appointment Date', sample: 'September 12, 2026' },
            { key: '3', name: 'Appointment Time', sample: '3:30 PM EST' },
            { key: '4', name: 'Specialist Name', sample: 'Rahul Kapoor' }
        ],
        buttons: [
            { type: 'QUICK_REPLY', text: 'Confirm Attendance' },
            { type: 'QUICK_REPLY', text: 'Reschedule Session' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-15T09:15:00.000Z',
        updatedAt: '2026-08-16T11:00:00.000Z'
    },
    {
        id: 'tmpl-103',
        name: 'appointment_reschedule_notice',
        title: 'Appointment Rescheduled Confirmation',
        category: 'Utility',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Session Rescheduled 🔄'
        },
        body: 'Hello {{1}}, your consultation has been successfully rescheduled to {{2}} at {{3}} with {{4}}. A revised calendar invite has been sent to your email.',
        footer: 'Customer Scheduling Desk',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Carlos Mendoza' },
            { key: '2', name: 'New Date', sample: 'September 18, 2026' },
            { key: '3', name: 'New Time', sample: '4:00 PM EST' },
            { key: '4', name: 'Specialist Name', sample: 'Priya Sharma' }
        ],
        buttons: [
            { type: 'QUICK_REPLY', text: 'Add to Calendar' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-18T13:45:00.000Z',
        updatedAt: '2026-08-19T08:20:00.000Z'
    },
    {
        id: 'tmpl-104',
        name: 'appointment_cancellation_ack',
        title: 'Appointment Cancellation Notice',
        category: 'Utility',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Appointment Cancelled'
        },
        body: 'Hi {{1}}, as requested, your consultation session scheduled for {{2}} has been cancelled. You can easily book a new session whenever you are ready.',
        footer: 'Customer Relations Team',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Zoe Chen' },
            { key: '2', name: 'Cancelled Date & Time', sample: 'September 20 at 2:00 PM' }
        ],
        buttons: [
            { type: 'URL', text: 'Book New Session', url: 'https://portal.business.org/schedule' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-20T11:00:00.000Z',
        updatedAt: '2026-08-20T11:00:00.000Z'
    },
    {
        id: 'tmpl-105',
        name: 'fee_payment_reminder',
        title: 'Service Invoice Payment Reminder',
        category: 'Utility',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Payment Reminder Notice 💳'
        },
        body: 'Dear {{1}}, this is a friendly reminder that an outstanding payment of {{2}} for invoice #{{3}} is due on {{4}}. Please process the payment to ensure uninterrupted service access.',
        footer: 'Finance & Billing Desk',
        variables: [
            { key: '1', name: 'Payer Name', sample: 'Tariq Mahmoud' },
            { key: '2', name: 'Amount Due', sample: '$1,250.00 USD' },
            { key: '3', name: 'Invoice Number', sample: 'INV-2026-889' },
            { key: '4', name: 'Due Date', sample: 'September 25, 2026' }
        ],
        buttons: [
            { type: 'URL', text: 'Pay Securely Online', url: 'https://pay.business.org/invoice' },
            { type: 'QUICK_REPLY', text: 'Payment Already Made' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-22T15:30:00.000Z',
        updatedAt: '2026-08-23T10:10:00.000Z'
    },
    {
        id: 'tmpl-106',
        name: 'payment_received_confirmation',
        title: 'Payment Confirmation Receipt',
        category: 'Utility',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Payment Confirmation ✅'
        },
        body: 'Thank you {{1}}! We have successfully received your payment of {{2}} for {{3}}. Your transaction reference is {{4}}.',
        footer: 'Official Billing & Finance Desk',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Kwame Mensah' },
            { key: '2', name: 'Amount Paid', sample: '$750.00 USD' },
            { key: '3', name: 'Service / Item', sample: 'Enterprise API Setup' },
            { key: '4', name: 'Reference ID', sample: 'TXN-9988241' }
        ],
        buttons: [
            { type: 'URL', text: 'Download Receipt', url: 'https://portal.business.org/receipts' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-25T12:00:00.000Z',
        updatedAt: '2026-08-25T14:45:00.000Z'
    },
    {
        id: 'tmpl-107',
        name: 'application_order_status_update',
        title: 'Order & Onboarding Status Update',
        category: 'Utility',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Order Status Update 📋'
        },
        body: 'Hi {{1}}, your service request for {{2}} with {{3}} has progressed to the stage: "{{4}}". Our verification officer has confirmed all submitted records.',
        footer: 'Account Verification Desk',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Hannah Schmidt' },
            { key: '2', name: 'Service Name', sample: 'Enterprise CRM Suite' },
            { key: '3', name: 'Department', sample: 'Operations & Onboarding' },
            { key: '4', name: 'Status Stage', sample: 'Active Deployment' }
        ],
        buttons: [
            { type: 'URL', text: 'Track Request', url: 'https://portal.business.org/status' }
        ],
        rejectionReason: null,
        createdAt: '2026-08-28T09:00:00.000Z',
        updatedAt: '2026-08-29T16:00:00.000Z'
    },
    {
        id: 'tmpl-108',
        name: 'client_portal_otp_verification',
        title: 'Client Portal One-Time Passcode (OTP)',
        category: 'Authentication',
        language: 'English (US)',
        status: 'Approved',
        header: null,
        body: '{{1}} is your verification code for the Client Portal. For your security, do not share this code with anyone. This code expires in 10 minutes.',
        footer: 'Security Automated Notice',
        variables: [
            { key: '1', name: 'OTP Code', sample: '849201' }
        ],
        buttons: [
            { type: 'URL', text: 'Copy Code', url: 'https://auth.business.org/verify?code=849201' }
        ],
        rejectionReason: null,
        createdAt: '2026-09-01T08:00:00.000Z',
        updatedAt: '2026-09-01T08:00:00.000Z'
    },
    {
        id: 'tmpl-109',
        name: 'birthday_wishes_customer',
        title: 'Birthday Greeting & Special Gift',
        category: 'Marketing',
        language: 'English (US)',
        status: 'Approved',
        header: {
            type: 'TEXT',
            text: 'Happy Birthday {{1}}! 🎂'
        },
        body: 'Wishing you a fantastic birthday from all of us at {{2}}! To celebrate your special day, enjoy a complimentary {{3}} voucher valid through the end of the month.',
        footer: 'Warmest wishes from our Team',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Ananya Deshmukh' },
            { key: '2', name: 'Company Name', sample: 'Apex Digital Solutions' },
            { key: '3', name: 'Gift / Voucher', sample: 'VIP Account Review' }
        ],
        buttons: [
            { type: 'URL', text: 'Claim Birthday Gift', url: 'https://portal.business.org/birthday' }
        ],
        rejectionReason: null,
        createdAt: '2026-09-02T10:30:00.000Z',
        updatedAt: '2026-09-02T11:00:00.000Z'
    },
    {
        id: 'tmpl-110',
        name: 'festival_greetings_new_year',
        title: 'Seasonal Festival & New Year Greeting',
        category: 'Marketing',
        language: 'English (US)',
        status: 'Pending',
        header: {
            type: 'TEXT',
            text: 'Season Greetings ✨'
        },
        body: 'Dear {{1}}, may the celebration of {{2}} bring happiness and success to you and your team! As we welcome the new season, our specialists are offering free workflow reviews for {{3}}.',
        footer: 'Customer Success Network',
        variables: [
            { key: '1', name: 'Recipient Name', sample: 'Rasel Ahmed' },
            { key: '2', name: 'Festival / Season', sample: 'New Year 2027' },
            { key: '3', name: 'Target Quarter', sample: 'Q1 2027' }
        ],
        buttons: [
            { type: 'QUICK_REPLY', text: 'Schedule Free Review' }
        ],
        rejectionReason: null,
        createdAt: '2026-09-05T14:00:00.000Z',
        updatedAt: '2026-09-05T14:00:00.000Z'
    },
    {
        id: 'tmpl-111',
        name: 'promotional_flash_discount',
        title: 'Flash Upgrade Opportunity',
        category: 'Marketing',
        language: 'English (US)',
        status: 'Rejected',
        header: {
            type: 'TEXT',
            text: 'URGENT: $10,000 Credit Available'
        },
        body: 'Click here immediately to claim {{1}} before midnight! Guaranteed ROI for all {{2}} accounts.',
        footer: 'Unsubscribe anytime',
        variables: [
            { key: '1', name: 'Credit Amount', sample: '$10,000 USD' },
            { key: '2', name: 'Customer Segment', sample: 'Enterprise' }
        ],
        buttons: [
            { type: 'URL', text: 'Claim Credit Now', url: 'https://portal.business.org/claim' }
        ],
        rejectionReason: 'Content violates WhatsApp Commerce Policy regarding exaggerated claims, guaranteed return promises, and spammy phrasing. Please revise text to remove guarantees and submit for re-review.',
        createdAt: '2026-09-06T16:20:00.000Z',
        updatedAt: '2026-09-07T09:30:00.000Z'
    },
    {
        id: 'tmpl-112',
        name: 'draft_onboarding_document_reminder',
        title: 'Account Verification Checklist (Draft)',
        category: 'Utility',
        language: 'English (US)',
        status: 'Draft',
        header: {
            type: 'TEXT',
            text: 'KYC Verification Appointment Checklist'
        },
        body: 'Hello {{1}}, please be prepared for your upcoming verification review on {{2}}. Make sure to bring your photo ID and {{3}}.',
        footer: 'Account Compliance Services',
        variables: [
            { key: '1', name: 'Customer Name', sample: 'Sohel Rana' },
            { key: '2', name: 'Review Date', sample: 'October 5, 2026' },
            { key: '3', name: 'Required Document', sample: 'Signed Service Agreement' }
        ],
        buttons: [
            { type: 'QUICK_REPLY', text: 'Documents Ready' }
        ],
        rejectionReason: null,
        createdAt: '2026-09-07T11:00:00.000Z',
        updatedAt: '2026-09-07T11:00:00.000Z'
    }
];

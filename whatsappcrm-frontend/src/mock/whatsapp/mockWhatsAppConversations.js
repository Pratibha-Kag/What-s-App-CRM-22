/**
 * WhatsApp & Telegram Inbox Mock Dataset
 * Tenant-scoped and agent-assigned conversations for unified inbox testing.
 */

export const initialWhatsAppAccount = {
    connected: true,
    status: 'connected', // 'connected' | 'disconnected' | 'connecting'
    businessName: 'Apex Digital Official',
    phone: '+1 (555) 210-8840',
    verified: true,
    qualityRating: 'High (Green)',
    messagingLimit: '100K/day',
    channelType: 'WhatsApp Cloud API (Embedded Signup)',
    lastSynced: 'Just now'
};

export const initialWhatsAppConversations = [
    {
        id: 'conv-101',
        customerId: 'cust-001',
        assigned_to: 'usr-007',
        lead_id: 101,
        lead_name: 'Aarav Patel',
        lead_phone: '+91 98765 43210',
        unread_count: 0,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
        tag: 'Order / Enterprise Plan',
        tags: ['Order / Enterprise Plan', 'Priority'],
        notes: 'Verified webhook brief. Ready for renewal quote.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        last_message: 'Thank you! I have uploaded the company verification brief.',
        last_message_time: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        last_message_status: 'read'
    },
    {
        id: 'conv-102',
        customerId: 'cust-001',
        assigned_to: '',
        lead_id: 102,
        lead_name: 'Fatima Al-Zahra',
        lead_phone: '+971 50 123 4567',
        unread_count: 2,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=faces',
        tag: 'Support / Onboarding',
        tags: ['Support / Onboarding'],
        notes: 'Currently handled by AI / Unassigned triage queue.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        last_message: 'Can you please confirm the annual volume discount for Q1?',
        last_message_time: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        last_message_status: null
    },
    {
        id: 'conv-103',
        customerId: 'cust-001',
        assigned_to: 'usr-007',
        lead_id: 103,
        lead_name: 'Carlos Mendoza',
        lead_phone: '+1 (555) 234-5678',
        unread_count: 0,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces',
        tag: 'Demo / Growth Plan',
        tags: ['Demo / Growth Plan'],
        notes: 'Thursday afternoon walkthrough confirmed.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(), // >24h window expired demo
        last_message: 'Sounds great. Let us schedule the call for Thursday afternoon.',
        last_message_time: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
        last_message_status: 'delivered'
    },
    {
        id: 'conv-107',
        customerId: 'cust-001',
        assigned_to: 'usr-007',
        lead_id: 109,
        lead_name: 'Sophia Alvarez (Telegram)',
        lead_phone: '@sophia_alvarez · +1 (555) 892-1190',
        telegramChatId: 'tg_84920144',
        unread_count: 1,
        channel: 'Telegram',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&h=100&fit=crop&crop=faces',
        tag: 'Telegram Bot / Demo',
        tags: ['Telegram Bot', 'Qualified'],
        notes: 'Started Telegram bot via QR link.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
        last_message: '/pricing Can you send the enterprise bot tier brochure?',
        last_message_time: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
        last_message_status: null
    },
    {
        id: 'conv-108',
        customerId: 'cust-001',
        assigned_to: 'usr-003',
        lead_id: 111,
        lead_name: 'Sameer Verma (Apex Inquiry)',
        lead_phone: '+1 555 901 7788',
        unread_count: 1,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces',
        tag: 'Enterprise / Apex',
        tags: ['Enterprise / Apex'],
        notes: 'Apex Solutions thread — isolated from NovaRetail.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        last_message: 'Checking multi-seat licensing pricing for our Apex Digital deployment.',
        last_message_time: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        last_message_status: null
    },
    {
        id: 'conv-104',
        customerId: 'cust-002',
        assigned_to: 'usr-006',
        lead_id: 104,
        lead_name: 'Zoe Chen',
        lead_phone: '+1 (416) 789-0123',
        unread_count: 0,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop&crop=faces',
        tag: 'Renewal / Paid',
        tags: ['Renewal / Paid'],
        notes: 'Service proposal accepted.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        last_message: 'Service proposal received! Thank you so much for your assistance.',
        last_message_time: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        last_message_status: 'read'
    },
    {
        id: 'conv-109',
        customerId: 'cust-002',
        assigned_to: 'usr-009',
        lead_id: 112,
        lead_name: 'Sameer Verma (Nova Order)',
        lead_phone: '+1 555 901 7788',
        unread_count: 1,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces',
        tag: 'Order / NovaRetail',
        tags: ['Order / NovaRetail'],
        notes: 'NovaRetail thread — isolated from Apex Digital.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        last_message: 'When will NovaRetail dispatch order #NR-4410?',
        last_message_time: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        last_message_status: null
    },
    {
        id: 'conv-105',
        customerId: 'cust-003',
        assigned_to: 'usr-008',
        lead_id: 105,
        lead_name: 'Tariq Mahmoud',
        lead_phone: '+20 100 555 1234',
        unread_count: 1,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces',
        tag: 'Clinic API / Webhook',
        tags: ['Clinic API / Webhook'],
        notes: 'Crescent Health onboarding.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
        last_message: 'Do we need webhook verification before activating multi-agent clinic routing?',
        last_message_time: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
        last_message_status: null
    },
    {
        id: 'conv-106',
        customerId: 'cust-004',
        assigned_to: 'usr-005',
        lead_id: 108,
        lead_name: 'Ananya Deshmukh',
        lead_phone: '+91 99887 76655',
        unread_count: 0,
        channel: 'WhatsApp',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces',
        tag: 'Support / Urgent',
        tags: ['Support / Urgent'],
        notes: 'Check failed template retry.',
        optedOut: false,
        aiPaused: false,
        lastInboundAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
        last_message: 'Your official account onboarding checklist has been generated.',
        last_message_time: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
        last_message_status: 'failed'
    }
];

export const initialWhatsAppMessages = {
    'conv-101': [
        {
            id: 'msg-101-1',
            conversation_id: 'conv-101',
            sender_type: 'Customer',
            message: 'Hello! I am looking to set up WhatsApp and Telegram automation for our regional sales team.',
            created_at: '2026-09-06T09:00:00.000Z',
            status: null
        },
        {
            id: 'msg-101-2',
            conversation_id: 'conv-101',
            sender_type: 'Agent',
            message: 'Hi Aarav! We would be thrilled to help you scale. Which messaging channels are top priority, and what is your monthly lead volume?',
            created_at: '2026-09-06T09:12:00.000Z',
            status: 'read'
        },
        {
            id: 'msg-101-3',
            conversation_id: 'conv-101',
            sender_type: 'Customer',
            message: 'We handle around 5,000 leads per month across WhatsApp Cloud API, Meta Ads, and Google Ads.',
            created_at: '2026-09-06T09:25:00.000Z',
            status: null
        },
        {
            id: 'msg-101-4',
            conversation_id: 'conv-101',
            sender_type: 'Agent',
            message: 'Excellent! Our Enterprise Plan aligns closely with that volume. Please share your company verification brief to proceed.',
            created_at: '2026-09-06T09:40:00.000Z',
            status: 'read'
        },
        {
            id: 'msg-101-5',
            conversation_id: 'conv-101',
            sender_type: 'Customer',
            message: 'Thank you! I have uploaded the company verification brief.',
            created_at: '2026-09-06T10:30:00.000Z',
            status: null
        },
        {
            id: 'msg-101-6',
            conversation_id: 'conv-101',
            sender_type: 'Agent',
            message: 'Received! Our onboarding specialist will review your brief and get back to you within 24 hours.',
            created_at: '2026-09-06T10:35:00.000Z',
            status: 'read'
        }
    ],
    'conv-102': [
        {
            id: 'msg-102-1',
            conversation_id: 'conv-102',
            sender_type: 'Customer',
            message: 'Hi there, interested in setting up WhatsApp + Telegram automation for our regional team.',
            created_at: '2026-09-07T06:10:00.000Z',
            status: null
        },
        {
            id: 'msg-102-2',
            conversation_id: 'conv-102',
            sender_type: 'Agent',
            message: 'Welcome Fatima! Our Enterprise and Growth plans support shared inboxes across both channels. Have you checked your expected monthly message volume?',
            created_at: '2026-09-07T06:22:00.000Z',
            status: 'read'
        },
        {
            id: 'msg-102-3',
            conversation_id: 'conv-102',
            sender_type: 'Customer',
            message: 'Yes, around 25,000 messages monthly. Can you please confirm the annual volume discount for Q1?',
            created_at: '2026-09-07T06:45:00.000Z',
            status: null
        }
    ],
    'conv-103': [
        {
            id: 'msg-103-1',
            conversation_id: 'conv-103',
            sender_type: 'Customer',
            message: 'Saw your WhatsApp ad about CRM workflow recipes and bulk broadcasts.',
            created_at: '2026-09-05T14:00:00.000Z',
            status: null
        },
        {
            id: 'msg-103-2',
            conversation_id: 'conv-103',
            sender_type: 'Agent',
            message: 'Hello Carlos! Yes, our workflow builder includes 5 prebuilt recipes plus custom webhook actions. Would you like a 15-minute consultation with our specialist?',
            created_at: '2026-09-05T14:30:00.000Z',
            status: 'delivered'
        },
        {
            id: 'msg-103-3',
            conversation_id: 'conv-103',
            sender_type: 'Customer',
            message: 'Sounds great. Let us schedule the call for Thursday afternoon.',
            created_at: '2026-09-05T15:20:00.000Z',
            status: null
        },
        {
            id: 'msg-103-4',
            conversation_id: 'conv-103',
            sender_type: 'Agent',
            message: 'Calendar invite sent to your registered email for 3:00 PM EST.',
            created_at: '2026-09-05T15:25:00.000Z',
            status: 'delivered'
        }
    ],
    'conv-104': [
        {
            id: 'msg-104-1',
            conversation_id: 'conv-104',
            sender_type: 'Customer',
            message: 'Hi, I submitted our onboarding request through your portal last month.',
            created_at: '2026-09-04T17:30:00.000Z',
            status: null
        },
        {
            id: 'msg-104-2',
            conversation_id: 'conv-104',
            sender_type: 'Agent',
            message: 'Hello Zoe! Checking your business account status now.',
            created_at: '2026-09-04T17:45:00.000Z',
            status: 'read'
        },
        {
            id: 'msg-104-3',
            conversation_id: 'conv-104',
            sender_type: 'Customer',
            message: 'Service proposal received! Thank you so much for your assistance.',
            created_at: '2026-09-04T18:00:00.000Z',
            status: null
        },
        {
            id: 'msg-104-4',
            conversation_id: 'conv-104',
            sender_type: 'Agent',
            message: 'Congratulations Zoe! 🎉 We have scheduled your workspace onboarding call.',
            created_at: '2026-09-04T18:05:00.000Z',
            status: 'sent'
        }
    ],
    'conv-105': [
        {
            id: 'msg-105-1',
            conversation_id: 'conv-105',
            sender_type: 'Customer',
            message: 'Do we need webhook verification before activating multi-agent clinic routing?',
            created_at: '2026-09-07T08:15:00.000Z',
            status: null
        }
    ],
    'conv-106': [
        {
            id: 'msg-106-1',
            conversation_id: 'conv-106',
            sender_type: 'Customer',
            message: 'Hi team, could you please send the compliance verification checklist?',
            created_at: '2026-09-07T11:00:00.000Z',
            status: null
        },
        {
            id: 'msg-106-2',
            conversation_id: 'conv-106',
            sender_type: 'Agent',
            message: 'Your official account onboarding checklist has been generated.',
            created_at: '2026-09-07T11:20:00.000Z',
            status: 'failed',
            error_reason: 'Network timeout (Simulated error)'
        }
    ],
    'conv-107': [
        {
            id: 'msg-107-1',
            conversation_id: 'conv-107',
            sender_type: 'Customer',
            message: '/start',
            created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
            status: null
        },
        {
            id: 'msg-107-2',
            conversation_id: 'conv-107',
            sender_type: 'Agent',
            message: 'Welcome to Apex Digital Telegram Bot! Choose /pricing, /demo, or reply directly to chat with an advisor.',
            created_at: new Date(Date.now() - 1.5 * 3600 * 1000).toISOString(),
            status: 'delivered'
        },
        {
            id: 'msg-107-3',
            conversation_id: 'conv-107',
            sender_type: 'Customer',
            message: '/pricing Can you send the enterprise bot tier brochure?',
            created_at: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
            status: null
        }
    ],
    'conv-108': [
        {
            id: 'msg-108-1',
            conversation_id: 'conv-108',
            sender_type: 'Customer',
            message: 'Checking multi-seat licensing pricing for our Apex Digital deployment.',
            created_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
            status: null
        }
    ],
    'conv-109': [
        {
            id: 'msg-109-1',
            conversation_id: 'conv-109',
            sender_type: 'Customer',
            message: 'When will NovaRetail dispatch order #NR-4410?',
            created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
            status: null
        }
    ]
};

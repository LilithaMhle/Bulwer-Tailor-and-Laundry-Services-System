import { useState } from 'react'

const FAQ_ITEMS = [
  {
    category: 'Ordering',
    items: [
      {
        q: 'How do I place an order?',
        a: "Tap the blue + button on your dashboard or select 'Place Order' from the bottom navigation. Choose your service type, fill in your item details, select delivery or collection, and complete payment. Your order will be confirmed immediately.",
      },
      {
        q: 'Can I order multiple services at once?',
        a: 'Currently each order covers one service type. To get both washing and tailoring done, simply place two separate orders. Both will be processed and can be collected or delivered together.',
      },
      {
        q: 'What happens after I place an order?',
        a: "After payment, a driver will be assigned to collect your clothes. You'll receive status updates as your order moves through: Driver Assigned → Clothes Collected → At Store → Service In Progress → Ready → Delivered/Collected.",
      },
      {
        q: 'Can I cancel my order?',
        a: "Orders can be cancelled before a driver is assigned. Once your clothes have been collected, cancellation is not possible. Please contact our support team as soon as possible if you need to cancel.",
      },
    ],
  },
  {
    category: 'Tracking & Delivery',
    items: [
      {
        q: 'How do I track my order?',
        a: "Go to 'My Orders', find your order, and tap 'Track Order'. You'll see your driver's live location on a map along with real-time status updates. Tracking is available from the moment a driver is assigned.",
      },
      {
        q: 'How much does delivery cost?',
        a: 'Delivery fees depend on your location: R30 for addresses within Bulwer town, R60 for surrounding areas like Donnybrook and Cedarville, and R80+ for further areas. Collection from our store is always free.',
      },
      {
        q: 'How long does delivery take?',
        a: 'After your service is complete, delivery is typically within 2–4 hours for local areas. You will receive a notification when your driver is on the way. For collection, you can pick up any time during business hours once we notify you.',
      },
      {
        q: 'What if I am not home for delivery?',
        a: 'Please ensure someone is available at your delivery address. If you miss a delivery, contact our support team and we will arrange a re-delivery or you can collect from the store instead.',
      },
    ],
  },
  {
    category: 'Laundry Services',
    items: [
      {
        q: 'How long does washing and ironing take?',
        a: 'Standard wash and fold takes 24–48 hours. Ironing only takes 12–24 hours. Express services (same-day) may be available at an additional charge — contact us to confirm availability.',
      },
      {
        q: 'Do you wash delicate or special garments?',
        a: 'Yes! We handle delicates, wool, silk, and special fabrics with care. Please mention any special care requirements in your order notes, and we will treat your garments accordingly.',
      },
      {
        q: 'What is dry cleaning and when do I need it?',
        a: 'Dry cleaning uses chemical solvents instead of water and is recommended for suits, formal wear, leather, and items labelled "dry clean only". Starting from R200 per item. Check the label on your garment if unsure.',
      },
    ],
  },
  {
    category: 'Tailoring & Alterations',
    items: [
      {
        q: 'How long do tailoring and alterations take?',
        a: 'Simple alterations like hems and buttons take 1–2 business days. Dress and suit alterations take 2–3 days. Custom tailoring from scratch takes 5–7 business days. We will confirm a completion date when your order is received.',
      },
      {
        q: 'Do you do repairs on damaged clothing?',
        a: 'Yes! We repair tears, broken zips, missing buttons, worn-out elbows, and more. Repairs start from R60 and the final price depends on the extent of the damage.',
      },
      {
        q: 'Can I provide my own fabric for tailoring?',
        a: 'Absolutely. You can bring your own fabric when dropping off or arranging collection. Please specify this in your order notes so our tailor is prepared.',
      },
    ],
  },
  {
    category: 'Payment & Billing',
    items: [
      {
        q: 'What payment methods do you accept?',
        a: 'We accept card payments (Visa, Mastercard) and EFT/bank transfer through our secure payment system. Cash payments are accepted for in-store collection. All payments are processed securely.',
      },
      {
        q: 'When do I pay for my order?',
        a: 'Payment is required upfront when placing your order online. This confirms your booking and triggers the collection process. You will receive an invoice after payment.',
      },
      {
        q: 'How do I get an invoice or receipt?',
        a: 'Invoices are automatically generated for all paid orders. Ask the admin team to send you your invoice, or check your email for a payment confirmation. Invoices include full order details, driver info, and service breakdown.',
      },
    ],
  },
  {
    category: 'Support & Contact',
    items: [
      {
        q: 'How do I contact customer support?',
        a: "Use the chat bubble (💬) on any customer page to chat with our AI assistant Bulwer Assistant, or contact our team directly. Business hours are Monday–Saturday 8am–5pm and Sunday 9am–1pm.",
      },
      {
        q: 'What if my clothes are damaged or lost?',
        a: 'We take the utmost care of your garments. In the unlikely event of damage or loss, please contact us immediately with photos and your order reference. We will investigate and resolve the matter promptly.',
      },
      {
        q: 'Can I give feedback on my service?',
        a: 'We welcome all feedback! Please contact our support team directly or use the chat feature. Your feedback helps us improve and provide better service to all our customers.',
      },
    ],
  },
]

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      style={{
        background: open ? 'rgba(56,130,220,0.08)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${open ? 'rgba(56,130,220,0.3)' : 'rgba(255,255,255,0.08)'}`,
        borderRadius: 12,
        marginBottom: 8,
        overflow: 'hidden',
        transition: 'border-color 0.2s',
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%', textAlign: 'left', padding: '13px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 12, background: 'none', border: 'none', cursor: 'pointer',
        }}
      >
        <span style={{ color: open ? '#fff' : 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: 600, lineHeight: 1.4 }}>{q}</span>
        <span style={{
          color: '#4a90d9', fontSize: 18, flexShrink: 0, transition: 'transform 0.25s',
          transform: open ? 'rotate(45deg)' : 'rotate(0)',
        }}>+</span>
      </button>
      {open && (
        <div style={{ padding: '0 16px 14px', color: 'rgba(255,255,255,0.65)', fontSize: 13, lineHeight: 1.65 }}>
          {a}
        </div>
      )}
    </div>
  )
}

export default function CustomerFAQ() {
  const [activeCategory, setActiveCategory] = useState('Ordering')

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-8">
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => window.history.back()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h1 className="text-white text-xl font-extrabold">Help & FAQ</h1>
            <p className="text-[rgba(255,255,255,0.4)] text-[11px] mt-0.5">Frequently Asked Questions</p>
          </div>
        </div>

        {/* Category tabs */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8, marginBottom: 20 }}>
          {FAQ_ITEMS.map((cat) => (
            <button
              key={cat.category}
              onClick={() => setActiveCategory(cat.category)}
              style={{
                whiteSpace: 'nowrap', padding: '7px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700,
                background: activeCategory === cat.category ? '#1a5fbf' : 'rgba(255,255,255,0.08)',
                border: activeCategory === cat.category ? '1px solid rgba(56,130,220,0.5)' : '1px solid rgba(255,255,255,0.1)',
                color: activeCategory === cat.category ? '#fff' : 'rgba(255,255,255,0.55)',
                cursor: 'pointer',
              }}
            >
              {cat.category}
            </button>
          ))}
        </div>

        {/* FAQ items */}
        {FAQ_ITEMS.filter((cat) => cat.category === activeCategory).map((cat) => (
          <div key={cat.category}>
            <div className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">{cat.category}</div>
            {cat.items.map((item, i) => (
              <FAQItem key={i} q={item.q} a={item.a} />
            ))}
          </div>
        ))}

        {/* Contact nudge */}
        <div style={{ marginTop: 24, background: 'rgba(56,130,220,0.08)', border: '1px solid rgba(56,130,220,0.2)', borderRadius: 14, padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>💬</div>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Still need help?</div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
            Use the chat button on any page to talk to our AI assistant, or contact our team directly during business hours.
          </div>
        </div>
      </div>
    </div>
  )
}

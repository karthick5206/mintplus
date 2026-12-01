import { Link } from 'react-router-dom';

const SERVICES = [
  {
    icon: '🛒',
    title: 'Multi-category marketplace',
    text: 'Groceries, household essentials, and everyday items from a growing network of trusted sellers, all in one place.',
  },
  {
    icon: '💳',
    title: 'Flexible payments',
    text: 'Cash on delivery, secure online payment, or instant UPI -- checkout works the way you prefer to pay.',
  },
  {
    icon: '📦',
    title: 'Live order tracking',
    text: 'Placed, confirmed, shipped, delivered -- watch your order move in real time, right from your account.',
  },
  {
    icon: '🔄',
    title: 'Hassle-free returns',
    text: 'Something damaged or wrong? Report it with a photo and get a refund backed by a proper credit note.',
  },
  {
    icon: '🎁',
    title: 'Rewards & referrals',
    text: 'Earn reward points on every order, plus bonus rewards for inviting friends and family.',
  },
  {
    icon: '🛡️',
    title: 'Buyer protection',
    text: 'Verified sellers, secure payments, and a support team that has your back if something goes wrong.',
  },
];

const STEPS = [
  { num: '01', title: 'Browse', text: 'Explore categories and everyday essentials from our seller network.' },
  { num: '02', title: 'Order', text: 'Add to cart, apply a coupon, and choose how you’d like to pay.' },
  { num: '03', title: 'Track', text: 'Watch your order move from placed to delivered, live.' },
  { num: '04', title: 'Enjoy', text: 'Your order at your door -- and if anything’s off, we make it right.' },
];

const VALUES = [
  { title: 'Quality first', text: 'Every item that ships through MintPlus is handled the way we’d want it handled if it were headed to our own door.' },
  { title: 'Real transparency', text: 'Clear pricing, clear order status, clear invoices -- what you see at checkout is exactly what shows up after.' },
  { title: 'Reliability', text: 'Multiple payment options, tracked delivery end to end, and a support channel that actually responds.' },
  { title: 'Community of sellers', text: 'A growing network of independent vendors, each onboarded and held to the same standard of quality and service.' },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-900">About MintPlus</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        MintPlus is a multi-category marketplace connecting shoppers with trusted local sellers --
        groceries, household goods, and everyday essentials, all in one storefront. We handle the
        payments, tracking, invoicing, and support, so every order is dependable no matter which
        seller it comes from.
      </p>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        Browse, order, and track your delivery in real time -- and if anything's not right, we
        make it right.
      </p>

      <section className="mt-12">
        <h2 className="text-lg font-bold text-slate-900">What we offer</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => (
            <div key={service.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-2xl">{service.icon}</div>
              <h3 className="mt-3 font-semibold text-slate-900">{service.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{service.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-bold text-slate-900">How it works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.num} className="border-t-2 border-brand-500 pt-3">
              <span className="text-xs font-semibold text-brand-500">{step.num}</span>
              <h3 className="mt-1 font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-bold text-slate-900">Our values</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {VALUES.map((value) => (
            <div key={value.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">{value.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{value.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8">
        <h2 className="text-lg font-bold text-slate-900">Have a question before you order?</h2>
        <p className="mt-2 text-sm text-slate-600">Send us a message and we'll get back to you.</p>
        <Link
          to="/contact-us"
          className="mt-4 inline-block rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Contact us
        </Link>
      </section>
    </div>
  );
}

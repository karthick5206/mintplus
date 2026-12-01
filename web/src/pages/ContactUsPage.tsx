import { useSearchParams } from 'react-router-dom';
import ContactForm from '../components/ContactForm';

export default function ContactUsPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const initialMessage = orderId ? `Order #${orderId.slice(0, 8)}: ` : undefined;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Contact us</h1>

      <div className="grid gap-8 sm:grid-cols-2">
        <div className="space-y-6">
          <div>
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-400">Visit us</h2>
            <p className="text-sm leading-relaxed text-slate-700">
              7, Raghavendra Nagar Extension, Rajeshwari Salai,
              <br />
              Perungalathur, Chennai – 600063
            </p>
          </div>

          <div>
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-400">Call for help</h2>
            <p className="text-sm text-slate-700">
              <a href="tel:+914443520315" className="hover:text-brand-500 hover:underline">
                +91-44-43520315
              </a>
              <br />
              <a href="tel:+919444907658" className="hover:text-brand-500 hover:underline">
                +91-9444907658
              </a>
            </p>
          </div>

          <div>
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-400">Mail us for information</h2>
            <p className="text-sm text-slate-700">
              <a href="mailto:info@vibhaventerprise.com" className="hover:text-brand-500 hover:underline">
                info@vibhaventerprise.com
              </a>
              <br />
              <a href="mailto:support@vibhaventerprise.com" className="hover:text-brand-500 hover:underline">
                support@vibhaventerprise.com
              </a>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <ContactForm initialMessage={initialMessage} />
        </div>
      </div>
    </div>
  );
}

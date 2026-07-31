import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
          Your leads get an AI phone call<br />before they go cold.
        </h1>
        <p className="mt-5 text-lg text-gray-600 max-w-2xl mx-auto">
          Voxa AI captures leads from Instagram, Facebook, WhatsApp, and your website,
          then has an AI voice assistant call, qualify, and book meetings — automatically,
          and always disclosed as AI.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link href="/book-demo" className="bg-brand-600 text-white px-6 py-3 rounded-lg hover:bg-brand-700">
            Book a demo
          </Link>
          <Link href="/pricing" className="border border-gray-200 px-6 py-3 rounded-lg hover:bg-gray-50">
            See pricing
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-16 grid md:grid-cols-4 gap-6">
        {[
          { step: "1", title: "Lead arrives", body: "From Instagram, Facebook, WhatsApp, or your website form." },
          { step: "2", title: "AI calls them", body: "Within minutes, clearly identifying itself as an AI assistant." },
          { step: "3", title: "AI qualifies", body: "Collects requirement, budget, and timeline in a natural conversation." },
          { step: "4", title: "CRM updates", body: "Pipeline stage, summary, and next steps sync automatically." },
        ].map((s) => (
          <div key={s.step} className="border border-gray-100 rounded-xl p-6">
            <div className="text-brand-600 font-semibold">{s.step}</div>
            <div className="mt-2 font-medium">{s.title}</div>
            <p className="mt-1 text-sm text-gray-600">{s.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

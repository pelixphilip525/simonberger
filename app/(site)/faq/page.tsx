import { faqs } from "@/lib/policies";
import { PageHero } from "@/components/ui";

export const metadata = { title: "FAQ" };

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-page-x py-12">
      <PageHero kicker="FAQ" title="Questions" />
      <div className="divide-y divide-line border-y border-line">
        {faqs.map((item) => (
          <details key={item.q} className="py-4">
            <summary className="cursor-pointer font-serif text-2xl">{item.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-stone">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

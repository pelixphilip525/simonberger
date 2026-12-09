import { getSettings } from "@/lib/settings";
import { policyDefaults } from "@/lib/policies";
import { PageHero } from "@/components/ui";

export async function PolicyView({ slug }: { slug: keyof typeof policyDefaults }) {
  const settings = await getSettings();
  const base = policyDefaults[slug];
  const body = settings.policies[slug] || base.body;
  return (
    <div className="mx-auto max-w-3xl px-page-x py-12">
      <PageHero title={base.title} />
      <div className="prose-studio max-w-2xl text-[15px] leading-relaxed text-stone">
        {body.split(/\n{2,}/).map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
}

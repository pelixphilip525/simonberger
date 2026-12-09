import { getSettings } from "@/lib/settings";
import { policyDefaults } from "@/lib/policies";
import { saveContent } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function ContentAdmin() {
  const settings = await getSettings();
  return (
    <form action={saveContent} className="grid max-w-3xl gap-3">
      <h1 className="font-serif text-5xl">Content</h1>
      <p className="text-sm text-stone">The public name can be changed here without rebuilding the site. Have the legal pages reviewed before launch.</p>
      <input className="field" name="monogram" defaultValue={settings.brand.monogram} />
      <input className="field" name="name" defaultValue={settings.brand.name} />
      <input className="field" name="studio" defaultValue={settings.brand.studio} />
      <input className="field" name="legalName" defaultValue={settings.brand.legalName} />
      <input className="field" name="email" placeholder="Public email" defaultValue={settings.contact.email} />
      <input className="field" name="phone" placeholder="Phone" defaultValue={settings.contact.phone} />
      <textarea className="field" name="address" placeholder="Address" defaultValue={settings.contact.address} />
      <textarea className="field" name="heroTitle" defaultValue={settings.homepage.heroTitle} />
      <textarea className="field" name="heroText" defaultValue={settings.homepage.heroText} />
      <input className="field" name="processTitle" defaultValue={settings.homepage.processTitle} />
      <textarea className="field min-h-28" name="processText" defaultValue={settings.homepage.processText} />
      <input className="field" name="commissionTitle" defaultValue={settings.homepage.commissionTitle} />
      <textarea className="field" name="commissionText" defaultValue={settings.homepage.commissionText} />
      <textarea className="field" name="artistText" defaultValue={settings.homepage.artistText} />
      <textarea className="field" name="footerText" defaultValue={settings.homepage.footerText} />
      <input className="field" name="aboutTitle" defaultValue={settings.about.title} />
      <textarea className="field min-h-40" name="aboutBody" defaultValue={settings.about.body} />
      {Object.entries(policyDefaults).map(([key, policy]) => (
        <label key={key}>
          <span className="label">{policy.title}</span>
          <textarea className="field min-h-32" name={`policy_${key}`} defaultValue={settings.policies[key] || policy.body} />
        </label>
      ))}
      <label className="text-sm"><input type="checkbox" name="chargeRateCard" defaultChecked={settings.commissions.chargeRateCard} /> Allow payment of a fully priced rate card before a manual quote</label>
      <button className="bg-teal px-4 py-3 text-sm text-white">Save content</button>
    </form>
  );
}

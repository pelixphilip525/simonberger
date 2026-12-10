import { getSettings } from "@/lib/settings";
import { policyDefaults } from "@/lib/policies";
import { saveContent } from "@/app/admin/actions";
import { PageHeader, Panel, btnPrimary } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Content" };

export default async function ContentAdmin() {
  const settings = await getSettings();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Site"
        title="Content"
        description="The public name and homepage copy can be changed here without rebuilding the site. Have legal pages reviewed before launch."
      />

      <form action={saveContent} className="space-y-6">
        <Panel title="Brand" description="Names shown across the public website.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Monogram</span>
              <input className="field" name="monogram" defaultValue={settings.brand.monogram} />
            </label>
            <label>
              <span className="label">Studio label</span>
              <input className="field" name="studio" defaultValue={settings.brand.studio} />
            </label>
            <label className="sm:col-span-2">
              <span className="label">Public name</span>
              <input className="field" name="name" defaultValue={settings.brand.name} />
            </label>
            <label className="sm:col-span-2">
              <span className="label">Legal name</span>
              <input className="field" name="legalName" defaultValue={settings.brand.legalName} />
            </label>
          </div>
        </Panel>

        <Panel title="Contact" description="Shown on the contact page and in studio correspondence.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Public email</span>
              <input className="field" name="email" defaultValue={settings.contact.email} />
            </label>
            <label>
              <span className="label">Phone</span>
              <input className="field" name="phone" defaultValue={settings.contact.phone} />
            </label>
            <label className="sm:col-span-2">
              <span className="label">Address</span>
              <textarea className="field min-h-24" name="address" defaultValue={settings.contact.address} />
            </label>
          </div>
        </Panel>

        <Panel title="Homepage" description="Hero, process, commission, and footer copy.">
          <div className="grid gap-4">
            <label>
              <span className="label">Hero title</span>
              <textarea className="field min-h-20" name="heroTitle" defaultValue={settings.homepage.heroTitle} />
            </label>
            <label>
              <span className="label">Hero text</span>
              <textarea className="field min-h-24" name="heroText" defaultValue={settings.homepage.heroText} />
            </label>
            <label>
              <span className="label">Process title</span>
              <input className="field" name="processTitle" defaultValue={settings.homepage.processTitle} />
            </label>
            <label>
              <span className="label">Process text</span>
              <textarea className="field min-h-28" name="processText" defaultValue={settings.homepage.processText} />
            </label>
            <label>
              <span className="label">Commission title</span>
              <input className="field" name="commissionTitle" defaultValue={settings.homepage.commissionTitle} />
            </label>
            <label>
              <span className="label">Commission text</span>
              <textarea className="field min-h-24" name="commissionText" defaultValue={settings.homepage.commissionText} />
            </label>
            <label>
              <span className="label">Artist text</span>
              <textarea className="field min-h-28" name="artistText" defaultValue={settings.homepage.artistText} />
            </label>
            <label>
              <span className="label">Footer text</span>
              <textarea className="field min-h-20" name="footerText" defaultValue={settings.homepage.footerText} />
            </label>
          </div>
        </Panel>

        <Panel title="About" description="About page title and body.">
          <div className="grid gap-4">
            <label>
              <span className="label">About title</span>
              <input className="field" name="aboutTitle" defaultValue={settings.about.title} />
            </label>
            <label>
              <span className="label">About body</span>
              <textarea className="field min-h-40" name="aboutBody" defaultValue={settings.about.body} />
            </label>
          </div>
        </Panel>

        <Panel title="Policies" description="Legal and policy pages shown on the website.">
          <div className="grid gap-4">
            {Object.entries(policyDefaults).map(([key, policy]) => (
              <label key={key}>
                <span className="label">{policy.title}</span>
                <textarea
                  className="field min-h-32"
                  name={`policy_${key}`}
                  defaultValue={settings.policies[key] || policy.body}
                />
              </label>
            ))}
          </div>
        </Panel>

        <Panel title="Commissions">
          <label className="flex items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              name="chargeRateCard"
              className="mt-1"
              defaultChecked={settings.commissions.chargeRateCard}
            />
            <span>Allow payment of a fully priced rate card before a manual quote</span>
          </label>
        </Panel>

        <button type="submit" className={btnPrimary}>
          Save content
        </button>
      </form>
    </div>
  );
}

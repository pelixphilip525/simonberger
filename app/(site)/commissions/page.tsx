import Link from "next/link";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Commissions",
  description: "Commission a bespoke glass artwork or acquire an existing work from Simon Berger's collection.",
};

const steps = [
  ["01", "Tell us your idea", "Upload photographs, references, and a written description."],
  ["02", "Choose the form", "Scale, glass, framing, and presentation. The options are set by the studio."],
  ["03", "Review", "Check the brief before it is sent. A price is confirmed by the studio, not assumed."],
  ["04", "Your details", "Where the finished work should be able to travel."],
  ["05", "Payment, when it is due", "Nothing is charged until the studio confirms an amount. Payment is verified on-chain."],
] as const;

export default function CommissionsPage() {
  return (
    <div className="commissions-page page-shell">
      <div className="commissions-layout">
        <div className="commissions-left">
          <header className="commissions-hero">
            <p className="commissions-hero__kicker">
              <span>Commissions</span>
              <span className="commissions-hero__rule" aria-hidden />
            </p>
            <h1 className="commissions-hero__title">Your Portrait in Glass</h1>
            <p className="commissions-hero__lede">
              Commission a unique artwork inspired by your photograph, story, or creative vision.
            </p>
          </header>

          <ol className="commissions-steps">
            {steps.map(([num, title, text]) => (
              <li key={num} className="commissions-step">
                <span className="commissions-step__num">{num}</span>
                <div className="commissions-step__content">
                  <h2 className="commissions-step__title">{title}</h2>
                  <p className="commissions-step__text">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <aside className="commissions-right" aria-labelledby="commissions-options-title">
          <div className="commissions-panel-head">
            <h2 id="commissions-options-title" className="commissions-panel__title">
              Choose an Option
            </h2>
            <p className="commissions-panel__subtitle">
              Start a new commission or order an existing work from the collection.
            </p>
          </div>

          <div className="commissions-options">
            <article className="commissions-option commissions-option--primary">
              <div className="commissions-option__media">
                <img
                  src="/images/commissions/proposal.jpg"
                  alt="Hammer resting on fractured laminated glass in Simon Berger's studio"
                />
              </div>
              <div className="commissions-option__body">
                <span className="commissions-option__icon" aria-hidden>
                  <Icon name="layers" />
                </span>
                <h3 className="commissions-option__title">Commission a New Work</h3>
                <p className="commissions-option__text">
                  Create a unique artwork developed from your own photograph, story, or creative vision.
                </p>
                <div className="commissions-option__actions">
                  <Link href="/commissions/new" className="commissions-option__btn commissions-option__btn--primary">
                    <span>Start a Commission</span>
                    <Icon name="arrow" className="commissions-option__arrow" />
                  </Link>
                </div>
              </div>
            </article>

            <article className="commissions-option">
              <div className="commissions-option__media">
                <img
                  src="/images/commissions/realization.jpg"
                  alt="Completed fractured glass portrait from Simon Berger's collection"
                />
              </div>
              <div className="commissions-option__body">
                <span className="commissions-option__icon" aria-hidden>
                  <Icon name="image" />
                </span>
                <h3 className="commissions-option__title">Order an Existing Work</h3>
                <p className="commissions-option__text">
                  Acquire an original work from the available collection, including sculptures and unique pieces.
                </p>
                <div className="commissions-option__actions">
                  <Link href="/works" className="commissions-option__btn commissions-option__btn--secondary">
                    <span>Browse the Collection</span>
                    <Icon name="arrow" className="commissions-option__arrow" />
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </aside>
      </div>
    </div>
  );
}

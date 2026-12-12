import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ShowcaseVideo } from "./ShowcaseVideo";
import { TiltCard } from "./TiltCard";
import { FeatureReveal } from "./FeatureReveal";

type ProductProps = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  action: string;
  film: string;
  features: { title: string; desc: string; Icon: LucideIcon }[];
};

export function ProductSection({
  id,
  eyebrow,
  title,
  description,
  action,
  href,
  film,
  features,
}: ProductProps) {
  return (
    <section id={id} className={"ff-product " + id}>
      <div className="ff-product-inner">
        <div className="ff-product-layout">
          <p className="ff-eyebrow">
            {eyebrow}
            {id !== "intelligent-forms" && <small className="ff-new">New</small>}
          </p>
          <h2>{title}</h2>
          <TiltCard className="ff-product-media">
            <ShowcaseVideo
              name={"feature-" + film}
              label={eyebrow + " simulated product demonstration"}
            />
          </TiltCard>
          <p className="ff-product-desc">{description}</p>
          <Link className="ff-button" href={href}>
            {action}
          </Link>
        </div>

        <FeatureReveal className="ff-features">
          {features.map(({ title: featTitle, desc, Icon }) => (
            <article key={featTitle}>
              <span className="ff-feature-icon">
                <Icon size={23} strokeWidth={1.35} />
              </span>
              <div>
                <h3>{featTitle}</h3>
                <p>{desc}</p>
              </div>
            </article>
          ))}
        </FeatureReveal>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ShowcaseVideo } from "./ShowcaseVideo";
import { TiltCard } from "./TiltCard";
import { FeatureReveal } from "./FeatureReveal";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const rawY = useTransform(scrollYProgress, [0, 0.5, 1], [48, 0, -34]);
  const rawScale = useTransform(scrollYProgress, [0, 0.35, 0.75, 1], [0.91, 1, 1, 0.96]);
  const rawRotateX = useTransform(scrollYProgress, [0, 0.4, 1], [7, 0, -4]);

  const springCfg = { stiffness: 280, damping: 32, mass: 0.5 };
  const mediaY = useSpring(rawY, springCfg);
  const mediaScale = useSpring(rawScale, springCfg);
  const mediaRotateX = useSpring(rawRotateX, springCfg);

  return (
    <section ref={sectionRef} id={id} className={"ff-product " + id}>
      <div className="ff-product-inner" style={{ perspective: 1400 }}>
        <div className="ff-product-layout">
          <motion.p
            className="ff-eyebrow"
            initial={reduced ? false : { opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            {eyebrow}
            {id !== "intelligent-forms" && <small className="ff-new">New</small>}
          </motion.p>
          <motion.h2
            initial={reduced ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.52, delay: 0.06, ease: EASE }}
          >
            {title}
          </motion.h2>
          <motion.div
            className="ff-product-media will-change-transform"
            style={
              reduced
                ? undefined
                : { y: mediaY, scale: mediaScale, rotateX: mediaRotateX, transformStyle: "preserve-3d" }
            }
          >
            <TiltCard className="h-full w-full">
              <ShowcaseVideo
                name={"feature-" + film}
                label={eyebrow + " simulated product demonstration"}
              />
            </TiltCard>
          </motion.div>
          <motion.p
            className="ff-product-desc"
            initial={reduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.48, delay: 0.12, ease: EASE }}
          >
            {description}
          </motion.p>
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: 0.16, ease: EASE }}
            style={{ gridArea: "4 / 1", justifySelf: "start" }}
          >
            <Link className="ff-button" href={href}>
              {action}
            </Link>
          </motion.div>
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

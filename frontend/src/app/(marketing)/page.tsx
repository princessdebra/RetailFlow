import { Hero } from "@/components/marketing/hero";
import { AppPreview } from "@/components/marketing/app-preview";
import { IndustryStrip } from "@/components/marketing/industry-strip";
import { FeatureGrid } from "@/components/marketing/feature-grid";
import { Testimonials } from "@/components/marketing/testimonials";
import { CtaSection } from "@/components/marketing/cta-section";
import { FadeIn } from "@/components/marketing/fade-in";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <div className="px-5 pb-20 lg:px-8">
        <FadeIn delay={200}>
          <AppPreview />
        </FadeIn>
      </div>
      <IndustryStrip />
      <FeatureGrid />
      <Testimonials />
      <CtaSection />
    </>
  );
}

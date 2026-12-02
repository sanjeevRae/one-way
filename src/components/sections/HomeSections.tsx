import Hero from "./Hero";
import LogoStrip from "./LogoStrip";
import ServicesOverview from "./ServicesOverview";
import FounderTeaser from "./FounderTeaser";
import NameMeaning from "./NameMeaning";
import Testimonials from "./Testimonials";
import HomeProcess from "./HomeProcess";
import FaqTeaser from "./FaqTeaser";
import CtaBand from "./CtaBand";
import type { SiteContent } from "@/lib/content";
import type { Locale } from "@/lib/i18n";

/**
 * The homepage as ONE composition: sections stack in the client's
 * locked order and each hides itself when its CMS data is empty, so
 * spacing and rhythm come from this wrapper — never from per-section
 * background assumptions. The admin section-visibility switches still
 * gate the sections they always gated (services, process, testimonials,
 * FAQs).
 */
export default function HomeSections({
  content,
  locale,
}: {
  content: SiteContent;
  locale: Locale;
}) {
  const visibility = content.sectionVisibility;
  return (
    <main className="ow-home">
      <Hero content={content} locale={locale} />
      <LogoStrip content={content} locale={locale} />
      {visibility.services && (
        <ServicesOverview content={content} locale={locale} />
      )}
      <FounderTeaser content={content} locale={locale} />
      <NameMeaning content={content} locale={locale} />
      {visibility.testimonials && (
        <Testimonials content={content} locale={locale} />
      )}
      {visibility.process && <HomeProcess content={content} locale={locale} />}
      {visibility.faqs && <FaqTeaser content={content} locale={locale} />}
      <CtaBand content={content} locale={locale} routeKey="home" />
    </main>
  );
}

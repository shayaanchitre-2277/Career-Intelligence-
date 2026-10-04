import { SiteHeader } from '@/components/site-header'
import { Hero } from '@/components/hero'
import { FieldMarquee } from '@/components/field-marquee'
import { ProblemSection } from '@/components/problem-section'
import { Ecosystem } from '@/components/ecosystem'
import { Features } from '@/components/features'
import { HowItWorks } from '@/components/how-it-works'
import { MatchPlayground } from '@/components/match-playground'
import { Journey } from '@/components/journey'
import { Audience } from '@/components/audience'
import { WhySection } from '@/components/why-section'
import { FinalCta } from '@/components/final-cta'
import { SiteFooter } from '@/components/site-footer'

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <FieldMarquee />
        <ProblemSection />
        <Ecosystem />
        <Features />
        <HowItWorks />
        <MatchPlayground />
        <Journey />
        <Audience />
        <WhySection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}

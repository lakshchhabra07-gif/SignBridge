import { Hero } from './Hero'
import { ModesShowcase } from './ModesShowcase'
import { StatsStrip } from './StatsStrip'
import { HowItWorks } from './HowItWorks'
import { Features } from './Features'
import { ConversationSection } from './ConversationSection'
import { TrustStrip } from './TrustStrip'
import { CtaBand } from './CtaBand'

export function Landing() {
  return (
    <>
      <Hero />
      <ModesShowcase />
      <StatsStrip />
      <HowItWorks />
      <Features />
      <ConversationSection />
      <TrustStrip />
      <CtaBand />
    </>
  )
}

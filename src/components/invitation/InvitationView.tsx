"use client";

import { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { CoverSection } from "@/components/invitation/CoverSection";
import { QuoteSection } from "@/components/invitation/QuoteSection";
import { CoupleSection } from "@/components/invitation/CoupleSection";
import { AkadSection, ResepsiSection } from "@/components/invitation/ScheduleSection";
import { CountdownSection } from "@/components/invitation/CountdownSection";
import { StorySection } from "@/components/invitation/StorySection";
import { GallerySection } from "@/components/invitation/GallerySection";
import { DispocamModal } from "@/components/dispocam/DispocamModal";
import { WallOfFameSection } from "@/components/wall/WallOfFameSection";
import { WishesRsvpSection } from "@/components/wishes/WishesRsvpSection";
import type { GuestProfile, WallPhoto, WishEntry } from "@/lib/supabase/types";

interface InvitationViewProps {
  guest: GuestProfile | null;
  token: string | null;
  tokenInvalid?: boolean;
  initialPhotos: WallPhoto[];
  initialWishes: WishEntry[];
}

function RevealSection({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function InvitationView({
  guest,
  token,
  tokenInvalid = false,
  initialPhotos,
  initialWishes,
}: InvitationViewProps) {
  const [quotaLimit, setQuotaLimit] = useState(guest?.quotaLimit ?? 5);
  const [quotaUsed, setQuotaUsed] = useState(guest?.quotaUsed ?? 0);
  const [latestPhoto, setLatestPhoto] = useState<WallPhoto | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <main className="w-full overflow-x-clip">
        <CoverSection
          guestName={guest?.displayName ?? null}
          tokenInvalid={tokenInvalid}
        />

        <RevealSection>
          <QuoteSection />
        </RevealSection>

        <RevealSection>
          <CoupleSection />
        </RevealSection>

        <RevealSection>
          <AkadSection />
        </RevealSection>

        <RevealSection>
          <ResepsiSection />
        </RevealSection>

        <RevealSection>
          <CountdownSection />
        </RevealSection>

        <RevealSection>
          <StorySection />
        </RevealSection>

        <GallerySection />

        <RevealSection>
          <DispocamModal
            token={token}
            quotaLimit={quotaLimit}
            quotaUsed={quotaUsed}
            onQuotaChange={(used, limit) => {
              setQuotaUsed(used);
              setQuotaLimit(limit);
            }}
            onUploaded={(photo) => setLatestPhoto(photo)}
          />
        </RevealSection>

        <RevealSection>
          <WallOfFameSection
            initialPhotos={initialPhotos}
            injectedPhoto={latestPhoto}
          />
        </RevealSection>

        <RevealSection>
          <WishesRsvpSection
            token={token}
            guestName={guest?.displayName ?? null}
            initialRsvpStatus={guest?.rsvpStatus ?? "pending"}
            initialAttendingCount={guest?.attendingCount ?? 0}
            initialWishes={initialWishes}
          />
        </RevealSection>

        <footer className="safe-pb border-t border-[#c59b4e]/20 bg-[#070807] px-6 pt-8 text-center font-serif text-xs text-[#f4f1ea]/55">
          <p className="font-script text-2xl text-[#c59b4e]">
            Nisa &amp; Reyfaldi
          </p>
          <p className="mt-2 tracking-[0.14em] uppercase">
            17 Januari 2027 • Magelang
          </p>
        </footer>
      </main>
    </MotionConfig>
  );
}

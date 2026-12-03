import { MapPin } from "lucide-react";

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Joglo+Nokerto+Wonokerto+Tegalrejo+Magelang";

export function ScheduleSection() {
  return (
    <section
      id="schedule"
      className="safe-section-py relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[#070807] px-7 text-center"
    >
      <img
        src="/images/schedule-bg.jpg"
        alt="Latar belakang dedaunan tropis"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
      />
      <div className="absolute inset-0 bg-black/55" />

      <div className="gold-oval-frame relative z-10 w-full max-w-[330px]">
        <div className="gold-oval-frame-inner flex flex-col items-center px-6 py-14 text-[#f4f1ea]">
          <p className="font-serif text-lg tracking-[0.14em] uppercase">
            AKAD NIKAH
          </p>

          <div className="mt-5 flex flex-col items-center">
            <span className="font-serif text-sm tracking-[0.16em] uppercase text-[#f4f1ea]/85">
              MINGGU
            </span>
            <span className="my-1 font-serif text-[74px] leading-none">
              17
            </span>
            <span className="font-serif text-lg tracking-[0.14em] uppercase">
              JANUARI
            </span>
            <span className="font-serif text-lg tracking-[0.16em]">2027</span>
          </div>

          <div className="mt-6 space-y-3">
            <div>
              <p className="font-serif text-xs tracking-[0.16em] uppercase text-[#f0d891]">
                PUKUL
              </p>
              <p className="font-serif text-xl tracking-wide">08.00 WIB</p>
            </div>

            <div className="mx-auto h-px w-16 bg-[#c59b4e]/45" />

            <div>
              <p className="font-serif text-xs tracking-[0.16em] uppercase text-[#f0d891]">
                RESEPSI
              </p>
              <p className="font-serif text-xl tracking-wide">
                PUKUL 09.00 WIB
              </p>
            </div>
          </div>

          <div className="mt-7 font-serif text-[16px] leading-snug">
            <p className="font-normal">Joglo Nokerto</p>
            <p className="italic text-[#f4f1ea]/85">Wonokerto, Tegalrejo</p>
            <p className="text-[#f4f1ea]/90">Magelang</p>
          </div>

          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-[#c59b4e]/60 bg-[#171a14] px-4 py-2 text-xs tracking-wider uppercase text-[#f0d891] transition hover:bg-[#c59b4e]/20"
          >
            <MapPin className="h-3.5 w-3.5" />
            Buka Google Maps
          </a>
        </div>
      </div>
    </section>
  );
}

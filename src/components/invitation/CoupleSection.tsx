export function CoupleSection() {
  return (
    <section
      id="couple"
      className="safe-pb relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-[#070807] px-6 pt-24 text-center"
      style={{ paddingBottom: "max(4rem, calc(env(safe-area-inset-bottom) + 2.5rem))" }}
    >
      <img
        src="/images/couple-bg.jpg"
        alt="Nisa Lutfita Sari dan M. Reyfaldi Virgiawan"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,8,7,0.12) 0%, rgba(7,8,7,0.45) 45%, rgba(7,8,7,0.95) 75%, rgba(7,8,7,1) 100%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center">
        <h2 className="font-script text-[36px] leading-tight text-[#f4f1ea]">
          Nisa Lutfita Sari
        </h2>
        <p className="mt-1.5 max-w-[280px] font-serif text-[15px] leading-snug text-[#f4f1ea]/90">
          Putri Kedua dari Bp. Triyanto
          <br />
          dan Ibu Sariyati
        </p>

        <span className="my-5 font-script text-[36px] leading-none text-[#f4f1ea]">
          &amp;
        </span>

        <h2 className="font-script text-[34px] leading-tight text-[#f4f1ea]">
          M. Reyfaldi Virgiawan
        </h2>
        <p className="mt-1.5 max-w-[290px] font-serif text-[15px] leading-snug text-[#f4f1ea]/90">
          Putra Ketiga dari Bp. M. Husni
          <br />
          dan Ibu Ani Wartiningsih
        </p>
      </div>
    </section>
  );
}

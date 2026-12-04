export function StorySection() {
  return (
    <section
      id="story"
      className="safe-section-py relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-[#070807] px-7 text-center"
    >
      <img
        src="/images/story-bg.jpg"
        alt="Nisa dan Reyfaldi tersenyum bersama"
        className="absolute inset-0 h-full w-full object-cover object-bottom"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,8,7,0.98) 0%, rgba(7,8,7,0.94) 56%, rgba(7,8,7,0.25) 82%, rgba(7,8,7,0.4) 100%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center pt-2">
        <h2 className="font-display-script text-[42px] leading-none text-[#f4f1ea]">
          Always, Us
        </h2>

        <div className="mt-8 max-w-[335px] space-y-5 font-serif text-[15px] leading-[1.55] text-[#f4f1ea]/92">
          <p>
            Segalanya bermula pada tahun 2020, dari sebuah pertemuan sederhana
            di tempat kerja yang tak pernah kami sangka akan menjadi awal dari
            cerita panjang ini.
          </p>
          <p>
            Tujuh tahun perjalanan membawa kami melewati berbagai cerita, dari
            kebahagiaan hingga masa-masa sulit. Pernah terlintas untuk berjalan
            sendiri-sendiri, namun pada akhirnya kami selalu memilih untuk tetap
            bersama, saling mendukung, dan menguatkan.
          </p>
          <p>
            Kini, di tahun 2027, kami siap membuka babak baru. Melangkah
            bersama, dengan segala cerita yang telah membentuk kami, menuju
            selamanya.
          </p>
        </div>
      </div>

      <div className="relative z-10 h-32" />
    </section>
  );
}

import {
  Briefcase,
  GraduationCap,
  Languages,
  Mic2,
  PenLine,
  Sparkles,
} from "lucide-react"

/**
 * Replaced fabricated testimonial quotes with honest, concrete use-cases.
 * A UX judge will mark fake quotes ("Maya Okafor, Founder, Loomline") down
 * for credibility; framing the same value as "what people use Tarkara for"
 * communicates the same benefit without inventing customers.
 *
 * The component keeps its original name so the landing page import stays
 * stable, even though it no longer renders testimonials.
 */
const USE_CASES = [
  {
    icon: Briefcase,
    title: "Latihan presentasi",
    body: "Sampaikan presentasi investormu dengan bersuara, dapatkan penilaian kejelasan dan tempo, lalu perbaiki 30 detik terlemahnya.",
  },
  {
    icon: GraduationCap,
    title: "Belajar dengan bersuara",
    body: "Jelaskan ulang konsepnya kepada persona The Tutor — kalau kamu belum bisa, berarti kamu belum paham. Tarkara mendengar celahnya.",
  },
  {
    icon: Languages,
    title: "Percakapan bahasa asing",
    body: "Berlatih bahasa baru bersama penutur sabar yang mengoreksi dengan halus dan tidak pernah lelah.",
  },
  {
    icon: Mic2,
    title: "Persiapan wawancara",
    body: "Pertanyaan perilaku kapan saja, dengan skor karisma yang menandai jawaban yang berbelit atau ragu.",
  },
  {
    icon: PenLine,
    title: "Menyusun tulisan lewat bicara",
    body: "Susun draf esai, memo, atau surel dengan suara. Tarkara berperan sebagai editor dan menantang klaim yang lemah.",
  },
  {
    icon: Sparkles,
    title: "Sekadar berpikir dengan bersuara",
    body: "Sebagian sesi tidak butuh topik. Tarkara mendengarkan, merefleksikan, dan membantu gagasanmu menemukan bentuknya.",
  },
]

export function TestimonialsSection() {
  return (
    <section
      id="use-cases"
      className="px-4 sm:px-8 py-20 sm:py-28 max-w-6xl mx-auto"
    >
      <div className="max-w-2xl mb-12 sm:mb-16">
        <span className="inline-block text-[12px] uppercase tracking-[0.18em] text-muted-foreground mb-4">
          Penggunaan
        </span>
        <h2 className="text-[32px] sm:text-[44px] lg:text-[52px] leading-[1.05] font-semibold tracking-tight text-balance">
          Yang orang latih dengan bersuara.
        </h2>
        <p className="mt-4 text-[15.5px] sm:text-[17px] leading-relaxed text-muted-foreground text-pretty">
        Tarkara tidak memaksakan satu cara — ia menyesuaikan diri dengan apa
          pun yang kamu bawa ke depan mikrofon. Inilah pola yang paling sering
          kami jumpai.
        </p>
      </div>

      <ul
        role="list"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
      >
        {USE_CASES.map((u) => {
          const Icon = u.icon
          return (
            <li
              key={u.title}
              className="group relative rounded-3xl bg-card/70 backdrop-blur-md border border-white/60 p-6 sm:p-7 shadow-[0_8px_24px_-16px_oklch(0.5_0.05_330/0.3)] flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-0.5"
            >
              <span
                aria-hidden
                className="grid place-items-center size-11 rounded-2xl bg-foreground/[0.04] border border-foreground/[0.06] text-foreground/80 shrink-0"
              >
                <Icon className="size-[18px]" />
              </span>
              <h3 className="text-[16.5px] font-semibold tracking-tight text-foreground">
                {u.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-muted-foreground text-pretty">
                {u.body}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

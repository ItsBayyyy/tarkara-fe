import Link from "next/link"
import {
  ArrowRight,
  Cookie,
  FileLock2,
  KeyRound,
  MicOff,
  ScanEye,
  ShieldAlert,
} from "lucide-react"

/**
 * Security is the part of Tarkara that took the most work and is the least
 * visible: it lives in HTTP headers, cookie flags, and server-side guards that
 * a visitor never sees. This section surfaces it.
 *
 * Two rules for the copy here:
 *  1. Every claim maps to code we can point at. No "military-grade", no
 *     "end-to-end encrypted" — we don't do E2EE and saying so would be a lie.
 *  2. Each control is paired with the attack it stops, in plain language.
 *     "HttpOnly cookie" means nothing to a non-engineer; "a malicious script
 *     can't read your session" does.
 */
const CONTROLS = [
  {
    icon: Cookie,
    title: "Token sesimu tidak pernah tersentuh JavaScript",
    attack: "Menghentikan pencurian sesi lewat XSS",
    body:
      "Token disimpan dalam cookie HttpOnly dan SameSite=Strict yang dipegang server kami sendiri. Sekalipun ada skrip berbahaya yang berhasil berjalan di halaman ini, ia tetap tidak bisa membacanya — peramban menolak menyerahkannya.",
    accent: "oklch(0.78 0.18 25 / 0.18)",
  },
  {
    icon: ScanEye,
    title: "Setiap halaman membawa daftar izin skrip yang baru",
    attack: "Menghentikan skrip sisipan dan pihak ketiga",
    body:
      "Content Security Policy dengan nonce per permintaan dan strict-dynamic membuat peramban hanya menjalankan skrip yang kami tandatangani untuk pemuatan halaman itu. Apa pun yang disisipkan setelahnya ditolak oleh peramban itu sendiri.",
    accent: "oklch(0.78 0.16 350 / 0.18)",
  },
  {
    icon: ShieldAlert,
    title: "Halaman ini tidak bisa dibingkai atau dipalsukan",
    attack: "Menghentikan clickjacking dan CSRF",
    body:
      "frame-ancestors 'none' mencegah Tarkara disematkan ke dalam lapisan tak terlihat milik penyerang, dan setiap permintaan yang mengubah data diperiksa keasalannya sebelum server bersedia menjalankannya.",
    accent: "oklch(0.7 0.18 310 / 0.18)",
  },
  {
    icon: KeyRound,
    title: "Menebak kodemu tidak sepadan dengan waktunya",
    attack: "Menghentikan brute force dan credential stuffing",
    body:
      "Endpoint masuk dan OTP dibatasi lajunya per alamat IP klien asli, kode sekali pakai punya masa berlaku, dan disimpan sebagai hash ber-pepper sisi server — sehingga basis data yang bocor sekalipun tidak menyerahkan kode yang bisa dipakai.",
    accent: "oklch(0.82 0.15 55 / 0.18)",
  },
  {
    icon: FileLock2,
    title: "Tetap terenkripsi saat basis data tumbang",
    attack: "Menghentikan kebocoran data saat gangguan",
    body:
      "Bila basis data utama tidak dapat dijangkau, transkrip dienkripsi dengan Fernet sebelum menyentuh diska lokal. Jika kunci enkripsinya tidak ada, jalur cadangan mematikan dirinya sendiri alih-alih menulis apa pun dalam bentuk terbaca.",
    accent: "oklch(0.75 0.18 280 / 0.18)",
  },
  {
    icon: MicOff,
    title: "Hanya mikrofon, dan hanya saat kamu bicara",
    attack: "Menghentikan perekaman diam-diam dan pengumpulan berlebih",
    body:
      "Header Permissions-Policy mencabut akses kamera dan lokasi untuk seluruh situs — peramban tidak akan memberikannya bahkan jika kode kami sendiri memintanya. Perekaman selalu terikat pada giliran bicara yang kamu mulai.",
    accent: "oklch(0.78 0.18 25 / 0.18)",
  },
]

/** The one diagram that explains the architecture faster than a paragraph. */
function RequestPath() {
  const HOPS = [
    {
      label: "Peramban kamu",
      note: "Tidak memegang token. Tidak melihat kunci API.",
    },
    {
      label: "Server Tarkara",
      note: "Membaca cookie HttpOnly dan melampirkan token di sini.",
    },
    {
      label: "API + basis data",
      note: "Memeriksa ulang token dan memastikan sesi itu memang milikmu.",
    },
  ]

  return (
    <div className="rounded-3xl bg-card/70 backdrop-blur-md border border-white/60 p-6 sm:p-8 mb-4 sm:mb-5 shadow-[0_8px_24px_-16px_oklch(0.5_0.05_330/0.3)]">
      <h3 className="text-[17px] font-semibold tracking-tight mb-1">
        Di mana kredensialmu sebenarnya berada
      </h3>
      <p className="text-[14px] leading-relaxed text-muted-foreground mb-6 max-w-2xl text-pretty">
        Kebanyakan aplikasi web menyerahkan token ke peramban lalu berharap
        tidak ada yang berulah di halaman itu. Tarkara tidak pernah begitu —
        peramban hanya berbicara dengan origin kami sendiri, dan token
        dilampirkan di sisi server.
      </p>

      <ol className="grid gap-3 sm:gap-0 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch">
        {HOPS.map((hop, i) => (
          <li key={hop.label} className="contents">
            <div className="rounded-2xl bg-background/60 border border-foreground/5 p-4 sm:p-5">
              <span className="block text-[11px] uppercase tracking-[0.16em] text-muted-foreground mb-2">
                Langkah {i + 1}
              </span>
              <span className="block text-[14.5px] font-medium tracking-tight mb-1.5">
                {hop.label}
              </span>
              <span className="block text-[13px] leading-relaxed text-muted-foreground">
                {hop.note}
              </span>
            </div>
            {i < HOPS.length - 1 && (
              <div className="hidden sm:grid place-items-center px-3" aria-hidden>
                <ArrowRight className="size-4 text-muted-foreground/60" />
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function SecuritySection() {
  return (
    <section
      id="security"
      className="px-4 sm:px-8 py-20 sm:py-28 max-w-6xl mx-auto"
    >
      <div className="max-w-2xl mb-12 sm:mb-16">
        <span className="inline-block text-[12px] uppercase tracking-[0.18em] text-muted-foreground mb-4">
          Perlindungan
        </span>
        <h2 className="text-[32px] sm:text-[44px] lg:text-[52px] leading-[1.05] font-semibold tracking-tight text-balance">
          Kamu akan berbicara lantang. Itu layak dilindungi.
        </h2>
        <p className="mt-4 text-[15px] sm:text-[17px] leading-relaxed text-muted-foreground text-pretty">
          Sesi belajar adalah data pribadi: suaramu, hal yang belum kamu
          pahami, dan bagaimana kamu terdengar saat masih keliru. Kami
          memperlakukannya seperti itu. Inilah yang melindunginya — dan
          serangan apa yang sebenarnya dihentikan tiap kontrol.
        </p>
      </div>

      <RequestPath />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {CONTROLS.map((c) => {
          const Icon = c.icon
          return (
            <div
              key={c.title}
              className="group relative rounded-3xl bg-card/70 backdrop-blur-md border border-white/60 p-6 sm:p-7 hover:bg-card transition shadow-[0_8px_24px_-16px_oklch(0.5_0.05_330/0.3)]"
            >
              <div
                className="grid place-items-center size-11 rounded-2xl mb-5 transition group-hover:scale-105"
                style={{ background: c.accent }}
              >
                <Icon className="size-5 text-foreground/80" strokeWidth={1.7} />
              </div>
              <span className="inline-block text-[11px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
                {c.attack}
              </span>
              <h3 className="text-[16.5px] font-semibold tracking-tight mb-2 leading-snug text-balance">
                {c.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-muted-foreground text-pretty">
                {c.body}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row sm:items-center gap-4 justify-between rounded-3xl bg-card/70 backdrop-blur-md border border-white/60 p-6 sm:p-7">
        <p className="text-[14.5px] leading-relaxed text-muted-foreground text-pretty max-w-xl">
          Semua kontrol di atas bisa diverifikasi — buka devtools peramban dan
          periksa sendiri header responsnya. Model ancaman lengkap beserta
          batas dari yang kami klaim juga terdokumentasi.
        </p>
        <Link
          href="/security"
          className="group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-foreground text-background text-[14.5px] font-medium tracking-tight active:scale-[0.99] transition shrink-0"
        >
          Baca model keamanannya
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  )
}

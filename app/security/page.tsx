import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Check, Minus } from "lucide-react"
import { PhoneShell } from "@/components/phone-shell"
import { AppHeader } from "@/components/app-header"

export const metadata: Metadata = {
  title: "Keamanan & Privasi — Tarkara",
  description:
    "Bagaimana Tarkara melindungi suara, transkrip, dan sesi belajarmu — kontrol yang kami terapkan, serangan yang dihentikannya, dan batas dari yang kami klaim.",
}

/**
 * Public security documentation.
 *
 * This page exists because Tarkara's strongest engineering is invisible:
 * cookie flags, CSP nonces, and server-side guards never surface in the UI.
 * A user deciding whether to speak their half-formed ideas into a microphone
 * deserves to see what happens to that audio.
 *
 * The honesty constraint is deliberate and load-bearing. The "What we do not
 * claim" section below is not a disclaimer we were forced into — a security
 * page that only lists wins is marketing, and a reader who catches one
 * overstatement rightly stops trusting the other twelve entries.
 */

type Control = {
  control: string
  stops: string
  where: string
}

const TRANSPORT: Control[] = [
  {
    control: "Cookie sesi HttpOnly + SameSite=Strict",
    stops: "Pencurian sesi oleh skrip sisipan; pemalsuan permintaan lintas situs",
    where: "Route handler Next.js",
  },
  {
    control: "Proksi Backend-for-Frontend",
    stops: "Terbukanya token dan kunci API ke peramban",
    where: "app/api/backend/[...path]",
  },
  {
    control: "Content Security Policy, nonce per permintaan + strict-dynamic",
    stops: "Cross-site scripting; skrip pihak ketiga tanpa izin",
    where: "proxy.ts",
  },
  {
    control: "frame-ancestors 'none' + X-Frame-Options: DENY",
    stops: "Clickjacking lewat lapisan tak terlihat",
    where: "proxy.ts, next.config.mjs",
  },
  {
    control: "X-Content-Type-Options: nosniff",
    stops: "Serangan kekeliruan tipe MIME pada audio yang diunggah",
    where: "next.config.mjs",
  },
  {
    control: "Permissions-Policy: camera=(), microphone=(self), geolocation=()",
    stops: "Akses kamera dan lokasi, termasuk oleh kode kami sendiri",
    where: "next.config.mjs",
  },
  {
    control: "Verifikasi same-origin pada permintaan yang mengubah data",
    stops: "Penulisan lintas origin yang lolos dari aturan cookie",
    where: "Route handler Next.js",
  },
]

const ACCOUNT: Control[] = [
  {
    control: "Kode sekali pakai ber-pepper dengan masa berlaku",
    stops: "Pengulangan kode lama; pemulihan kode dari basis data yang bocor",
    where: "app/api/v1/routers/auth.py",
  },
  {
    control: "Pembatasan laju per IP dengan validasi proksi tepercaya",
    stops: "Brute force; pemalsuan X-Forwarded-For untuk mengelabui pembatas",
    where: "app/core/security.py",
  },
  {
    control: "JWT berumur pendek yang terikat issuer dan audience",
    stops: "Pemakaian ulang token lintas lingkungan; sesi curian tanpa batas waktu",
    where: "app/core/config.py",
  },
  {
    control: "Akun demo sementara yang terisolasi",
    stops: "Bocornya kredensial statis bersama ke dokumentasi publik",
    where: "app/api/v1/routers/auth.py",
  },
  {
    control: "Pemeriksaan kepemilikan di server pada tiap sumber daya sesi",
    stops: "Membaca transkrip pengguna lain dengan menebak ID-nya",
    where: "app/services/session_service.py",
  },
]

const DATA: Control[] = [
  {
    control: "Daftar izin persona yang dikuasai server",
    stops: "Penyusupan prompt dengan mengubah nilai persona lewat devtools",
    where: "app/schemas/session.py + constraint basis data",
  },
  {
    control: "Cadangan lokal terenkripsi Fernet, fail-closed",
    stops: "Transkrip terbaca tersimpan di diska saat basis data tumbang",
    where: "app/services/transcript_service.py",
  },
  {
    control: "Validasi tipe MIME dan ukuran audio sebelum diproses",
    stops: "Unggahan rusak atau berukuran berlebih mencapai transcriber",
    where: "app/core/audio_validation.py",
  },
  {
    control: "Penolakan giliran bicara paralel",
    stops: "Permintaan serentak yang berlomba merusak satu percakapan",
    where: "app/core/turn_guard.py",
  },
  {
    control: "Dokumentasi dan skema API dimatikan di production",
    stops: "Pemetaan cuma-cuma atas tiap endpoint dan bentuk payload",
    where: "app/main.py",
  },
  {
    control: "Kesalahan backend dinormalisasi sebelum sampai ke antarmuka",
    stops: "Bocornya stack trace dan lintasan berkas internal ke penyerang",
    where: "lib/api.ts",
  },
]

const NOT_CLAIMED = [
  {
    title: "Ini bukan enkripsi ujung ke ujung",
    body:
      "Audiomu terenkripsi saat dikirim melalui TLS, tetapi server kami mendekripsinya untuk dapat mentranskripsi dan menjawab. Secara teknis kami bisa membaca sebuah transkrip; sistem E2EE sejati tidak bisa. Siapa pun yang mengklaim E2EE untuk asisten AI awan yang sekaligus memproses ucapanmu sedang menggambarkan sesuatu yang mustahil ada.",
  },
  {
    title: "Pemroses pihak ketiga melihat isi percakapanmu",
    body:
      "Transkripsi dan pembangkitan bahasa berjalan di Groq, sedangkan sintesis suara berjalan di Microsoft Edge TTS. Ucapanmu sampai ke penyedia tersebut. Kami tidak menyertakan nama maupun surelmu, dan kami tidak memakai transkripmu untuk melatih model — tetapi kami tidak dapat berjanji atas nama perusahaan lain.",
  },
  {
    title: "Keamanan bukan keadaan yang selesai",
    body:
      "Seluruh kontrol ini mencerminkan model ancaman yang dipikirkan matang, bukan hasil audit formal atau uji penetrasi. Belum ada pihak ketiga independen yang memverifikasi sistem ini. Kami memilih menyatakannya terang-terangan daripada menyiratkan sertifikasi yang tidak kami miliki.",
  },
]

function ControlTable({ title, rows }: { title: string; rows: Control[] }) {
  return (
    <section className="mb-10 sm:mb-12">
      <h2 className="text-[21px] sm:text-[24px] font-semibold tracking-tight mb-4">
        {title}
      </h2>
      {/* Wide table on desktop; the same rows restack as cards on mobile so a
          phone reader never has to scroll a table sideways. */}
      <div className="rounded-3xl bg-card/70 backdrop-blur-md border border-white/60 overflow-hidden">
        <div className="hidden md:grid grid-cols-[1.15fr_1.25fr_0.9fr] gap-4 px-6 py-3.5 border-b border-foreground/5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          <span>Kontrol</span>
          <span>Yang dihentikannya</span>
          <span>Letaknya di kode</span>
        </div>
        <ul className="divide-y divide-foreground/5">
          {rows.map((r) => (
            <li
              key={r.control}
              className="md:grid md:grid-cols-[1.15fr_1.25fr_0.9fr] md:gap-4 md:items-start px-6 py-4"
            >
              <div className="flex items-start gap-2.5">
                <Check
                  className="size-4 mt-0.5 shrink-0 text-foreground/40"
                  strokeWidth={2.2}
                  aria-hidden
                />
                <span className="text-[14px] font-medium tracking-tight leading-snug">
                  {r.control}
                </span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground mt-1.5 md:mt-0 pl-6.5 md:pl-0">
                {r.stops}
              </p>
              <code className="block text-[12px] leading-relaxed text-muted-foreground/80 font-mono mt-1.5 md:mt-0 pl-6.5 md:pl-0 break-words">
                {r.where}
              </code>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default function SecurityPage() {
  return (
    <PhoneShell size="wide">
      <AppHeader title="Keamanan & Privasi" backHref="/" />

      <main className="px-4 sm:px-8 pb-20 sm:pb-28">
        <header className="max-w-2xl py-8 sm:py-14">
          <span className="inline-block text-[12px] uppercase tracking-[0.18em] text-muted-foreground mb-4">
            Keamanan & Privasi
          </span>
          <h1 className="text-[32px] sm:text-[44px] lg:text-[52px] leading-[1.05] font-semibold tracking-tight text-balance">
            Apa yang terjadi pada suaramu.
          </h1>
          <p className="mt-5 text-[15px] sm:text-[17px] leading-relaxed text-muted-foreground text-pretty">
            Belajar dengan bersuara berarti merekam dirimu dalam kondisi paling
            tidak rapi — ragu, mengulang, dan keliru. Rekaman itu, beserta
            transkrip yang dibuat darinya, adalah data pribadi yang sensitif.
            Halaman ini mendokumentasikan setiap kontrol yang melindunginya,
            serangan spesifik yang dihentikannya, dan berkas tempat kamu bisa
            membaca implementasinya.
          </p>
          <p className="mt-4 text-[15px] sm:text-[17px] leading-relaxed text-muted-foreground text-pretty">
            Kamu tidak perlu percaya begitu saja. Buka devtools peramban di
            halaman ini, lihat header responsnya, dan periksa sendiri.
          </p>
        </header>

        <ControlTable title="Peramban dan transport" rows={TRANSPORT} />
        <ControlTable title="Akun dan akses" rows={ACCOUNT} />
        <ControlTable title="Datamu dan lapisan AI" rows={DATA} />

        <section className="mb-10 sm:mb-12">
          <h2 className="text-[21px] sm:text-[24px] font-semibold tracking-tight mb-2">
            Yang tidak kami klaim
          </h2>
          <p className="text-[14.5px] leading-relaxed text-muted-foreground mb-5 max-w-2xl text-pretty">
            Halaman keamanan yang hanya memuat keunggulan itu iklan. Inilah
            batas sejujurnya dari sistem ini.
          </p>
          <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
            {NOT_CLAIMED.map((n) => (
              <div
                key={n.title}
                className="rounded-3xl bg-card/40 backdrop-blur-md border border-dashed border-foreground/15 p-6 sm:p-7"
              >
                <div className="grid place-items-center size-11 rounded-2xl mb-5 bg-foreground/5">
                  <Minus className="size-5 text-foreground/50" strokeWidth={2} aria-hidden />
                </div>
                <h3 className="text-[16px] font-semibold tracking-tight mb-2 leading-snug text-balance">
                  {n.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-muted-foreground text-pretty">
                  {n.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-card/70 backdrop-blur-md border border-white/60 p-6 sm:p-8">
          <h2 className="text-[19px] font-semibold tracking-tight mb-2">
            Datamu, keputusanmu
          </h2>
          <p className="text-[14.5px] leading-relaxed text-muted-foreground max-w-2xl text-pretty mb-6">
            Perekaman hanya dimulai dari giliran bicara yang kamu mulai sendiri —
            tidak ada pendengaran yang menyala terus-menerus. Transkrip dan
            evaluasimu hanya terlihat oleh akunmu, dan setiap permintaan atasnya
            diperiksa ulang kepemilikannya di server, bukan sekadar disembunyikan
            di antarmuka.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/reports"
              className="group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-foreground text-background text-[14.5px] font-medium tracking-tight active:scale-[0.99] transition"
            >
              Tinjau sesimu
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-card/80 backdrop-blur-md border border-white/60 text-foreground/80 text-[14.5px] font-medium tracking-tight hover:bg-card transition"
            >
              Kembali ke beranda
            </Link>
          </div>
        </section>
      </main>
    </PhoneShell>
  )
}

"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Eye, EyeOff, Mail, Lock, User, ShieldCheck } from "lucide-react"
import { PhoneShell } from "@/components/phone-shell"
import { VoiceOrb } from "@/components/voice-orb"
import { useAuth } from "@/hooks/use-auth"
import { signIn, signInDemo, signUp, verifyOtp, resendOtp, requestPasswordReset, verifyResetPasswordCode, confirmPasswordReset } from "@/lib/auth"
import { cn } from "@/lib/utils"
import { BrandLogo } from "@/components/brand-logo"

type Mode =
  | "signin"
  | "signup"
  | "signup_result"
  | "verify"
  | "forgot"
  | "reset_otp"
  | "reset_password"

const ONBOARDING_STORAGE_PREFIX = "cogniflip_onboarding_v1"

const PENDING_OTP_EMAIL_KEY = "cogniflip_pending_otp_email"
const PENDING_OTP_TIME_KEY = "cogniflip_pending_otp_time"
const PENDING_OTP_MODE_KEY = "cogniflip_pending_otp_mode"

function clearPendingVerify() {
  try {
    window.sessionStorage.removeItem(PENDING_OTP_EMAIL_KEY)
    window.sessionStorage.removeItem(PENDING_OTP_TIME_KEY)
    window.sessionStorage.removeItem(PENDING_OTP_MODE_KEY)
  } catch {}
}

function savePendingVerify(email: string, mode: "verify" | "reset_otp" | "reset_password") {
  try {
    window.sessionStorage.setItem(PENDING_OTP_EMAIL_KEY, email)
    window.sessionStorage.setItem(PENDING_OTP_TIME_KEY, Date.now().toString())
    window.sessionStorage.setItem(PENDING_OTP_MODE_KEY, mode)
  } catch {}
}

function resolvePostAuthHref(next: string, userId: string): string {
  if (next !== "/setup") return next
  try {
    const seen = window.localStorage.getItem(`${ONBOARDING_STORAGE_PREFIX}_${userId}`)
    if (seen) return "/setup"
  } catch {}
  return "/setup?onboarding=1"
}

function LoginInner() {
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get("next") || "/setup"
  const { user, loading } = useAuth()

  const [mode, setMode] = useState<Mode>("signin")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [otp, setOtp] = useState("")
  
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [orbSize, setOrbSize] = useState(280)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  useEffect(() => {
    setMounted(true)
    try {
      const savedEmail = window.sessionStorage.getItem(PENDING_OTP_EMAIL_KEY)
      const savedTimeStr = window.sessionStorage.getItem(PENDING_OTP_TIME_KEY)
      const savedMode = window.sessionStorage.getItem(PENDING_OTP_MODE_KEY) as Mode | null
      if (savedEmail && (savedMode === "verify" || savedMode === "reset_otp" || savedMode === "reset_password")) {
        setEmail(savedEmail)
        setMode(savedMode)
        if (savedTimeStr) {
          const elapsed = Math.floor((Date.now() - parseInt(savedTimeStr, 10)) / 1000)
          if (elapsed < 60) {
            setCooldown(60 - elapsed)
          }
        }
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (!mounted) return
    const update = () => {
      const w = window.innerWidth
      if (w >= 1280) setOrbSize(440)
      else if (w >= 1024) setOrbSize(380)
      else setOrbSize(320)
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [mounted])

  useEffect(() => {
    if (!loading && user) router.replace(resolvePostAuthHref(next, user.id))
  }, [user, loading, next, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    setSubmitting(true)
    
    if (mode === "signin") {
        const result = await signIn(email.trim(), password)
        setSubmitting(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        router.replace(resolvePostAuthHref(next, result.user.id))
    } else if (mode === "signup") {
        const result = await signUp(name.trim(), email.trim(), password)
        setSubmitting(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        // Do not reveal whether the address already belongs to a verified
        // account. Let the user choose verification or sign-in explicitly.
        setMode("signup_result")
        setCooldown(60)
        setSuccessMsg(null)
    } else if (mode === "verify") {
        const result = await verifyOtp(email.trim(), otp.trim())
        setSubmitting(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        clearPendingVerify()
        router.replace(resolvePostAuthHref(next, result.user.id))
    } else if (mode === "forgot") {
        const result = await requestPasswordReset(email.trim())
        setSubmitting(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        setMode("reset_otp")
        setCooldown(60)
        savePendingVerify(email.trim(), "reset_otp")
        setSuccessMsg("Kami telah mengirim kode pemulihan 6 digit ke surelmu.")
    } else if (mode === "reset_otp") {
        const result = await verifyResetPasswordCode(email.trim(), otp.trim())
        setSubmitting(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        setMode("reset_password")
        savePendingVerify(email.trim(), "reset_password")
        setSuccessMsg("Kode pemulihan terverifikasi. Silakan masukkan kata sandi barumu.")
    } else if (mode === "reset_password") {
        if (newPassword !== confirmPassword) {
            setSubmitting(false)
            setError("Kata sandi tidak cocok.")
            return
        }
        const result = await confirmPasswordReset(email.trim(), otp.trim(), newPassword)
        setSubmitting(false)
        if (!result.ok) {
            setError(result.error)
            return
        }
        clearPendingVerify()
        setMode("signin")
        setPassword("")
        setNewPassword("")
        setConfirmPassword("")
        setOtp("")
        setSuccessMsg(result.detail || "Kata sandi berhasil diubah. Silakan masuk.")
    }
  }

  const handleResendOtp = async () => {
      if (resending || submitting || cooldown > 0) return
      setError(null)
      setSuccessMsg(null)
      setResending(true)
      const res = mode === "reset_otp" ? await requestPasswordReset(email.trim()) : await resendOtp(email.trim())
      setResending(false)
      if (res.ok) {
          setCooldown(60)
          try {
            window.sessionStorage.setItem(PENDING_OTP_TIME_KEY, Date.now().toString())
          } catch {}
          setSuccessMsg(mode === "reset_otp" ? "Kode pemulihan baru telah dikirim ke surelmu." : "Kode baru telah dikirim ke surelmu.")
      } else {
          setError(res.error)
          // Synchronize cooldown timer if backend returned remaining seconds
          // (e.g. "Mohon tunggu 45 detik…"). The English form is kept as a
          // fallback so an older backend deploy still drives the countdown
          // instead of silently leaving the button enabled.
          const match = res.error.match(/tunggu (\d+) detik/i) ?? res.error.match(/wait (\d+) seconds/i)
          if (match && match[1]) {
              setCooldown(parseInt(match[1], 10))
          }
      }
  }

  const handleDemoLogin = async () => {
    if (submitting) return
    setError(null)
    setSuccessMsg(null)
    setSubmitting(true)
    const result = await signInDemo()
    setSubmitting(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    router.replace(resolvePostAuthHref(next, result.user.id))
  }

  return (
    <PhoneShell size="wide">
      <header className="px-4 sm:px-8 pt-5 sm:pt-6 pb-2">
        <Link href="/" className="inline-flex items-center gap-2 group">
        <BrandLogo size={32} priority />
          <span className="text-[15px] font-semibold tracking-tight">Tarkara</span>
        </Link>
      </header>

      <main className="px-4 sm:px-8 pb-12 pt-4 lg:pt-0 lg:flex lg:items-center lg:min-h-[calc(100dvh-100px)]">
        <div className="grid lg:grid-cols-[1fr_1.05fr] gap-10 lg:gap-16 items-center w-full">
          <div className="hidden lg:flex flex-col items-center lg:items-start gap-8 order-2 lg:order-1">
            <div className="relative">
              <VoiceOrb state="idle" size={orbSize} />
            </div>
            <div className="space-y-3 max-w-md text-center lg:text-left">
              <p className="text-[12px] uppercase tracking-[0.18em] text-muted-foreground">
                Selamat datang kembali
              </p>
              <h2 className="text-[32px] xl:text-[40px] font-semibold tracking-tight leading-[1.05] text-balance">
                Lanjutkan dari tempat suaramu berhenti.
              </h2>
              <p className="text-[15px] text-muted-foreground leading-relaxed text-pretty">
                Sesi, laporan, dan personamu — semuanya menunggumu.
              </p>
            </div>
          </div>

          <div className="order-1 lg:order-2 max-w-md w-full mx-auto">
            <div className="lg:hidden text-center space-y-3 mb-6">
              <div className="grid place-items-center mx-auto mb-1">
                <VoiceOrb state="idle" size={92} />
              </div>
              <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-tight text-balance">
                {mode === "signin"
                  ? "Selamat datang kembali"
                  : mode === "signup"
                  ? "Buat akunmu"
                  : mode === "signup_result"
                  ? "Periksa kotak masukmu"
                  : mode === "verify" || mode === "reset_otp"
                  ? "Periksa surelmu"
                  : mode === "forgot"
                  ? "Pulihkan kata sandimu"
                  : "Tetapkan kata sandi baru"}
              </h1>
              <p className="text-[14px] text-muted-foreground leading-relaxed text-pretty max-w-sm mx-auto">
                {mode === "signin"
                  ? "Masuk untuk memulai sesi baru atau membuka laporanmu."
                  : mode === "signup"
                  ? "Hanya butuh sebentar. Tanpa kartu kredit, tanpa pengaturan rumit."
                  : mode === "signup_result"
                  ? "Lanjutkan verifikasi, atau masuk bila kamu sudah punya akun."
                  : mode === "verify"
                  ? "Kami telah mengirim kode verifikasi 6 digit ke surelmu."
                  : mode === "forgot"
                  ? "Masukkan alamat surelmu dan kami akan mengirim kode pemulihan 6 digit."
                  : mode === "reset_otp"
                  ? "Kami telah mengirim kode pemulihan kata sandi 6 digit ke surelmu."
                  : "Masukkan kata sandi barumu yang kuat di bawah ini."}
              </p>
            </div>

            <div className="rounded-3xl bg-card/85 backdrop-blur-xl border border-white/60 shadow-[0_20px_60px_-24px_oklch(0.5_0.05_330/0.45)] p-5 sm:p-7">
              {(mode === "signin" || mode === "signup" || mode === "signup_result") && (
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-foreground/5 mb-6">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className={cn(
                        "h-10 rounded-full text-[13.5px] font-medium tracking-tight transition",
                        mode === "signin"
                          ? "bg-background text-foreground shadow-[0_4px_12px_-6px_oklch(0.2_0.02_60/0.25)]"
                          : "text-muted-foreground hover:text-foreground/80",
                      )}
                      aria-pressed={mode === "signin"}
                    >
                      Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className={cn(
                        "h-10 rounded-full text-[13.5px] font-medium tracking-tight transition",
                        mode === "signup" || mode === "signup_result"
                          ? "bg-background text-foreground shadow-[0_4px_12px_-6px_oklch(0.2_0.02_60/0.25)]"
                          : "text-muted-foreground hover:text-foreground/80",
                      )}
                      aria-pressed={mode === "signup"}
                    >
                      Buat akun
                    </button>
                  </div>
              )}

              <div className="hidden lg:block mb-5 space-y-1">
                <h1 className="text-[24px] font-semibold tracking-tight">
                  {mode === "signin"
                    ? "Masuk"
                    : mode === "signup"
                    ? "Buat akunmu"
                    : mode === "signup_result"
                    ? "Periksa kotak masukmu"
                    : mode === "verify" || mode === "reset_otp"
                    ? "Periksa surelmu"
                    : mode === "forgot"
                    ? "Pulihkan kata sandimu"
                    : "Tetapkan kata sandi baru"}
                </h1>
                <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                  {mode === "signin"
                    ? "Gunakan surel dan kata sandimu untuk melanjutkan."
                    : mode === "signup"
                    ? "Cukup nama, surel, dan kata sandi."
                    : mode === "signup_result"
                    ? "Demi privasimu, kami tidak mengungkap apakah sebuah akun sudah terdaftar."
                    : mode === "verify"
                    ? "Masukkan kode 6 digit yang kami kirimkan."
                    : mode === "forgot"
                    ? "Masukkan surelmu untuk menerima kode pemulihan kata sandi."
                    : mode === "reset_otp"
                    ? "Masukkan kode pemulihan 6 digit yang dikirim ke surelmu."
                    : "Masukkan dan konfirmasi kata sandi barumu di bawah ini."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "signup_result" && (
                  <div
                    role="status"
                    className="rounded-2xl border border-foreground/10 bg-foreground/[0.035] p-4 space-y-2"
                  >
                    <p className="text-[14px] font-medium tracking-tight text-foreground">
                      Periksa surelmu
                    </p>
                    <p className="text-[13px] leading-relaxed text-muted-foreground">
                      Bila surel ini memerlukan verifikasi, kami telah mengirim kode 6 digit.
                      Bila kamu sudah punya akun, masuk saja dengan kata sandi yang ada.
                    </p>
                  </div>
                )}

                {mode === "signup" && (
                  <Field
                    id="name"
                    label="Nama"
                    icon={<User className="size-[16px]" />}
                  >
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ada Lovelace"
                      autoComplete="name"
                      required
                      className="w-full bg-transparent outline-none text-[15px] tracking-tight placeholder:text-muted-foreground/60"
                    />
                  </Field>
                )}

                {(mode === "signin" || mode === "signup" || mode === "forgot") && (
                    <Field id="email" label="Surel" icon={<Mail className="size-[16px]" />}>
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="kamu@domain.com"
                        autoComplete="email"
                        required
                        className="w-full bg-transparent outline-none text-[15px] tracking-tight placeholder:text-muted-foreground/60"
                      />
                    </Field>
                )}

                {(mode === "signin" || mode === "signup") && (
                    <div>
                      <Field
                        id="password"
                        label="Kata sandi"
                        icon={<Lock className="size-[16px]" />}
                        rightSlot={
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                            className="text-muted-foreground hover:text-foreground/80 transition p-1 -mr-1"
                          >
                            {showPassword ? (
                              <EyeOff className="size-[16px]" />
                            ) : (
                              <Eye className="size-[16px]" />
                            )}
                          </button>
                        }
                      >
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === "signup" ? "Minimal 8 karakter, 1 huruf besar, 1 angka" : "••••••••"}
                          autoComplete={mode === "signup" ? "new-password" : "current-password"}
                          required
                          minLength={4}
                          className="w-full bg-transparent outline-none text-[15px] tracking-tight placeholder:text-muted-foreground/60"
                        />
                      </Field>
                      {mode === "signin" && (
                        <div className="flex justify-end pt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setMode("forgot")
                              setError(null)
                              setSuccessMsg(null)
                            }}
                            className="text-[12.5px] text-muted-foreground hover:text-foreground font-medium transition"
                          >
                            Lupa kata sandi?
                          </button>
                        </div>
                      )}
                    </div>
                )}

                {(mode === "verify" || mode === "reset_otp") && (
                    <Field
                      id="otp"
                      label="Kode 6 digit"
                      icon={<ShieldCheck className="size-[16px]" />}
                    >
                      <input
                        id="otp"
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="123456"
                        required
                        minLength={6}
                        maxLength={6}
                        className="w-full bg-transparent outline-none text-[18px] tracking-[0.2em] font-medium placeholder:text-muted-foreground/60"
                      />
                    </Field>
                )}

                {mode === "reset_password" && (
                    <>
                      <Field
                        id="newPassword"
                        label="Kata sandi baru"
                        icon={<Lock className="size-[16px]" />}
                      >
                        <input
                          id="newPassword"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimal 8 karakter, 1 huruf besar, 1 angka"
                          required
                          minLength={8}
                          className="w-full bg-transparent outline-none text-[15px] tracking-tight placeholder:text-muted-foreground/60"
                        />
                      </Field>

                      <Field
                        id="confirmPassword"
                        label="Konfirmasi kata sandi baru"
                        icon={<Lock className="size-[16px]" />}
                      >
                        <input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Masukkan ulang kata sandi baru"
                          required
                          minLength={8}
                          className="w-full bg-transparent outline-none text-[15px] tracking-tight placeholder:text-muted-foreground/60"
                        />
                      </Field>
                    </>
                )}

                {error && (
                  <p
                    role="alert"
                    className="text-[13px] text-[oklch(0.55_0.18_25)] tracking-tight px-1"
                  >
                    {error}
                  </p>
                )}
                
                {successMsg && (
                  <p
                    role="alert"
                    className="text-[13px] text-green-500 tracking-tight px-1"
                  >
                    {successMsg}
                  </p>
                )}

                <div className="pt-2 flex flex-col gap-3">
                  {mode === "signup_result" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMode("verify")
                          setError(null)
                          setSuccessMsg("Masukkan kode 6 digit dari surelmu.")
                          savePendingVerify(email.trim(), "verify")
                        }}
                        className="w-full h-13 sm:h-14 rounded-full bg-foreground text-background font-medium tracking-tight transition flex items-center justify-center gap-2 shadow-[0_14px_30px_-12px_oklch(0.2_0.02_60/0.5)] active:scale-[0.99] hover:bg-foreground/90"
                      >
                        Masukkan kode verifikasi
                        <ArrowRight className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          clearPendingVerify()
                          setMode("signin")
                          setPassword("")
                          setError(null)
                          setSuccessMsg("Masuk dengan akunmu yang sudah ada.")
                        }}
                        className="w-full h-11 sm:h-12 rounded-full border border-foreground/15 text-foreground font-medium tracking-tight hover:bg-foreground/5 transition"
                      >
                        Masuk saja
                      </button>
                    </>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className={cn(
                        "w-full h-13 sm:h-14 rounded-full font-medium tracking-tight transition flex items-center justify-center gap-2",
                        "shadow-[0_14px_30px_-12px_oklch(0.2_0.02_60/0.5)]",
                        submitting
                          ? "bg-foreground/40 text-background/80 cursor-not-allowed"
                          : "bg-foreground text-background active:scale-[0.99] hover:bg-foreground/90",
                      )}
                    >
                      {submitting ? (
                        <span className="flex items-center gap-2">
                          <span
                            className="size-4 rounded-full border-2 border-background/30 border-t-background animate-spin"
                            aria-hidden
                          />
                          {mode === "signin"
                            ? "Sedang masuk…"
                            : mode === "signup"
                            ? "Membuat akun…"
                            : mode === "verify"
                            ? "Memverifikasi…"
                            : mode === "forgot"
                            ? "Mengirim kode pemulihan…"
                            : mode === "reset_otp"
                            ? "Memverifikasi kode pemulihan…"
                            : "Mengubah kata sandi…"}
                        </span>
                      ) : (
                        <>
                          {mode === "signin"
                            ? "Masuk"
                            : mode === "signup"
                            ? "Buat akun"
                            : mode === "verify"
                            ? "Verifikasi kode"
                            : mode === "forgot"
                            ? "Kirim kode pemulihan"
                            : mode === "reset_otp"
                            ? "Verifikasi kode pemulihan"
                            : "Ubah kata sandi"}
                          <ArrowRight className="size-4" />
                        </>
                      )}
                    </button>
                  )}

                  {mode === "signin" && (
                    <>
                      <div className="flex items-center gap-3" aria-hidden>
                        <span className="h-px flex-1 bg-foreground/10" />
                        <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                          Akses juri
                        </span>
                        <span className="h-px flex-1 bg-foreground/10" />
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleDemoLogin}
                        className={cn(
                          "w-full h-11 sm:h-12 rounded-full font-medium tracking-tight transition",
                          "border border-foreground/15 text-foreground hover:bg-foreground/5 active:scale-[0.99]",
                          submitting && "opacity-50 cursor-not-allowed",
                        )}
                      >
                        Masuk sebagai juri demo
                      </button>
                      <p className="text-center text-[11.5px] leading-relaxed text-muted-foreground">
                        Membuat ruang kerja sementara yang terisolasi. Tanpa kata sandi.
                      </p>
                    </>
                  )}

                  {(mode === "verify" || mode === "reset_otp") && (
                      <button
                        type="button"
                        disabled={resending || submitting || cooldown > 0}
                        onClick={handleResendOtp}
                        className={cn(
                          "w-full h-11 sm:h-12 rounded-full font-medium tracking-tight transition flex items-center justify-center gap-2",
                          "border border-foreground/10 text-foreground hover:bg-foreground/5 active:scale-[0.99]",
                          (resending || submitting || cooldown > 0) && "opacity-50 cursor-not-allowed",
                        )}
                      >
                        {resending ? (
                          <span className="flex items-center gap-2">
                            <span
                              className="size-4 rounded-full border-2 border-foreground/30 border-t-foreground animate-spin"
                              aria-hidden
                            />
                            Mengirim ulang kode…
                          </span>
                        ) : cooldown > 0 ? (
                          `Kirim ulang kode dalam ${cooldown}d`
                        ) : (
                          "Kirim ulang kode"
                        )}
                      </button>
                  )}
                </div>
              </form>

              <p className="mt-5 text-center text-[12.5px] text-muted-foreground tracking-tight">
                {mode === "signin" && (
                  <>
                    {"Belum punya akun? "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className="text-foreground font-medium hover:underline underline-offset-4"
                    >
                      Buat sekarang
                    </button>
                  </>
                )}

                {mode === "signup" && (
                  <>
                    {"Sudah punya akun? "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className="text-foreground font-medium hover:underline underline-offset-4"
                    >
                      Masuk
                    </button>
                  </>
                )}

                {mode === "signup_result" && (
                  <>Gunakan salah satu pilihan di atas untuk melanjutkan.</>
                )}

                {mode === "forgot" && (
                  <>
                    {"Sudah ingat kata sandimu? "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className="text-foreground font-medium hover:underline underline-offset-4"
                    >
                      Masuk
                    </button>
                  </>
                )}

                {mode === "reset_otp" && (
                  <>
                    {"Wrong email? "}
                    <button
                      type="button"
                      onClick={() => {
                        clearPendingVerify()
                        setMode("forgot")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className="text-foreground font-medium hover:underline underline-offset-4"
                    >
                      Kembali ke lupa kata sandi
                    </button>
                  </>
                )}

                {mode === "reset_password" && (
                  <>
                    {"Ingin masuk saja? "}
                    <button
                      type="button"
                      onClick={() => {
                        clearPendingVerify()
                        setMode("signin")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className="text-foreground font-medium hover:underline underline-offset-4"
                    >
                      Masuk
                    </button>
                  </>
                )}

                {mode === "verify" && (
                  <>
                    {"Wrong email? "}
                    <button
                      type="button"
                      onClick={() => {
                        clearPendingVerify()
                        setMode("signup")
                        setError(null)
                        setSuccessMsg(null)
                      }}
                      className="text-foreground font-medium hover:underline underline-offset-4"
                    >
                      Kembali ke pendaftaran
                    </button>
                  </>
                )}
              </p>
            </div>

            <p className="mt-5 text-center text-[11.5px] text-muted-foreground tracking-wide px-4">
              Dengan melanjutkan, kamu menyetujui Ketentuan Layanan kami dan telah
              membaca{" "}
              <Link
                href="/security"
                className="text-foreground/80 font-medium hover:underline underline-offset-4"
              >
                Keamanan &amp; Privasi
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </PhoneShell>
  )
}

function Field({
  id,
  label,
  icon,
  rightSlot,
  children,
}: {
  id: string
  label: string
  icon: React.ReactNode
  rightSlot?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-[12px] uppercase tracking-[0.14em] text-muted-foreground px-1"
      >
        {label}
      </label>
      <div className="flex items-center gap-3 px-4 h-13 sm:h-14 rounded-2xl bg-background/70 border border-white/70 shadow-[inset_0_1px_0_oklch(1_0_0/0.6)] focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-foreground/10 transition">
        <span className="text-muted-foreground shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">{children}</div>
        {rightSlot}
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  )
}

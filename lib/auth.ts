"use client"

const API_URL = "/api/backend/auth"

export interface AuthUser {
  id: string
  email: string
  name: string
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isBcryptCompatible(password: string): boolean {
  return new TextEncoder().encode(password).length <= 72
}

function notifyAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-change"))
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (typeof window === "undefined") return null
  try {
    const res = await fetch(`${API_URL}/me`, {
      credentials: "same-origin",
      cache: "no-store",
    })
    if (!res.ok) return null
    return (await res.json()) as AuthUser
  } catch {
    return null
  }
}

function extractError(res: Response, fallback: string): string {
  if (res.status === 429) {
    return "Terlalu banyak percobaan. Mohon tunggu sebelum mencoba lagi."
  }
  if (res.status === 422) return "Periksa kembali isian yang dikirim."
  return fallback
}

export async function signIn(
  email: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  if (!isValidEmail(email)) return { ok: false, error: "Masukkan alamat surel yang valid." }
  if (password.length < 4) return { ok: false, error: "Kata sandi terlalu pendek." }
  if (!isBcryptCompatible(password)) return { ok: false, error: "Kata sandi terlalu panjang." }

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    })
    const data = await res.json()
    if (!res.ok) {
        return { ok: false, error: extractError(res, "Surel atau kata sandi salah.") }
    }

    notifyAuthChange()
    return { ok: true, user: data.user }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function signUp(
  name: string,
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!name.trim()) return { ok: false, error: "Masukkan namamu." }
  if (name.trim().length > 100) return { ok: false, error: "Nama maksimal 100 karakter." }
  if (!isValidEmail(email)) return { ok: false, error: "Masukkan alamat surel yang valid." }
  if (password.length < 8) return { ok: false, error: "Kata sandi minimal 8 karakter." }
  if (!/[A-Z]/.test(password)) return { ok: false, error: "Kata sandi harus memuat minimal satu huruf besar." }
  if (!/\d/.test(password)) return { ok: false, error: "Kata sandi harus memuat minimal satu angka." }
  if (!isBcryptCompatible(password)) return { ok: false, error: "Kata sandi terlalu panjang." }

  try {
    const res = await fetch(`${API_URL}/register`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    })
    if (!res.ok) {
        return { ok: false, error: extractError(res, "Akun gagal dibuat.") }
    }
    
    return { ok: true }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function verifyOtp(
  email: string,
  otpCode: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    if (!/^\d{6}$/.test(otpCode)) {
      return { ok: false, error: "Masukkan kode verifikasi 6 digit." }
    }
    const res = await fetch(`${API_URL}/verify-otp`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp_code: otpCode })
    })
    const data = await res.json()
    if (!res.ok) {
        return { ok: false, error: extractError(res, "Kode verifikasi salah atau sudah kedaluwarsa.") }
    }

    notifyAuthChange()
    return { ok: true, user: data.user }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function resendOtp(
  email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_URL}/resend-otp`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    })
    if (!res.ok) {
        return { ok: false, error: extractError(res, "Kode verifikasi gagal dikirim ulang.") }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function requestPasswordReset(
  email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isValidEmail(email)) return { ok: false, error: "Masukkan alamat surel yang valid." }
  try {
    const res = await fetch(`${API_URL}/forgot-password`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    })
    if (!res.ok) {
      return { ok: false, error: extractError(res, "Pemulihan kata sandi gagal dimulai.") }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function verifyResetPasswordCode(
  email: string,
  otpCode: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!/^\d{6}$/.test(otpCode)) {
    return { ok: false, error: "Masukkan kode pemulihan 6 digit." }
  }
  try {
    const res = await fetch(`${API_URL}/verify-reset-otp`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp_code: otpCode })
    })
    if (!res.ok) {
      return { ok: false, error: extractError(res, "Kode pemulihan salah atau sudah kedaluwarsa.") }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function confirmPasswordReset(
  email: string,
  otpCode: string,
  newPassword: string,
): Promise<{ ok: true; detail: string } | { ok: false; error: string }> {
  if (newPassword.length < 8) return { ok: false, error: "Kata sandi minimal 8 karakter." }
  if (!/[A-Z]/.test(newPassword)) return { ok: false, error: "Kata sandi harus memuat minimal satu huruf besar." }
  if (!/\d/.test(newPassword)) return { ok: false, error: "Kata sandi harus memuat minimal satu angka." }
  if (!isBcryptCompatible(newPassword)) return { ok: false, error: "Kata sandi terlalu panjang." }
  if (!/^\d{6}$/.test(otpCode)) return { ok: false, error: "Masukkan kode pemulihan 6 digit." }

  try {
    const res = await fetch(`${API_URL}/reset-password`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp_code: otpCode, new_password: newPassword })
    })
    const data = await res.json()
    if (!res.ok) {
      return { ok: false, error: extractError(res, "Kata sandi gagal diubah.") }
    }
    return { ok: true, detail: data.detail || "Kata sandi berhasil diubah." }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

export async function signOut(): Promise<boolean> {
  if (typeof window === "undefined") return false

  try {
    const res = await fetch(`${API_URL}/logout`, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    })
    if (!res.ok) return false
    notifyAuthChange()
    return true
  } catch {
    return false
  }
}

export async function signInDemo(): Promise<
  { ok: true; user: AuthUser } | { ok: false; error: string }
> {
  try {
    const res = await fetch(`${API_URL}/demo`, {
      method: "POST",
      credentials: "same-origin",
    })
    const data = await res.json()
    if (!res.ok) {
      return {
        ok: false,
        error: extractError(res, "Akses demo sedang tidak tersedia."),
      }
    }

    notifyAuthChange()
    return { ok: true, user: data.user }
  } catch {
    return { ok: false, error: "Gangguan jaringan" }
  }
}

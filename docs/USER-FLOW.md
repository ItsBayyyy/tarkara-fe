# Alur Pengguna & Arsitektur Tarkara

Dokumen ini menjelaskan perjalanan pengguna dari halaman depan hingga laporan hasil belajar, beserta titik-titik tempat keputusan keamanan diambil.

## 1. Alur Utama

```mermaid
flowchart TD
    A["/ — Landing"] --> B{Sudah masuk?}
    B -- Belum --> C["/login"]
    B -- Sudah --> D["/setup"]

    C --> C1[Registrasi + OTP]
    C --> C2[Login]
    C --> C3[Lupa kata sandi]
    C --> C4["Continue as demo judge"]
    C1 --> D
    C2 --> D
    C3 --> C2
    C4 --> D

    D --> D1[Pilih topik]
    D1 --> D2[Pilih 1 dari 5 persona]
    D2 --> E["/session — percakapan suara"]

    E --> E1[Rekam giliran bicara]
    E1 --> E2[Transkripsi Whisper]
    E2 --> E3[Student Agent menjawab via SSE]
    E3 --> E4[Balasan diputar dengan Edge TTS]
    E4 --> E1
    E4 --> F["/processing"]

    F --> F1[Professor Agent mengevaluasi]
    F1 --> G["/result — skor & masukan"]
    G --> H["/reports — riwayat sesi"]
    H --> D

    A --> S["/security — dokumentasi keamanan"]
```

## 2. Alur Autentikasi

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant N as Next.js BFF
    participant A as FastAPI

    U->>N: POST /api/backend/auth/login
    N->>N: Periksa same-origin
    N->>A: Teruskan kredensial
    A->>A: Batasi laju per IP asli
    A-->>N: JWT berumur pendek
    N->>N: Buang token dari body respons
    N-->>U: Set-Cookie HttpOnly; SameSite=Strict
    Note over U: Peramban tidak pernah melihat token

    U->>N: GET /api/backend/sessions
    N->>N: Baca cookie di sisi server
    N->>A: Authorization: Bearer <token>
    A->>A: Verifikasi token + kepemilikan sesi
    A-->>N: Data sesi
    N-->>U: Data sesi
```

Poin penting: **peramban tidak pernah memegang token, dan tidak pernah menghubungi API secara langsung.** Frontend hanya berbicara dengan origin-nya sendiri (`/api/backend/*`), sehingga sebuah skrip berbahaya yang berhasil berjalan di halaman tetap tidak dapat membaca kredensial maupun mengalamatkan API secara langsung.

## 3. Satu Giliran Bicara

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant F as Frontend
    participant A as FastAPI
    participant G as Groq

    U->>F: Tekan tombol rekam
    F->>F: MediaRecorder merekam audio
    F->>F: Kunci input mikrofon
    F->>A: POST /voice/transcribe
    A->>A: Validasi MIME & ukuran audio
    A->>G: Whisper
    G-->>A: Teks
    A-->>F: Transkrip

    F->>A: POST /sessions/{id}/message
    A->>A: Tolak bila ada giliran paralel
    A->>A: Validasi persona dari allowlist server
    A->>G: llama-3.1-8b-instant
    G-->>A: Aliran token
    A-->>F: Server-Sent Events
    F->>A: POST /voice/speak
    A-->>F: audio/mpeg
    F->>U: Putar balasan, buka kunci mikrofon
```

Mikrofon dikunci selama Tarkara memproses giliran aktif. Tanpa kunci ini, pengguna dapat memicu beberapa permintaan sekaligus yang saling berlomba merusak satu percakapan — dan menghabiskan kuota tanpa perlu.

## 4. Peta Rute dan Perlindungannya

| Rute | Akses | Perlindungan |
| :---- | :---- | :---- |
| `/` | Publik | CSP dengan nonce, `frame-ancestors 'none'` |
| `/security` | Publik | Sama seperti di atas |
| `/login` | Publik | Batas laju, OTP ber-*pepper*, pemulihan sandi 2 langkah |
| `/setup` | Wajib masuk | *Auth guard*; persona divalidasi ulang di server |
| `/session` | Wajib masuk | Kepemilikan sesi diperiksa server; penolakan giliran paralel |
| `/processing` | Wajib masuk | *Auth guard* |
| `/result` | Wajib masuk | Kepemilikan sesi diperiksa server |
| `/reports` | Wajib masuk | Kueri dibatasi pada pengguna pemilik |

*Auth guard* di frontend hanya untuk kenyamanan pengguna, **bukan** mekanisme otorisasi. Setiap sumber daya privat tetap diverifikasi ulang oleh FastAPI. Perlindungan yang hanya menyembunyikan tombol bukanlah perlindungan.

## 5. Ketahanan Saat Gangguan

```mermaid
flowchart LR
    W[Permintaan tulis] --> P{PostgreSQL sehat?}
    P -- Ya --> OK[Tulis ke PostgreSQL]
    P -- Tidak --> R[Coba ulang: exponential backoff]
    R -- Berhasil --> OK
    R -- Gagal --> K{Kunci enkripsi ada?}
    K -- Ya --> ENC[Enkripsi Fernet lalu tulis ke SQLite]
    K -- Tidak --> STOP[Fallback dinonaktifkan: fail-closed]
    ENC --> AGG[Agregasi UNION saat membaca riwayat]
    OK --> AGG
```

Bila kunci enkripsi tidak dikonfigurasi, jalur *fallback* mematikan dirinya sendiri alih-alih menulis transkrip dalam bentuk terbaca. Menjaga layanan tetap hidup dengan cara menuliskan data pribadi tanpa enkripsi bukanlah ketahanan, melainkan kebocoran yang tertunda.

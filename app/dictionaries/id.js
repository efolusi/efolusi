import * as legal from './legal-id.js';
import { careersApply } from './careers-apply-id.js';
import { careersClosed } from './careers-closed-id.js';

import { OPENINGS } from '../lib/careers.mjs';

// The careers title and lede count the openings, as the home card and the contact FAQ do (site.mjs).
const ROLES = OPENINGS.length;

const id = {
  htmlLang: 'id',
  ogLocale: 'id_ID',

  notFound: {
    meta: 'Halaman tidak ditemukan · Efolusi',
    code: 'Error 404',
    titleA: 'Halaman ini',
    titleEm: 'tidak',
    titleB: 'ditemukan',
    body: 'Tautannya mungkin sudah lama, atau halamannya sudah pindah. Semua yang kami bangun tetap bisa Anda temukan dari beranda.',
    home: 'Kembali ke beranda',
    products: 'Lihat semua produk'
  },

  newsletterConfirmed: {
    meta: {
      title: 'Langganan dikonfirmasi · Efolusi',
      description: 'Alamat email sudah dikonfirmasi. Kabar dari Efolusi akan dikirim ke alamat ini.'
    },
    heroA: 'Langganan',
    heroEm: 'berhasil',
    heroB: '',
    lede: 'Terima kasih sudah mengonfirmasi. Kami menulis beberapa kali setahun, dan setiap email memuat tautan untuk berhenti berlangganan.',
    home: 'Kembali ke beranda'
  },


  careers: {
    meta: {
      title: `Karier di Efolusi: ${ROLES} lowongan dari desain sampai keamanan`,
      description:
        'Enam lowongan jarak jauh dan penuh waktu di perusahaan perangkat lunak dari Indonesia, dari design system sampai keamanan. Cara kami bekerja, isi setiap lowongan, dan cara melamar.'
    },
    heroA: 'Peduli pada cara perangkat lunak dibangun?',
    heroEm: 'Mari bicara',
    lede: `Kami suka orang yang membangun hal berguna. Kami mencari ${ROLES} orang, satu untuk setiap lapisan teknologi kami. Orang yang cocok jarang pas persis dengan teks lowongan, jadi ceritakan apa yang Anda bangun.`,
    seeOpenings: 'Lihat lowongan',
    howTitle: 'Cara kami bekerja',
    howBody: 'Yang berlaku untuk setiap produk yang kami bangun.',
    howItems: [
      ['users', 'Tim kami menjalankan semuanya, dari kode sampai server'],
      ['cpu', 'Agen AI menjadi bagian dari cara kami bekerja'],
      ['git-pull-request', 'Setiap perubahan dibaca pembaca kedua sebelum digabungkan'],
      ['badge-check', 'Rilis hanya keluar setelah lolos gerbang uji dan pemeriksaan'],
      ['file-text', 'Bekerja secara tertulis: rencana, pull request, dan catatan, dalam bahasa Inggris'],
      ['globe', 'Kami di Indonesia dan bekerja daring.']
    ],
    rolesTitle: 'Lowongan, dari lapisan teratas sampai terbawah',
    rolesBody: 'Setiap posisi memegang satu lapisan, dari yang dilihat orang sampai cara kami menjaganya tetap aman.',
    readOpening: 'Baca lowongan',
    remote: 'Jarak jauh, untuk Anda yang tinggal di Indonesia',
    fullTime: 'Penuh waktu',
    posted: 'Dibuka',
    reachOut: 'Sapa kami',
    askTitle: 'Yang bisa Anda ceritakan',
    askItems: [
      ['code', 'Apa yang sudah Anda bangun'],
      ['rocket', 'Apa yang ingin Anda bangun berikutnya'],
      ['github', 'Tempat kami bisa melihatnya: portofolio atau repo, dengan CV singkat']
    ],
    doTitle: 'Yang Anda kerjakan di sini',
    knowTitle: 'Yang wajib Anda kuasai',
    applyTitle: 'Cara melamar',
    applyBody: 'Masuk dengan Efolusi ID Anda, ceritakan apa yang sudah Anda bangun dan tempat kami bisa melihatnya, lalu lampirkan CV singkat dalam bentuk PDF.',
    commonMust: 'Untuk semua lowongan: Anda bisa membaca dan menulis dalam bahasa Inggris untuk keperluan kerja.',
    goodTitle: 'Nilai tambah',
    goodNote: 'Anda tidak perlu menguasai semua poin nilai tambah.',
    proofNote: 'Banyak karya bagus tidak publik. Tautan maupun penjelasan singkat tentang apa yang Anda kerjakan dihitung sebagai bukti.',
    allOpenings: 'Semua lowongan',
    openings: {
      'product-designer': {
        title: 'Desainer produk, design system',
        layer: 'Produk dan desain',
        line: 'Menjaga satu set token desain untuk web dan native, lalu mendesain komponen dan halaman dari token itu.',
        does: [
          'Menjaga Design Tokens sebagai satu sumber warna, tipografi, jarak, dan gerak untuk web dan native.',
          'Mendesain komponen di Meridian (web) dan Glamor (Mac, iPhone, iPad) dari token itu, di setiap keadaan, terang dan gelap.',
          'Mendesain halaman produk dan layar aplikasi Komando, Cops, Zoyya, dan produk lain.',
          'Memeriksa kontras dan aksesibilitas sebelum komponen dirilis.'
        ],
        knows: [
          'Design system: tunjukkan komponen yang Anda desain dari token, dengan semua keadaan, dalam mode terang dan gelap.',
          'HTML dan CSS yang cukup untuk membaca dan meninjau kode komponen.',
          'Human Interface Guidelines Apple: tunjukkan layar Mac, iPhone, atau iPad yang Anda desain.',
          'Aksesibilitas: aturan kontras, fokus, dan keyboard yang Anda terapkan di karya Anda.',
          'Teks antarmuka: label, pesan error, dan tampilan kosong yang Anda tulis.'
        ],
        good: [
          'Teks antarmuka dalam bahasa Indonesia.',
          'Alur token dari file desain ke kode.'
        ]
      },
      'front-end-engineer': {
        title: 'Engineer front-end, web',
        layer: 'Front-end web',
        line: 'Membangun efolusi.com, situs produk, dan aplikasi web Efolusi SSO serta Efolusi Pay.',
        does: [
          'Membangun efolusi.com, situs produk, dan aplikasi web Efolusi SSO serta Efolusi Pay.',
          'Menjalankannya di Cloudflare Workers lewat OpenNext.',
          'Menjaga halaman tetap cepat, aksesibel, dan dalam dua bahasa.',
          'Menulis uji yang berjalan di CI sebelum deploy.'
        ],
        knows: [
          'React dan Next.js di produksi: situs atau aplikasi yang Anda bangun, dengan tautannya.',
          'TypeScript atau JavaScript modern, dalam kode yang bisa kami baca.',
          'Uji yang Anda tulis dan berjalan di CI sebelum deploy.',
          'Halaman yang aksesibel: keyboard, fokus, kontras, gerak yang dikurangi.',
          'Membangun dengan design system, bukan CSS sekali pakai.'
        ],
        good: [
          'Cloudflare Workers atau runtime edge lain.',
          'Situs dalam lebih dari satu bahasa, termasuk bahasa Indonesia.',
          'Vitest.'
        ]
      },
      'apple-platform-engineer': {
        title: 'Engineer platform Apple (Swift, SwiftUI)',
        layer: 'Aplikasi native',
        line: 'Membangun aplikasi Mac, iPhone, dan iPad, serta Glamor, design system native yang dipakai bersama.',
        does: [
          'Membangun aplikasi Mac, iPhone, dan iPad untuk Komando dan produk lain.',
          'Membangun dan menjaga Glamor, design system native yang dipakai bersama aplikasi itu.',
          'Membuat setiap aplikasi berjalan dalam bahasa Inggris dan Indonesia, dengan VoiceOver dan Dynamic Type.',
          'Merilis build yang ditandatangani dan dinotarisasi.'
        ],
        knows: [
          'Swift dan SwiftUI di aplikasi yang sudah rilis, dengan tautannya.',
          'Uji yang Anda tulis untuk tampilan dan logika.',
          'VoiceOver dan Dynamic Type di layar buatan Anda.',
          'Aplikasi Mac yang pernah Anda kerjakan, tidak hanya iPhone.'
        ],
        good: [
          'AppKit, untuk kontrol yang tidak bisa digambar SwiftUI.',
          'Paket Swift yang Anda rawat.',
          'String catalog dan aplikasi dalam lebih dari satu bahasa, termasuk bahasa Indonesia.',
          'Aplikasi Mac yang pernah Anda tanda tangani dan notarisasi.',
          'Uji snapshot.'
        ]
      },
      'go-engineer': {
        title: 'Engineer Go, command line',
        layer: 'Command line dan back-end',
        line: 'Membangun Komando, Cops, dan Zoyya: command line open source yang ditulis dalam Go.',
        does: [
          'Membangun Komando, Cops, dan Zoyya: command line open source yang ditulis dalam Go.',
          'Menulis uji lebih dulu, termasuk uji ujung ke ujung terhadap layanan sungguhan.',
          'Memastikan setiap rilis ditandatangani, dinotarisasi untuk macOS, dan disertai atestasi build.',
          'Membaca dan menjawab issue dan pull request dari orang di luar perusahaan.'
        ],
        knows: [
          'Go di produksi, dengan uji yang Anda tulis.',
          'Command line yang Anda bangun: flag, kode keluar, dan pesan error yang bisa ditindaklanjuti.',
          'Uji tabel dan uji yang berjalan terhadap layanan sungguhan.'
        ],
        good: [
          'Kerja open source: issue atau pull request yang Anda jawab atau gabungkan.',
          'Uji mutasi.',
          'SSH, SDK cloud, atau protokol database dan antrean.',
          'Alur rilis GitHub Actions dengan tanda tangan dan atestasi build.'
        ]
      },
      'cloud-engineer': {
        title: 'Engineer cloud dan infrastruktur',
        layer: 'Cloud dan infrastruktur',
        line: 'Menjalankan layanan di balik Efolusi SSO dan Efolusi Pay, serta menjaga deploy dan rollback tetap aman.',
        does: [
          'Menjalankan layanan di balik Efolusi SSO dan Efolusi Pay di server kami sendiri, dengan PostgreSQL.',
          'Menjaga deploy, migrasi database, dan rollback tetap aman dan bisa diulang.',
          'Mengurus Cloudflare: Workers, domain kustom, Turnstile, batas laju, dan header keamanan.',
          'Menjaga CI tetap lulus di runner self-hosted.'
        ],
        knows: [
          'Server Linux yang Anda jalankan: layanan, cron, log, Docker Compose.',
          'PostgreSQL di produksi: migrasi, role, backup, dan backup yang pernah Anda restore sendiri.',
          'Layanan back-end dalam TypeScript atau bahasa bertipe lain, di produksi.',
          'Alur deploy dengan migrasi database dan rollback.'
        ],
        good: [
          'Hono, Fastify, Drizzle.',
          'Cloudflare Workers dan Wrangler.',
          'Runner CI self-hosted.',
          'Autentikasi dan sesi (OAuth, OpenID Connect).'
        ]
      },
      'security-engineer': {
        title: 'Engineer keamanan (deteksi dan pemindaian)',
        layer: 'Keamanan',
        line: 'Membangun Cops dan Zoyya, menulis aturan deteksi, dan meninjau setiap produk sebelum rilis.',
        does: [
          'Membangun Cops (pemindai keamanan) dan Zoyya, yang mengawasi host Linux dengan sensor eBPF.',
          'Menulis aturan deteksi dan mengujinya dengan kasus nyata.',
          'Meninjau keamanan setiap produk Efolusi sebelum rilis.',
          'Menangani laporan dari peneliti luar secara tertutup.'
        ],
        knows: [
          'Go yang Anda tulis, dengan uji.',
          'Aturan deteksi atau pemindai yang Anda tulis (Semgrep, Gitleaks, Nuclei, Rego, atau sejenisnya), dengan kasus yang mengujinya.',
          'Keamanan rantai pasok: dependensi dengan versi terkunci, rilis yang ditandatangani, atestasi build.',
          'Temuan keamanan web yang Anda laporkan atau perbaiki (XSS, injeksi, CSP, dan sejenisnya).'
        ],
        good: [
          'Pengungkapan bertanggung jawab: temuan yang Anda rahasiakan sampai diperbaiki.',
          'eBPF dan C di Linux.',
          'Header keamanan dan pemeriksaan bot di Cloudflare.'
        ]
      }
    },
    closerA: 'Punya karya yang',
    closerEm: 'layak ditunjukkan',
    closerB: '?',
    closerBody: 'Tulis kepada kami. Kalau Anda peduli pada perangkat lunak yang berguna dan bisa menunjukkan sesuatu yang Anda buat, kami ingin mendengarnya.',
    closerCta: 'Sapa kami'
  },

  token: {
    meta: {
      title: 'Token $EFO: alamat kontrak dan fakta on-chain · Efolusi',
      description:
        '$EFO adalah token Efolusi di BNB Smart Chain yang diperdagangkan di Uniswap. Alamat kontrak resmi, fakta on-chain, tautan trading, dan catatan keamanan.'
    },
    heroA: 'token milik',
    heroEm: 'Efolusi',
    heroB: '',
    lede: 'EFO adalah token milik Efolusi sendiri, live di BNB Smart Chain. Halaman ini rumah resminya: alamat kontrak, fakta on-chain, dan tiap pengumuman yang kami buat soal token.',
    tradable: 'Bisa ditradingkan di Uniswap v4',
    bep20: 'BEP-20',
    addrTitleA: 'Satu alamat.',
    addrTitleEm: 'Jangan sampai salah',
    addrTitleB: '',
    addrLede: 'Ini satu-satunya alamat kontrak $EFO yang resmi. Apa pun selain ini yang mengaku EFO, bukan milik kami. Periksa di sini dulu.',
    facts: [
      ['Alamat kontrak', '0xb61a09e93b4f14585e9afbac3adaea626f25fb07'],
      ['Nama token', 'EFOLUSI'],
      ['Simbol', 'EFO'],
      ['Jaringan', 'BNB Smart Chain (BEP-20)'],
      ['Desimal', '18'],
      ['Total pasokan', '100.000.000.000 EFO'],
      ['Pool', 'EFO/USDT di Uniswap v4']
    ],
    readNote: 'Dibaca dari kontrak pada 22 Juli 2026.',
    viewBscscan: 'Lihat di BscScan',
    poolTitleA: 'Satu pool,',
    poolTitleEm: 'ditautkan dari sini',
    poolTitleB: '',
    poolLede: 'Harga dan likuiditas bergerak sepanjang hari, jadi kami arahkan Anda ke sumber yang real-time, bukan chart bohongan.',
    trade: {
      swapTitle: 'Swap di Uniswap',
      swapDesc: 'Lakukan swap EFO dengan Uniswap di jaringan BNB Chain',
      chartTitle: 'Chart live di GeckoTerminal',
      chartDesc: 'Harga, likuiditas, dan transaksi pool EFO/USDT',
      contractTitle: 'Kontrak di BscScan',
      contractDesc: 'Holder, transfer, dan source terverifikasi'
    },
    nomicsTitleA: 'Ke mana pasokan',
    nomicsTitleEm: 'dialokasikan',
    nomicsTitleB: '',
    nomicsLede: 'Begini alokasi 100 miliar EFO. Sengaja kami buat sederhana, dan bisa diverifikasi on-chain.',
    allocations: [
      ['Liquidity pool', 50, 'Dipasangkan dengan USDT di pool Uniswap v4'],
      ['Migrasi TRADY ke EFO', 30, 'Dicadangkan untuk holder yang migrasi dari TRADY ke EFO'],
      ['Tim, terkunci', 15, 'Alokasi tim dalam status lock'],
      ['Dibakar', 5, 'Dikirim ke alamat burn, keluar dari peredaran secara permanen']
    ],
    bbTitleA: 'Buyback dan burn,',
    bbTitleEm: 'live',
    bbTitleB: '',
    bbLede: 'Pendapatan dipakai untuk buyback lewat dev wallet, dan EFO hasil buyback dibakar. Bar di bawah dibaca langsung dari chain setiap kali halaman ini dibuka, bukan diketik oleh kami.',
    bbBurned: 'Sudah dibakar',
    bbBuyback: 'Wallet buyback',
    bbRevenue: 'Wallet pendapatan (USDT)',
    bbOfSupply: 'dari total pasokan',
    bbLoading: 'Membaca dari chain…',
    bbError: 'Chain sedang tidak bisa dihubungi. Tautan di bawah selalu berfungsi.',
    bbUpdated: 'Dibaca live dari BNB Smart Chain',
    bbWallets: [
      ['Dev wallet (buyback & burn)', '0x23bb2435a859ec52736bab3180806b8c7ae85fc6'],
      ['Wallet pendapatan', '0x0297e732858a4d99f5e6aa5ec72fb9f715396f4e'],
      ['Alamat burn', '0x000000000000000000000000000000000000dEaD']
    ],
    utilTitleA: 'Utilitas, didokumentasikan',
    utilTitleEm: 'saat dirilis',
    utilTitleB: '',
    utilLede: 'Kami menyambungkan EFO ke produk-produk kami sepotong demi sepotong. Tiap utilitas, tokenomik, dan dokumentasi muncul di sini saat sudah live. Kami lebih suka menunjukkan yang sudah jalan daripada menjanjikan yang belum.',
    flywheel: [
      ['Produk mengenakan harga dalam uang biasa', 'Setiap langganan produk didenominasikan dalam uang biasa. Tidak ada yang diwajibkan membayar pakai EFO.'],
      ['Buyback tercatat on-chain', 'Saat dana perusahaan digunakan untuk buyback EFO, transaksinya harus berasal dari wallet yang diungkapkan dan dapat diverifikasi secara independen on-chain.'],
      ['Hasil buyback dibakar', 'EFO hasil buyback dikirim ke alamat burn, keluar dari peredaran secara permanen. Bar di atas mencatatnya secara live.']
    ],
    faqTitleA: 'Jawaban',
    faqTitleEm: 'lugas',
    faqTitleB: '',
    faq: [
      [
        'Apakah EFO bisa ditradingkan sekarang?',
        'Ya, di pool EFO/USDT di Uniswap v4. Mulai dari tautan di atas daripada mencarinya sendiri, supaya Anda yakin berada di pool yang benar.'
      ],
      [
        'Di mana informasi resmi token berada?',
        'Di sini, dan hanya di sini. Halaman ini satu-satunya sumber kebenaran untuk alamat kontrak $EFO dan pengumuman apa pun soal token. Anggap yang lain tidak resmi sampai Anda melihatnya di sini.'
      ],
      [
        'Bagaimana cara menghindari penipuan?',
        'Periksa alamat kontrak di sini, karakter demi karakter, sebelum berinteraksi dengan apa pun. Dan ingat: kami tidak pernah menghubungi Anda duluan, tidak akan pernah meminta seed phrase Anda, dan kami tidak menjalankan airdrop atau presale dadakan di mana pun selain situs ini.'
      ]
    ],
    closerA: 'Ada pertanyaan soal',
    closerEm: '$EFO',
    closerB: '?',
    closerBody: 'Kerja sama, integrasi, atau apa pun soal token. Tulis kepada kami. Tim kami membaca setiap pesan.',
    closerCta: 'Hubungi kami'
  },

  brand: {
    meta: {
      title: 'Brand Efolusi: logo burung hantu, wordmark, dan logo produk',
      description:
        'Aset brand resmi Efolusi dan aturan penggunaannya: logo burung hantu, wordmark, logo produk, dan hal yang tidak boleh dilakukan padanya.'
    },
    heroA: 'Logo burung hantu, wordmark,',
    heroEm: 'dan aturannya',
    heroB: '',
    lede: 'Logo burung hantu dan wordmark ini milik kami, dan kami sedikit protektif soal keduanya. Semua di sini bebas dipakai untuk pers, mitra, atau siapa pun yang menulis tentang kami, selama mengikuti beberapa aturan di bawah. Kode sumber situs ini memakai Efolusi Reference License, yang tidak mencakup nama Efolusi, logo burung hantu, atau nama kami.',
    owlTitleA: 'Satu burung hantu,',
    owlTitleEm: 'diperlakukan baik',
    owlTitleB: '',
    owlMark: 'Logo burung hantu',
    owlMeta: 'PNG · transparan · 668×668',
    download: 'Unduh',
    wordmark: 'Wordmark',
    wordmarkMeta: 'Bricolage Grotesque · 650 sampai 700 · tracking -0.02em',
    wordmarkNote: 'Render dalam bentuk teks; tidak ada file logotype terpisah.',
    marksTitleA: 'Logo produk,',
    marksTitleEm: 'masing-masing dengan warnanya sendiri',
    marksTitleB: '',
    marksMeta: 'SVG · terang dan gelap, dengan dan tanpa kotak',
    marksNote: 'Setiap produk punya warnanya sendiri, dalam dua bentuk: logo dengan kotak, untuk ikon dan kartu, dan logo tanpa kotak, untuk teks dan daftar. Setiap logo digambar di persegi 64 kali 64 yang sama, supaya setiap logo memakai ruang yang sama.',
    forms: { box: 'Dengan kotak', plain: 'Tanpa kotak' },
    themes: { light: 'Terang', dark: 'Gelap' },
    rulesTitleA: 'Aturannya,',
    rulesTitleEm: 'singkat saja',
    rulesTitleB: '',
    dos: [
      'Tampilkan logo burung hantu apa adanya, di atas latar hangat atau putih',
      'Tulis "Efolusi" dengan Bricolage Grotesque, semibold ke atas',
      'Beri logo burung hantu ukuran minimal 24px supaya wajahnya tetap jelas',
      'Sertakan tautan ke efolusi.com setiap menyebut kami atau $EFO'
    ],
    donts: [
      'Mengubah warna, menggambar ulang, menarik bentuk, atau menambah efek pada logo burung hantu',
      'Memakai nama atau logo burung hantu kami untuk brand produk atau token Anda',
      'Memberi kesan kami mendukung atau bermitra dengan Anda padahal tidak',
      'Menyebut alamat kontrak mana pun sebagai milik kami selain yang ada di halaman token'
    ],
    closerA: 'Butuh sesuatu yang',
    closerEm: 'lain',
    closerB: '?',
    closerBody: 'Butuh file lebih besar, logo produk, atau kutipan untuk sebuah liputan? Email kami, kami cepat kok.',
    closerCta: 'Email kami'
  },

  careersApply,
  careersClosed,

  privacy: legal.privacy,
  terms: legal.terms,
  dpa: legal.dpa,
  sla: legal.sla,
  aup: legal.aup,
  cookie: legal.cookie,
  trust: legal.trust
};

export default id;

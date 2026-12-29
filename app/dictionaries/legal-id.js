/*
 * Ketentuan layanan dan Pemberitahuan privasi efolusi.com, Bahasa Indonesia: teks dasar (legal-base-id.js)
 * dan bagian situs ini. Isinya harus sama dengan legal-en.js: id bagian yang sama, fakta yang sama.
 */

import { ADDRESS, EMAIL, ENTITY } from './legal-base-en.js';
import { googleAnalytics, privacy as basePrivacy, terms as baseTerms, webAnalytics } from './legal-base-id.js';
import { composeLegal } from '../lib/legal-compose.js';

const LINKS = { terms: '/{lang}/terms', privacy: '/{lang}/privacy' };
const PAGE_META_LINE = `${ENTITY} · Terakhir diperbarui 28 November 2026`;
const TRUST_META_LINE = `${ENTITY} · Terakhir diperbarui 25 Desember 2026`;
const DRAFT = '**Draf: belum ditinjau hukum dan belum berlaku.**';

export const terms = composeLegal(baseTerms, {
  links: LINKS,
  updated: '2026-12-28',
  uses: ['serviceExamples', 'lawExamples', 'tradingLoss', 'accountChanges'], // efolusi.com has Efolusi ID accounts, a newsletter, a token and Pay
  meta: {
    title: 'Ketentuan layanan · Efolusi',
    description: 'Ketentuan untuk produk Efolusi: teks dasar untuk setiap produk, serta bagian untuk efolusi.com, Efolusi ID, Komando, Zoyya, Serv, dan Efolusi Pay.'
  },
  title: 'Ketentuan layanan Efolusi',
  scope: [
    {
      ul: [
        '**efolusi.com**, situs ini. Lihat [efolusi.com](#site) dan [Token $EFO](#token).',
        '**Efolusi ID** di my.efolusi.com. Lihat [Efolusi ID](#account).',
        '**Komando.** Lihat [Komando](#komando).',
        '**Zoyya.** Lihat [Zoyya](#zoyya).',
        '**Serv.** Lihat [Serv](#serv).',
        '**Efolusi Pay**, layanan pembayaran untuk produk Efolusi. Lihat [Efolusi Pay](#pay).'
      ]
    },
    'Trady, Cuwan, Toolips, dan Kongkow menerbitkan ketentuan dan pemberitahuan privasinya sendiri di situs masing-masing. Bila berbeda dengan halaman ini untuk urusan produk itu, halaman produk itulah yang diutamakan.',
    {
      ul: [
        'Trady: [ketentuan](https://trady.efolusi.com/{lang}/terms) dan [pemberitahuan privasi](https://trady.efolusi.com/{lang}/privacy)',
        'Cuwan: [ketentuan](https://cuwan.efolusi.com/{lang}/terms), [pemberitahuan privasi](https://cuwan.efolusi.com/{lang}/privacy), dan [pengungkapan risiko](https://cuwan.efolusi.com/{lang}/risk)',
        'Toolips: [ketentuan](https://toolips.efolusi.com/{lang}/terms) dan [pemberitahuan privasi](https://toolips.efolusi.com/{lang}/privacy)',
        'Kongkow: [ketentuan](https://kongkow.efolusi.com/terms) dan [pemberitahuan privasi](https://kongkow.efolusi.com/privacy), dalam bahasa Inggris'
      ]
    },
    'Meridian, design system kami, bersifat open source di bawah Apache License 2.0, dan lisensi itulah yang mengatur penggunaannya.'
  ],
  sections: [
    {
      id: 'account',
      head: 'Efolusi ID',
      blocks: [
        'Efolusi ID di my.efolusi.com adalah satu akun untuk layanan Efolusi yang menyediakan fitur masuk. Akun ini gratis.',
        'Anda wajib berusia minimal 18 tahun untuk membuat akun. Isi data yang benar saat mendaftar dan jaga agar alamat email Anda tetap aktif, karena lewat email itulah kami menghubungi Anda.',
        'Saat Anda masuk ke sebuah layanan dengan akun Anda, my.efolusi.com memberi tahu layanan itu siapa Anda. [Pemberitahuan privasi](/{lang}/privacy#account) menjelaskan apa yang dibagikannya.',
        `Jaga kerahasiaan kata sandi Anda, dan aktifkan verifikasi dua langkah dengan aplikasi autentikator. Anda bertanggung jawab atas semua yang terjadi lewat akun Anda. Bila Anda menduga ada orang lain yang bisa mengakses akun Anda, ganti kata sandi dan kabari kami di ${EMAIL}.`,
        'Untuk menutup akun, masuk di [my.efolusi.com/account/delete](https://my.efolusi.com/account/delete) lalu konfirmasi. Akun dihapus 7 hari kemudian, dan sampai saat itu Anda bisa membatalkannya lewat tautan yang kami kirim lewat email. Setelah itu penghapusan tidak bisa dibatalkan. [Pemberitahuan privasi](/{lang}/privacy#deletion) menjelaskan apa yang dihapus dan apa yang disimpan.',
        'Kami bisa menangguhkan atau menutup akun yang melanggar ketentuan ini, yang wajib kami tutup menurut hukum, atau yang membahayakan layanan kami maupun orang lain. Kecuali dalam keadaan mendesak atau bila dilarang hukum, kami memberi tahu Anda lebih dulu.'
      ]
    },
    {
      id: 'komando',
      head: 'Komando',
      blocks: [
        'Komando adalah satu command line open source untuk server, database, cache, antrean, storage, cluster, dan VPN. Lisensinya GNU Affero General Public License versi 3 (AGPL-3.0). Anda dan agen AI Anda menjalankannya di komputer Anda sendiri, jadi bagian [Perangkat lunak yang berjalan di perangkat Anda](#device) berlaku untuknya.',
        'Kata sandi tersimpan di vault terenkripsi, dan tidak ada perintah Komando yang menampilkannya kepada agen AI; program yang berjalan sebagai pengguna Anda sendiri tetap bisa membaca kunci vault itu (dokumentasi Komando, Settings, Limits).',
        'Aplikasi Komando untuk Mac, iPhone, dan iPad segera hadir; ketentuan ini akan berlaku untuknya saat aplikasi itu dirilis. Tidak ada aplikasi web.',
        'Pakai Komando hanya pada server dan layanan milik Anda atau yang boleh Anda kelola. Situsnya adalah [komando.efolusi.com](https://komando.efolusi.com).'
      ]
    },
    {
      id: 'zoyya',
      head: 'Zoyya',
      blocks: [
        'Zoyya adalah command line open source yang menunjukkan program mana di komputer Anda berbicara dengan host mana, dan memblokir sambungan menurut aturan Anda. Lisensinya GNU Affero General Public License versi 3 (AGPL-3.0); program kernelnya di bawah GNU General Public License hanya versi 2 (GPL-2.0-only). Anda dan agen AI Anda menjalankannya di komputer Anda sendiri, jadi bagian [Perangkat lunak yang berjalan di perangkat Anda](#device) berlaku untuknya.',
        'Zoyya berjalan sebagai root di Linux dan tidak menahan setiap sambungan: saat boot, jaringan terbuka sampai layanannya, zoyyad, berjalan, dan tetap terbuka jika zoyyad gagal dimulai. Sambungan dari container yang punya network namespace sendiri tidak ditahan untuk diputuskan.',
        'Zoyya berjalan di Linux (amd64 dan arm64). Dukungan untuk macOS dan Windows, mode yang bertanya sebelum sebuah sambungan, dan aplikasi Zoyya segera hadir. Ketentuan ini akan berlaku untuk aplikasi itu saat dirilis.',
        'Pakai Zoyya hanya pada komputer milik Anda atau yang boleh Anda kelola, dan beri tahu orang lain yang memakai komputer itu bahwa sambungan mereka dicatat. Situsnya adalah [zoyya.efolusi.com](https://zoyya.efolusi.com).'
      ]
    },
    {
      id: 'serv',
      head: 'Serv',
      blocks: [
        'Serv adalah command line open source yang menjalankan aplikasi dengan blockchain sebagai rumahnya: sebuah node memutar ulang log penulisan aplikasi dari sebuah chain dan menyajikan aplikasinya. Lisensinya GNU Affero General Public License versi 3 (AGPL-3.0). Anda menjalankannya di komputer Anda sendiri, jadi bagian [Perangkat lunak yang berjalan di perangkat Anda](#device) berlaku untuknya.',
        'Anda memilih dan menjalankan setiap node dan chain yang dipakai Serv. Kami tidak menjalankan node atau chain apa pun untuk Serv, dan Serv tidak memuat alamat milik kami.',
        'Apa yang ditulis ke sebuah chain tetap ada di sana selamanya; Serv tidak bisa menghapusnya. Jika Anda kehilangan kunci baca dan tidak ada node yang masih bisa membaca sebuah aplikasi, datanya hilang selamanya. Serv dibangun dari source dan baru dicek pada chain lokal.',
        'Rilis dengan installer, jaringan uji publik, jaringan operator, dan dasbor Serv untuk web, iPhone, dan iPad segera hadir; ketentuan ini akan berlaku untuknya saat dirilis. Situsnya adalah [serv.efolusi.com](https://serv.efolusi.com).'
      ]
    },
    {
      id: 'site',
      head: 'efolusi.com',
      blocks: [
        'Kami berupaya menjaga informasi di situs ini tetap akurat tetapi tidak menjaminnya.',
        'Kode sumber situs ini diterbitkan di [github.com/efolusi/efolusi](https://github.com/efolusi/efolusi) di bawah Efolusi Reference License dalam file LICENSE-nya. Lisensi itu mengizinkan Anda membaca kode dan menjalankan situs di komputer Anda sendiri. Lisensi itu tidak mengizinkan Anda menyalin situs ke situs atau produk lain, dan tidak mencakup nama Efolusi, logo, maupun teksnya.'
      ]
    },
    {
      id: 'token',
      head: 'Token $EFO',
      blocks: [
        '$EFO adalah token milik Efolusi sendiri di BNB Smart Chain. Ia bukan saham, sekuritas, atau produk investasi, dan tidak ada yang di situs ini merupakan penawaran untuk menjual atau ajakan untuk membeli instrumen keuangan apa pun. Tidak ada yang di sini merupakan nasihat keuangan.',
        'Aset digital bersifat volatil dan membawa risiko kerugian total: Anda bisa kehilangan semua yang Anda tanamkan. Lakukan riset sendiri dan patuhi hukum di tempat tinggal Anda sebelum berinteraksi dengan aset digital apa pun.',
        'Satu-satunya alamat kontrak resmi adalah yang diterbitkan di [halaman token](/{lang}/token). Alamat apa pun yang diterbitkan di tempat lain bukan milik kami. Kami tidak pernah mengirim pesan duluan, tidak pernah meminta seed phrase Anda, dan tidak pernah mengumumkan airdrop atau presale di luar situs ini.'
      ]
    },
    {
      id: 'pay',
      head: 'Efolusi Pay',
      blocks: [
        'Bagian ini memuat ketentuan Efolusi Pay, layanan pembayaran untuk produk dan merchant Efolusi. Dalam bagian ini, "Ketentuan ini" dan "dokumen ini" berarti ketentuan Efolusi Pay yang menyusul.',
        `${DRAFT} Dokumen ini mengatur pemakaian Pay ("Layanan") oleh produk/merchant ("Anda") milik Efolusi.`,
        { h3: 'Penerimaan', id: 'pay-acceptance' },
        'Dengan mengakses atau memakai Layanan, Anda menyetujui Ketentuan ini beserta [Privacy Policy](/{lang}/privacy#pay), DPA, dan AUP yang menjadi bagian tak terpisahkan.',
        { h3: 'Layanan', id: 'pay-service' },
        'Pay adalah orkestrasi pembayaran: satu API dan satu webhook untuk banyak payment gateway, dengan ledger internal per produk. Pay bukan bank dan bukan penyimpan dana nasabah kecuali sejauh diizinkan hukum yang berlaku.',
        { h3: 'Kewajiban Anda', id: 'pay-obligations' },
        {
          ul: [
            'Menjaga kerahasiaan api_key dan webhook_secret.',
            'Mematuhi aturan tiap payment gateway dan hukum yang berlaku.',
            'Tidak memakai Layanan untuk aktivitas terlarang (lihat AUP).'
          ]
        },
        { h3: 'Biaya', id: 'pay-fees' },
        'Biaya mengikuti halaman Harga dan/atau perjanjian tertulis. Fee gateway diteruskan sesuai tarif provider.',
        { h3: 'Pengembalian dana (refund) dan chargeback', id: 'pay-refunds' },
        `${DRAFT} Kebijakan pengembalian dana dan chargeback Efolusi Pay:`,
        {
          ul: [
            '**Pengembalian dana:** Pengembalian dana diproses melalui gateway asal. Pengembalian dana tidak melebihi jumlah dibayar dikurangi yang sudah dikembalikan (guard anti pengembalian berlebih). Pengembalian dana parsial dan penuh didukung dan bersifat idempoten.',
            '**Waktu pemrosesan:** Waktu dana kembali mengikuti gateway dan penerbit kartu, umumnya beberapa hari kerja.',
            '**Chargeback / dispute:** Dispute yang dibuka gateway diikuti jendela bukti; hasil (won/lost) diposting ke ledger. Kehilangan dispute membalik dana sesuai jumlah.',
            '**Biaya:** Biaya pengembalian dana/chargeback dari gateway dapat diteruskan sesuai perjanjian.',
            '**Sengketa:** Sengketa terkait transaksi merchant-pelanggan diselesaikan antara para pihak; Pay menyediakan data pendukung.'
          ]
        },
        { h3: 'Penangguhan dan penghentian', id: 'pay-suspension' },
        'Kami dapat menangguhkan akses jika terjadi pelanggaran, risiko fraud, atau permintaan regulator, dengan pemberitahuan wajar sepanjang memungkinkan.',
        { h3: 'Batasan tanggung jawab', id: 'pay-liability' },
        'Sepanjang diizinkan hukum, tanggung jawab kami dibatasi sesuai perjanjian; kami tidak bertanggung jawab atas kerugian tidak langsung.',
        { h3: 'Perubahan', id: 'pay-changes' },
        'Kami dapat memperbarui Ketentuan ini; perubahan material diberitahukan sebelum berlaku.',
        { h3: 'Hukum yang berlaku', id: 'pay-law' },
        'Tunduk pada hukum Republik Indonesia.'
      ]
    }
  ]
});

export const privacy = composeLegal(basePrivacy, {
  links: LINKS,
  updated: '2026-12-28',
  uses: ['newsletterConsent', 'signInProvider', 'accountRights', 'accountChanges'],
  meta: {
    title: 'Pemberitahuan privasi · Efolusi',
    description: 'Cara PT Efolusi Dunia Teknologi menangani data pribadi: teks dasar untuk setiap produk, serta bagian untuk efolusi.com, Efolusi ID, Komando, Zoyya, Serv, dan Efolusi Pay.'
  },
  title: 'Pemberitahuan privasi Efolusi',
  /* Tiga tempat yang berubah menurut status langganan. Lihat legal-en.js. */
  newsletter: {
    closed: {
      website: '**Formulir langganan:** saat ini belum menerima pendaftaran. Apa yang Anda ketik di sana tidak disimpan dan tidak dikirim ke mana pun.',
      brevo: 'email formulir kontak',
      retention: ''
    },
    open: {
      website: `**Formulir langganan:** alamat email Anda, hanya dipakai untuk mengirim peluncuran produk dan kabar perusahaan Efolusi beberapa kali setahun. Alamat itu dikirim ke Brevo, yang mengirim tautan konfirmasi ke email Anda. Anda baru masuk daftar langganan setelah membuka tautan itu, jadi tidak ada yang bisa mendaftarkan Anda hanya dengan alamat email Anda, dan bila tautan tidak dibuka, email langganan tidak dikirim. Setiap email langganan memuat tautan untuk berhenti berlangganan, dan Anda juga bisa menulis ke ${EMAIL}. Dasar pemrosesan: persetujuan Anda, yang Anda berikan dengan membuka tautan itu.`,
      brevo: 'email formulir kontak dan email langganan, yang diproses Brevo atas nama kami sebagai pemroses data',
      retention: 'Alamat langganan: sampai Anda berhenti berlangganan. Setelah itu alamat hanya kami simpan sebagai entri "berhenti berlangganan", supaya kami tidak mengirim email lagi, kecuali Anda meminta kami menghapusnya.'
    }
  },
  scope: [
    {
      ul: [
        '**efolusi.com**, situs ini. Lihat [efolusi.com](#website).',
        '**Efolusi ID** di my.efolusi.com. Lihat [Efolusi ID](#account).',
        '**Komando.** Lihat [Komando](#komando).',
        '**Zoyya.** Lihat [Zoyya](#zoyya).',
        '**Serv.** Lihat [Serv](#serv).',
        '**Efolusi Pay.** Lihat [Efolusi Pay](#pay).'
      ]
    },
    'Trady, Cuwan, Toolips, dan Kongkow menerbitkan pemberitahuan privasinya sendiri, yang diutamakan untuk produk tersebut: [Trady](https://trady.efolusi.com/{lang}/privacy), [Cuwan](https://cuwan.efolusi.com/{lang}/privacy), [Toolips](https://toolips.efolusi.com/{lang}/privacy), dan [Kongkow](https://kongkow.efolusi.com/privacy).'
  ],
  sections: [
    {
      id: 'website',
      head: 'efolusi.com',
      blocks: [
        {
          ul: [
            '**Formulir kontak:** nama, alamat email, dan pesan Anda, dikirim kepada kami lewat email melalui Brevo supaya kami bisa membaca dan membalasnya. Dasar pemrosesan: kepentingan yang sah, untuk menjawab Anda.',
            '{newsletter.website}',
            '**Pemeriksaan bot:** formulir kontak dan formulir langganan memakai Cloudflare Turnstile, yang memeriksa browser Anda untuk membedakan manusia dari bot sebelum formulir dikirim. Dasar pemrosesan: kepentingan yang sah, untuk menjaga formulir dari penyalahgunaan.',
            '**Permintaan dan keamanan:** situs ini dilayani lewat Cloudflare, yang memproses data permintaan seperti alamat IP dan browser Anda untuk mengirimkan dan melindungi situs. Situs ini juga memakai alamat IP Anda untuk membatasi seberapa sering formulir bisa dikirim. Dasar pemrosesan: kepentingan yang sah, untuk menjalankan dan melindungi situs.',
            webAnalytics,
            googleAnalytics,
            '**Bahasa:** cookie bernama lang mengingat apakah Anda membaca situs dalam Bahasa Indonesia atau Inggris. Dasar pemrosesan: kepentingan yang sah, untuk menampilkan situs dalam bahasa Anda.',
            '**Tema:** saat Anda memilih terang atau gelap, cookie bernama efolusi_theme menyimpan pilihan Anda untuk efolusi.com dan subdomainnya selama satu tahun, dan penyimpanan browser Anda juga menyimpannya. Dasar pemrosesan: kepentingan yang sah, untuk menampilkan situs dengan tampilan yang Anda pilih.'
          ]
        },
        'Lama penyimpanan:',
        { ul: ['Cookie bahasa dan tema: satu tahun.', 'Pilihan Anda di bilah cookie: satu tahun, di penyimpanan browser Anda dengan nama efolusi-consent; ini bukan cookie.', 'Cookie Google Analytics, jika Anda setuju: paling lama dua tahun. Data Google Analytics: 2 bulan.', '{newsletter.retention}'] },
        'Penyedia layanan untuk efolusi.com: Cloudflare (pengiriman, perlindungan, pemeriksaan bot, dan statistik kunjungan), Google (Google Analytics, hanya jika Anda setuju), dan Brevo ({newsletter.brevo}).'
      ]
    },
    {
      id: 'account',
      head: 'Efolusi ID',
      blocks: [
        {
          ul: [
            '**Profil:** alamat email, nama, dan foto profil. Foto yang Anda unggah disimpan di server layanan akun. Dasar pemrosesan: kontrak. Disimpan sampai Anda menghapus akun.',
            '**Masuk:** kata sandi dalam bentuk hash, rahasia verifikasi dua langkah dan kode backup, serta sesi beserta alamat IP dan browser asalnya. Satu sesi berlaku 30 hari dan diperpanjang selama Anda memakainya. Dasar pemrosesan: kontrak.',
            '**Masuk dengan Google atau GitHub, bila Anda memakainya:** id akun Anda di sana, serta nama, alamat email, dan foto yang dibagikan penyedia untuk proses masuk. Kami menyimpan token masuk dari penyedia dalam bentuk terenkripsi. Kami tidak pernah menerima kata sandi Google atau GitHub Anda. Dasar pemrosesan: kontrak.',
            '**Peristiwa keamanan:** proses masuk, perubahan kata sandi, email, dan verifikasi dua langkah, serta tindakan administratif. Catatan ini bisa memuat alamat email. Dasar pemrosesan: kepentingan yang sah, untuk melindungi akun. Disimpan selama dua tahun.',
            '**Layanan terhubung:** layanan yang pernah Anda masuki dan akses yang Anda berikan kepadanya. Dasar pemrosesan: kontrak.',
            '**Catatan persetujuan:** versi ketentuan dan pemberitahuan ini yang Anda setujui, serta kapan. Dasar pemrosesan: kepentingan yang sah, untuk menunjukkan apa yang Anda setujui.',
            '**Dompet, bila Anda menautkannya:** alamat dompet BNB Smart Chain Anda, dan catatan saldo EFO publiknya, yang menentukan tingkat keanggotaan EFO Anda. Dasar pemrosesan: kontrak. Catatan saldo dihapus setelah 120 hari.',
            '**Pemeriksaan bot:** pendaftaran, proses masuk, dan atur ulang kata sandi memakai Cloudflare Turnstile. Dasar pemrosesan: kepentingan yang sah, untuk menjaga akun dari penyalahgunaan otomatis.',
            '**Log server web:** server web layanan akun menyimpan log akses, yang memuat alamat IP. Dasar pemrosesan: kepentingan yang sah, untuk menjalankan dan melindungi layanan. Disimpan selama 14 hari.'
          ]
        },
        'Saat Anda masuk ke sebuah layanan dengan akun Anda, my.efolusi.com membagikan kepada layanan itu id akun Anda dan data yang dimintanya: alamat email Anda dan apakah alamat itu sudah diverifikasi, nama dan foto profil Anda, organisasi dan peran Anda di layanan itu bila ada, dan, bila layanan itu memintanya, kapan terakhir Anda memasukkan kode verifikasi dua langkah dalam proses masuk itu. Sebuah layanan juga bisa menanyakan tingkat keanggotaan EFO Anda selama Anda masuk.',
        'Saat Anda membuat atau mengganti kata sandi, kami mencocokkannya dengan daftar kata sandi bocor milik Have I Been Pwned. Hanya lima karakter pertama dari hash kata sandi yang keluar dari server kami, tidak pernah kata sandinya sendiri.',
        'Email akun, seperti verifikasi email, atur ulang kata sandi, dan perubahan email, dikirim lewat Resend.',
        'Layanan akun berjalan di server Contabo di Jerman, di belakang Cloudflare. Database, foto profil, dan backup-nya disimpan di server itu, dan salinan kedua dari backup itu disimpan di Cloudflare di Eropa. Backup disimpan hingga 30 hari.',
        'Penyedia layanan untuk layanan akun: Contabo (server), Cloudflare (pengiriman, perlindungan, pemeriksaan bot, dan salinan kedua dari backup), Resend (email akun), dan Have I Been Pwned (pemeriksaan kata sandi bocor). Untuk membaca saldo dompet yang tertaut, kami bertanya ke node publik BNB Smart Chain. Google dan GitHub hanya terlibat bila Anda masuk lewat salah satunya, berdasarkan kebijakan privasi mereka sendiri.',
        { h3: 'Menghapus akun Anda', id: 'deletion' },
        'Anda bisa menghapus Efolusi ID di [my.efolusi.com/account/delete](https://my.efolusi.com/account/delete). Masuk, lalu konfirmasi dengan kata sandi Anda. Bila akun Anda tidak punya kata sandi, permintaan itu wajib didahului proses masuk dalam lima menit terakhir. Dalam kedua cara itu, bila Anda memakai verifikasi dua langkah, Anda juga memasukkan kode dari aplikasi autentikator.',
        'Akun dihapus 7 hari setelah Anda memintanya. Kami mengirim email berisi tanggalnya dan tautan untuk membatalkan. Sampai tanggal itu Anda bisa membatalkan di halaman yang sama atau lewat tautan tersebut. Sesi masuk Anda yang lain berakhir saat Anda meminta penghapusan, dan selama permintaan berjalan Anda tidak bisa mengubah alamat email, kata sandi, verifikasi dua langkah, atau penyedia masuk. Setelah 7 hari, profil, kata sandi, verifikasi dua langkah, sesi, layanan terhubung, keanggotaan produk, dompet tertaut, dan foto profil Anda ikut terhapus. Peristiwa keamanan tetap disimpan sampai masa dua tahunnya habis, catatan saldo dompet tetap ada sampai masa 120 harinya habis karena disimpan per alamat dompet, dan salinan tetap ada di backup hingga 30 hari.',
        `Setelah 7 hari kami memberi tahu setiap layanan yang tertaut ke akun Anda untuk menghapus data yang disimpannya tentang Anda, dan Efolusi Pay, yang menyimpan catatan pembayaran, juga diberi tahu setelah disiapkan untuk menerima notifikasi itu. Kami mencoba lagi hingga 7 hari bila layanan tidak bisa dihubungi. Layanan yang tidak pernah Anda pakai tidak diberi tahu. Catatan keuangan tetap disimpan selama jangka waktu yang diwajibkan hukum. Bila sebuah layanan tidak bisa menerima notifikasi itu, tulis ke ${EMAIL} dari alamat email akun Anda dan sebutkan layanannya, dan kami akan mengabari Anda setelah selesai.`,
        'Anda bisa mengunduh salinan data akun Anda sebagai file JSON lewat **Unduh data saya** di halaman akun.'
      ]
    },
    {
      id: 'komando',
      head: 'Komando',
      blocks: [
        'Komando berjalan di komputer Anda sendiri, jadi bagian [Perangkat lunak di perangkat Anda](#device) berlaku untuknya. Server, kredensial, dan data lain yang Anda kelola dengannya tetap berada di komputer Anda dan di layanan yang Anda hubungkan.'
      ]
    },
    {
      id: 'zoyya',
      head: 'Zoyya',
      blocks: [
        'Zoyya berjalan di komputer Anda sendiri, jadi bagian [Perangkat lunak di perangkat Anda](#device) berlaku untuknya. Catatan dan aturan yang disimpannya tetap berada di komputer Anda. Satu-satunya panggilan Zoyya lewat jaringan adalah pencarian DNS lewat resolver komputer Anda, untuk nama host yang belum dipastikannya dan yang cocok dengan aturan yang mengizinkan host itu. Zoyya tidak membuat permintaan HTTP, tidak mengirim data pemakaian maupun laporan crash, dan tidak memeriksa pembaruan.',
        'Zoyya menyalin pertanyaan dan jawaban DNS yang dikirim dan diterima program di komputer itu lewat port 53, sehingga Zoyya melihat nama yang dicari semua akun di sana. Zoyya membaca nama dari salinan itu dan tidak menyimpan pesan DNS-nya.',
        'Untuk setiap sambungan keluar, Zoyya mencatat akun, program beserta program induknya, SHA-256 dari file program, alamat, port, protokol, nama host dan asal nama itu, kapan sambungan pertama dan terakhir terlihat serta berapa kali, keputusannya, aturan atau mode yang memutuskan, dan mode yang berlaku. Zoyya juga menyimpan daftar program berisi path, SHA-256, dan waktu pertama terlihat. Zoyya tidak mencatat isi sambungan, dan tidak mencatat negara atau kota.',
        'Zoyya juga menyimpan catatan perubahan: waktu, siapa yang mengubah, akun, proses dan program, nama agen AI, perintah beserta argumennya, hasilnya, dan keadaan sebelum serta sesudahnya. Setiap kali agen AI membaca sambungan atau catatan ini, hal itu juga dicatat, tanpa isi yang dibaca atau dicarinya.',
        'Root bisa membaca catatan semua akun di komputer itu. Akun lain hanya membaca catatannya sendiri, kecuali pengaturan show-other-users aktif, yang membuatnya bisa membaca sambungan semua akun. Agen AI hanya bisa membaca selama pengaturan agent-read aktif, yaitu pengaturan bawaannya, dan hanya catatan akunnya sendiri kecuali agen itu berjalan sebagai root.',
        'Sambungan disimpan 30 hari kecuali Anda mengubah pengaturan retention, paling lama 366 hari, dan yang paling lama dihapus lebih cepat bila log melewati 1 GiB. Perubahan disimpan sedikitnya satu tahun; setelah lebih dari 200.000 baris, baris pembacaan oleh agen AI bisa dihapus lebih cepat.',
        'Menghapus paket dengan apt remove atau dnf remove tidak menghapus aturan, pengaturan, dan log. apt purge menghapusnya. dnf tidak punya purge: jalankan zoyya service uninstall sebelum menghapus paket, atau hapus sendiri /etc/zoyya dan /var/lib/zoyya. zoyya service uninstall menghapus aturan, pengaturan, dan log kecuali Anda menambahkan --keep-data.'
      ]
    },
    {
      id: 'serv',
      head: 'Serv',
      blocks: [
        'Serv berjalan di komputer Anda sendiri, jadi bagian [Perangkat lunak di perangkat Anda](#device) berlaku untuknya. Serv mengirim data hanya ke alamat chain dan node yang Anda atur: pembacaan dan penulisan ke chain, dengan penulisan ditandatangani kunci Anda, dan kode aplikasi saat Anda men-deploy-nya. Saat Anda men-deploy file compose, Serv menjalankan Docker di komputer Anda, yang bisa mengambil image dari registry yang disebut file itu. Serv tidak mengirim data pemakaian, tidak memeriksa pembaruan, dan tidak mengirim apa pun kepada kami. Tanpa chain yang diatur, chain disimpan di memori dan hilang saat Serv berhenti.',
        'Kode, file, dan variabel sebuah aplikasi, serta setiap permintaan kepadanya yang mengubah sesuatu beserta cookie-nya, ditulis ke chain, termasuk permintaan orang-orang yang memakai aplikasi Anda. Permintaan yang hanya membaca dijawab oleh node dan tidak ditulis. Data yang ditulis disegel sehingga hanya Anda dan pembaca yang Anda sebut yang bisa membacanya. Aplikasi yang ditandai publik bisa dibaca semua orang, termasuk variabelnya.',
        'Node yang menjalankan sebuah aplikasi melihat apa yang dilihat aplikasi itu. Pembaca yang Anda hapus tetap menyimpan apa yang sudah dibacanya.',
        'Kunci baca Anda disimpan di pengaturan SERV_READ_KEY atau di file serv/read.key di folder konfigurasi Anda, tempat program lain yang berjalan sebagai pengguna Anda bisa membacanya.',
        'Apa yang ditulis ke sebuah chain tidak bisa dihapus, baik oleh Anda, oleh Serv, maupun oleh kami. Jika semua kunci baca hilang, data yang disegel tidak bisa dibaca lagi, tetapi tetap ada di chain. Jangan pakai Serv untuk data pribadi yang mungkin nanti diminta untuk dihapus.'
      ]
    },
    {
      id: 'cookies',
      head: 'Cookie dan penyimpanan browser',
      blocks: [
        'efolusi.com dan my.efolusi.com memakai cookie dan penyimpanan browser hanya untuk menjaga Anda tetap masuk, melindungi proses masuk, dan mengingat pilihan Anda, serta, di efolusi.com dan hanya jika Anda setuju, untuk Google Analytics. Keduanya tidak memakai cookie iklan.',
        {
          ul: [
            'efolusi.com memasang cookie bernama lang yang mengingat bahasa Anda selama satu tahun. Saat Anda memilih terang atau gelap, situs ini memasang cookie bernama efolusi_theme untuk efolusi.com dan subdomainnya selama satu tahun, dan menyimpan pilihan yang sama di penyimpanan browser Anda. Jawaban Anda di bilah cookie disimpan di penyimpanan browser Anda dengan nama efolusi-consent selama satu tahun. Jika Anda setuju dengan Google Analytics, Google Analytics memasang cookie _ga dan _ga_<id> paling lama dua tahun; Pengaturan cookie di bagian bawah setiap halaman mengubah jawaban Anda dan, bila Anda menolak, menghapus cookie itu.',
            'my.efolusi.com memasang cookie sesi untuk efolusi.com dan subdomainnya selama 30 hari, cookie yang menyimpan langkah verifikasi dua langkah selama 10 menit, cookie yang mengingat perangkat tepercaya selama 30 hari, cookie bernama efolusi_lang yang mengingat bahasa Anda selama satu tahun, cookie efolusi_theme yang sama saat Anda memilih terang atau gelap, dan cookie bernama efolusi-sidenav-collapsed yang mengingat selama satu tahun apakah menu samping diciutkan. Penyimpanan browser-nya menyimpan pilihan tema dan menu samping, dan, sampai Anda menutup tab itu, catatan bahwa proses masuk baru saja dimulai, supaya proses itu tidak dimulai dua kali.',
            'Cloudflare, yang melayani kedua situs, dan pemeriksaan Turnstile-nya bisa memasang cookie sendiri untuk melindungi situs dari bot dan penyalahgunaan.'
          ]
        },
        'Kebijakan cookie Efolusi Pay ada di halamannya sendiri: Kebijakan cookie Efolusi Pay.'
      ]
    },
    {
      id: 'pay',
      head: 'Efolusi Pay',
      blocks: [
        'Bagian ini memuat kebijakan privasi Efolusi Pay, layanan pembayaran untuk produk Efolusi. Dalam bagian ini, "kebijakan ini" berarti kebijakan Efolusi Pay yang menyusul.',
        `${DRAFT} Kebijakan ini menjelaskan pemrosesan data pribadi oleh Pay sesuai **UU No. 27 Tahun 2022 (UU PDP)** dan selaras dengan **GDPR** untuk subjek data di UE.`,
        { h3: 'Data yang diproses', id: 'pay-data-processed' },
        'Metadata transaksi, email/nama pelanggan (bila dikirim produk), alamat IP, dan data teknis. Pay **tidak menyimpan data kartu** (hosted checkout/tokenization gateway, PCI DSS SAQ-A).',
        { h3: 'Dasar pemrosesan', id: 'pay-legal-basis' },
        'Pelaksanaan kontrak, kewajiban hukum, dan kepentingan sah (pencegahan fraud). Untuk subjek GDPR: Art. 6(1)(b), (c), (f).',
        { h3: 'Minimisasi dan retensi', id: 'pay-retention' },
        'Data pribadi diminimalkan dan diretensi sesuai kebijakan retensi; setelah lewat, data dianonimkan (lihat mekanisme retensi & hak hapus).',
        { h3: 'Hak subjek data', id: 'pay-rights' },
        'Akses, koreksi, penghapusan, pembatasan, dan portabilitas. Permintaan hak hapus ditindaklanjuti termasuk penghapusan berdasarkan email.',
        { h3: 'Notifikasi kebocoran', id: 'pay-breach' },
        'Insiden yang berdampak diberitahukan ke otoritas dan subjek data **≤ 3×24 jam** sesuai UU PDP.',
        { h3: 'Pemrosesan oleh pihak ketiga', id: 'pay-third-parties' },
        'Payment gateway dan sub-processor memproses data sesuai DPA; daftar sub-processor tersedia di [halaman kepercayaan](/{lang}/trust#sub-processors).',
        { h3: 'Transfer lintas negara', id: 'pay-transfers' },
        'Transfer dilakukan dengan pelindungan yang memadai sesuai UU PDP dan GDPR.',
        { h3: 'Kontak', id: 'pay-contact' },
        `Pertanyaan privasi: ${EMAIL}.`
      ]
    }
  ]
});

/*
 * Dokumen Efolusi Pay. Dipindahkan dari pay.efolusi.com pada 2026-11-28 (PY87, PY109): teksnya milik
 * pemilik dan dibawa apa adanya, kecuali nama host dan produk, judul bagian (huruf kapital kalimat,
 * tanpa nomor), dan id bagian. Id bagian sama dengan legal-en.js. Tiap dokumen ditutup dengan bagian kontak.
 */

const contact = {
  id: 'contact',
  head: 'Kontak',
  blocks: [`${ENTITY}, ${ADDRESS}.`, `Pertanyaan tentang dokumen ini: ${EMAIL}.`]
};

export const dpa = {
  meta: {
    title: 'Perjanjian pemrosesan data · Efolusi Pay',
    description: 'Perjanjian pemrosesan data yang berlaku saat Efolusi Pay memproses data pribadi atas nama produk atau merchant Efolusi.'
  },
  title: 'Perjanjian pemrosesan data Efolusi Pay (DPA)',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Daftar isi',
  intro: [`${DRAFT} DPA ini melengkapi [Ketentuan Layanan](/{lang}/terms#pay) saat Pay memproses data pribadi atas nama Anda (pengendali).`],
  sections: [
    { id: 'roles', head: 'Peran', blocks: ['Anda = pengendali data; Pay = prosesor. Payment gateway dapat menjadi pengendali/prosesor mandiri.'] },
    {
      id: 'scope',
      head: 'Ruang lingkup dan instruksi',
      blocks: ['Pay memproses data hanya sesuai instruksi terdokumentasi Anda dan hukum yang berlaku.']
    },
    {
      id: 'security',
      head: 'Kerahasiaan dan keamanan',
      blocks: ['Enkripsi in-transit/at-rest, kontrol akses least-privilege, audit log immutable, dan pengujian keamanan berkala.']
    },
    {
      id: 'sub-processors',
      head: 'Sub-processor',
      blocks: [
        'Anda menyetujui pemakaian sub-processor terdaftar; perubahan diberitahukan dengan hak keberatan wajar.',
        'Daftarnya ada di [halaman kepercayaan](/{lang}/trust#sub-processors).'
      ]
    },
    {
      id: 'assistance',
      head: 'Bantuan',
      blocks: ['Kami membantu Anda memenuhi hak subjek data, notifikasi kebocoran, dan penilaian dampak (DPIA).']
    },
    {
      id: 'deletion',
      head: 'Penghapusan',
      blocks: ['Saat kontrak berakhir, data dihapus atau dikembalikan sesuai instruksi, kecuali retensi diwajibkan hukum.']
    },
    { id: 'audit', head: 'Audit', blocks: ['Anda dapat mengaudit kepatuhan secara wajar dengan pemberitahuan sebelumnya.'] },
    contact
  ]
};

export const sla = {
  meta: {
    title: 'Perjanjian tingkat layanan · Efolusi Pay',
    description: 'Target ketersediaan, definisi downtime, dan kredit layanan bagi pelanggan paket Efolusi Pay yang mencakup jaminan tingkat layanan.'
  },
  title: 'Perjanjian tingkat layanan Efolusi Pay (SLA)',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Daftar isi',
  intro: [`${DRAFT} SLA ini berlaku untuk pelanggan pada paket yang mencakup jaminan tingkat layanan.`],
  sections: [
    {
      id: 'availability',
      head: 'Ketersediaan',
      blocks: ['Target ketersediaan bulanan **99,9%** untuk API Charge dan penerimaan webhook, di luar pemeliharaan terjadwal.']
    },
    {
      id: 'downtime',
      head: 'Definisi downtime',
      blocks: ['Periode saat API mengembalikan error 5xx pada tingkat melebihi ambang, terverifikasi dari monitoring.']
    },
    {
      id: 'credits',
      head: 'Kredit layanan',
      blocks: ['Jika target tidak terpenuhi, kredit diberikan sesuai tingkat kekurangan: 10% bila ketersediaan 99,0% atau lebih, tetapi di bawah 99,9%; 25% bila di bawah 99,0%.']
    },
    {
      id: 'exclusions',
      head: 'Pengecualian',
      blocks: ['Force majeure, gangguan pihak ketiga (payment gateway), dan penyalahgunaan di luar cakupan.']
    },
    {
      id: 'support',
      head: 'Dukungan',
      blocks: ['Waktu tanggap sesuai tingkat keparahan; insiden kritis ditangani oleh on-call.']
    },
    {
      id: 'maintenance',
      head: 'Pemeliharaan',
      blocks: ['Pemeliharaan terjadwal diberitahukan sebelumnya dan diupayakan di luar jam sibuk.']
    },
    contact
  ]
};

export const aup = {
  meta: {
    title: 'Kebijakan penggunaan yang dapat diterima · Efolusi Pay',
    description: 'Untuk apa Efolusi Pay tidak boleh dipakai, dan apa yang terjadi bila kebijakan ini dilanggar.'
  },
  title: 'Kebijakan penggunaan yang dapat diterima Efolusi Pay (AUP)',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Daftar isi',
  intro: [`${DRAFT} Anda dilarang memakai Layanan untuk:`],
  sections: [
    {
      id: 'prohibited',
      head: 'Aktivitas terlarang',
      blocks: [
        {
          ul: [
            'Transaksi ilegal, pencucian uang, atau pendanaan terorisme.',
            'Barang/jasa terlarang menurut hukum atau aturan gateway.',
            'Penipuan, penyalahgunaan kartu, atau manipulasi transaksi.',
            'Upaya membobol keamanan, penyalahgunaan API, atau serangan (DoS, injeksi).',
            'Penggunaan yang melanggar hak kekayaan intelektual pihak lain.'
          ]
        }
      ]
    },
    {
      id: 'enforcement',
      head: 'Penegakan',
      blocks: ['Pelanggaran dapat berujung penangguhan atau penghentian, dan pelaporan ke regulator/penegak hukum bila diwajibkan.']
    },
    contact
  ]
};

export const cookie = {
  meta: {
    title: 'Kebijakan cookie · Efolusi Pay',
    description: 'Cookie apa yang dipakai Efolusi Pay, mana yang opsional, dan cara menolak yang opsional.'
  },
  title: 'Kebijakan cookie Efolusi Pay',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Daftar isi',
  intro: [
    DRAFT,
    'Untuk cookie di efolusi.com dan my.efolusi.com, lihat [Cookie dan penyimpanan browser](/{lang}/privacy#cookies) di pemberitahuan privasi platform.'
  ],
  sections: [
    {
      id: 'use',
      head: 'Penggunaan cookie',
      blocks: ['Situs publik Pay mengutamakan tanpa cookie pihak ketiga. Analitik yang dipakai bersifat privacy-first tanpa PII dan dipasang setelah persetujuan.']
    },
    {
      id: 'types',
      head: 'Jenis cookie',
      blocks: [
        {
          ul: [
            '**Esensial:** diperlukan untuk fungsi dasar situs.',
            '**Analitik (opsional):** hanya aktif setelah Anda menyetujui.'
          ]
        }
      ]
    },
    {
      id: 'control',
      head: 'Kontrol',
      blocks: ['Anda dapat menolak cookie non-esensial melalui banner persetujuan; menolak tidak mengganggu fungsi inti.']
    },
    contact
  ]
};

export const trust = {
  meta: {
    title: 'Keamanan dan kepercayaan · Efolusi Pay',
    description: 'Kontrol keamanan, cakupan data kartu, dan daftar sub-processor Efolusi Pay.'
  },
  title: 'Keamanan dan kepercayaan Efolusi Pay',
  metaLine: TRUST_META_LINE,
  contentsHead: 'Daftar isi',
  intro: ['Bagaimana Pay menjaga data dan dana: ringkasan kontrol keamanan, cakupan PCI, dan daftar sub-processor.'],
  sections: [
    {
      id: 'security-controls',
      head: 'Kontrol keamanan',
      blocks: [
        {
          ul: [
            '**Tanpa data kartu (PCI DSS SAQ-A).** Pay memakai hosted checkout/tokenization gateway; nomor kartu tak pernah menyentuh sistem kami.',
            '**HMAC dua arah.** Request produk dan webhook keluar sama-sama ditandatangani (HMAC-SHA256), dengan perlindungan replay berbasis timestamp.',
            '**Enkripsi.** TLS in-transit; kredensial & PII terenkripsi at-rest; backup AES-256-GCM.',
            '**SSRF guard.** Callback URL divalidasi + resolusi DNS dicek; IP privat/loopback/metadata diblokir.',
            '**Isolasi tenant.** Setiap query ter-scope product_id; idempotency-key ter-scope per produk.',
            '**Audit log immutable.** Aksi privileged (pengembalian dana atau refund, ubah config, rotasi, disable-provider) tercatat append-only.',
            '**Least privilege & rate limit.** Kuota per-produk & per-IP; token produk ter-scope.',
            '**Integritas dana.** Ledger double-entry (Σdebit==Σkredit), guard anti pengembalian dana ganda atau berlebih & anti-overdraw payout.'
          ]
        }
      ]
    },
    {
      id: 'sub-processors',
      head: 'Daftar sub-processor',
      blocks: [
        {
          table: {
            head: ['Pihak', 'Tujuan', 'Wilayah'],
            rows: [
              ['Contabo', 'Server yang menjalankan API Pay dan database-nya', 'Jerman'],
              ['Cloudflare', 'Perlindungan dan pengiriman API Pay, serta salinan kedua backup', 'Jaringan seluruh dunia; backup di Eropa'],
              ['Resend', 'Peringatan operasional ke tim Efolusi', 'Amerika Serikat']
            ]
          }
        },
        'Daftar dapat berubah; perubahan material diberitahukan sesuai DPA. Halaman kepercayaan ini bersifat ringkasan, bukan pengganti dokumen legal.'
      ]
    },
    contact
  ]
};

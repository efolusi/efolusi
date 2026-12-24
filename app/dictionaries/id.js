import * as legal from './legal-id.js';

const id = {
  htmlLang: 'id',
  ogLocale: 'id_ID',

  notFound: {
    meta: 'Halaman tidak ditemukan · Efolusi',
    code: 'Galat 404',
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
      title: 'Karier di Efolusi: cara kami bekerja dan cara menyapa',
      description:
        'Bekerja bersama perusahaan perangkat lunak dari Indonesia yang membangun dan menjalankan produknya sendiri, dengan kepemilikan nyata dari kode sampai server.'
    },
    heroA: 'Peduli pada cara perangkat lunak dibangun?',
    heroEm: 'Mari bicara',
    lede: 'Kami suka orang yang membangun hal berguna. Saat ini tidak ada posisi terbuka, tetapi Anda tetap bisa menyapa. Orang-orang terbaik yang pernah bekerja dengan kami hampir tidak pernah pas persis dengan sebuah lowongan.',
    whatTitleA: 'Rasanya',
    whatTitleEm: 'kerja di sini',
    whatTitleB: '',
    perks: [
      [
        'key',
        'Kepemilikan nyata',
        'Setiap produk dibangun oleh satu tim yang menjalankan semuanya, dari kode sampai server. Anda akan merilis hal yang dipakai orang di bulan yang sama.'
      ],
      [
        'globe',
        'Bekerja daring',
        'Kami di Indonesia dan bekerja daring. Kami peduli apa yang Anda rilis, bukan jam berapa Anda daring.'
      ],
      [
        'git-pull-request',
        'Sedikit proses, lebih banyak membangun',
        'Code review sungguhan. Design review sungguhan. "Cukup baik" memang harus baik, bukan sekadar centang.'
      ],
      ['trending-up', 'Portofolio yang tumbuh', 'Produk baru berarti masalah baru yang perlu digali, bukan diabaikan tanpa solusi.']
    ],
    rolesTitle: 'Saat ini tidak ada posisi terbuka',
    rolesBody: 'Kalau Anda suka cara kami bekerja, Anda tetap bisa menulis dan menyapa kami.',
    reachOut: 'Sapa kami',
    askTitle: 'Yang bisa Anda ceritakan',
    askItems: [
      ['code', 'Apa yang sudah Anda bangun'],
      ['rocket', 'Apa yang ingin Anda bangun berikutnya'],
      ['github', 'Tempat kami bisa melihatnya: portofolio atau repo, bukan CV panjang']
    ],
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
    bbUpdated: 'Dibaca langsung dari BNB Smart Chain',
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
    closerBody: 'Kerja sama, integrasi, atau apa pun soal token. Tulis kepada kami dan akan dibaca oleh orang sungguhan.',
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

  privacy: legal.privacy,
  terms: legal.terms,
  dpa: legal.dpa,
  sla: legal.sla,
  aup: legal.aup,
  cookie: legal.cookie,
  trust: legal.trust
};

export default id;

/* Halaman karier seperti yang tayang saat tidak ada lowongan (origin/main, 2026-12-26). Ditampilkan selama sakelar
   lamaran mati (APPLY_FORM_ON di app/lib/careers.mjs) dan dihapus saat sakelar itu menyala untuk seterusnya. */
export const careersClosed = {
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
};

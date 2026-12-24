/* The words of the consent bar and of its footer entry, English and Indonesian. A product site copies them as they
   are, so every Efolusi site asks the same question in the same words. `body` is the text on wide screens; `bodyPhone`, the same three facts
   without the reason, is the text at phone widths (consent.css shows one of the two). */
export const CONSENT_COPY = {
  en: {
    region: 'Cookie choice',
    title: 'Allow Google Analytics?',
    body: 'If you accept, Google Analytics sets cookies and sends Google which pages you view and what you do on them, so we can see what helps. If you decline, nothing is sent to Google. You can change this at any time under Cookie settings at the bottom of the page.',
    bodyPhone: 'If you accept, Google sets a cookie and receives the pages you open and what you do there. If you decline, nothing is sent. Change it any time in Cookie settings.',
    privacy: 'Privacy notice',
    decline: 'Decline',
    accept: 'Accept',
    current: { granted: 'Your choice now: accepted.', denied: 'Your choice now: declined.' },
    settings: 'Cookie settings'
  },
  id: {
    region: 'Pilihan cookie',
    title: 'Izinkan Google Analytics?',
    body: 'Jika Anda setuju, Google Analytics memasang cookie dan mengirim ke Google halaman yang Anda buka dan apa yang Anda lakukan di sana, agar kami tahu bagian mana yang berguna. Jika Anda menolak, tidak ada yang dikirim ke Google. Anda bisa mengubah pilihan ini kapan saja lewat Pengaturan cookie di bagian bawah halaman.',
    bodyPhone: 'Jika setuju, Google memasang cookie dan menerima halaman yang Anda buka serta apa yang Anda lakukan di sana. Jika menolak, tidak ada yang dikirim. Ubah kapan saja di Pengaturan cookie.',
    privacy: 'Pemberitahuan privasi',
    decline: 'Tolak',
    accept: 'Setuju',
    current: { granted: 'Pilihan Anda sekarang: setuju.', denied: 'Pilihan Anda sekarang: menolak.' },
    settings: 'Pengaturan cookie'
  }
};

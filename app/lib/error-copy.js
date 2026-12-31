/* The words of the error pages (app/[lang]/error.js, app/global-error.js). They stand apart from the dictionaries because every page loads
   that file up front: importing a dictionary there would send all its text to every reader. */
export const ERROR_COPY = {
  en: {
    code: 'Error',
    title: 'This page did not load',
    body: 'Something went wrong while showing this page. Try again, or go back to the home page.',
    retry: 'Try again',
    home: 'Back to home'
  },
  id: {
    code: 'Error',
    title: 'Halaman ini gagal dimuat',
    body: 'Ada kesalahan saat menampilkan halaman ini. Coba lagi, atau kembali ke beranda.',
    retry: 'Coba lagi',
    home: 'Kembali ke beranda'
  }
};

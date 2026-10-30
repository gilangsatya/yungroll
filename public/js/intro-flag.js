/* Dimuat sinkron di <head> beranda (pengganti skrip inline agar CSP tanpa 'unsafe-inline'):
   pasang kelas intro-on hanya bila pembuka kuis belum pernah dilihat di sesi ini, supaya tidak berkedip. */
try { if (!sessionStorage.getItem('yr-quiz') && !location.hash) document.documentElement.classList.add('intro-on'); } catch (e) { /* tanpa penyimpanan: lewati */ }

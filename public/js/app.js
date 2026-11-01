// YUNGROLL — LOGIKA TOKO (katalog, detail, rental, pencarian, checkout Midtrans Sandbox). Efek tampilan ada di js/effects.js; peta lengkap di docs/CODE_MAP.md.
(() => {
  'use strict';
  const $=(q,root=document)=>root.querySelector(q), $$=(q,root=document)=>[...root.querySelectorAll(q)];
  const products=window.YR_PRODUCTS||[],rentals=window.YR_RENTALS||[];
  const rupiah=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const image=name=>'assets/'+encodeURIComponent(name).replace(/%2F/ig,'/');
  const params=new URLSearchParams(location.search);
  const isShared=Boolean(document.body.dataset.shared);
  const designs=['archive','daydream','flash','pop','bold'];
  if(isShared){document.body.dataset.theme='flash';}
  const theme=document.body.dataset.theme||'archive';
  const goHome='index.html';
  $$('.wordmark').forEach(a=>{if(a.closest('.footer'))return;a.href=goHome;});
  // In each design, keep navigation consistent with the selected homepage.
  $$('.nav-main a').forEach(a=>{if(a.classList.contains('active'))a.setAttribute('aria-current','page');});
  const mobile=$('[data-mobile-toggle]'),mainNav=$('#mainNav');
  const closeMobileMenu=()=>{mobile?.setAttribute('aria-expanded','false');mainNav?.classList.remove('is-open');};
  mobile?.addEventListener('click',()=>{const open=mobile.getAttribute('aria-expanded')==='true';mobile.setAttribute('aria-expanded',String(!open));mainNav?.classList.toggle('is-open',!open);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMobileMenu();});
  document.addEventListener('click',e=>{if(mainNav?.classList.contains('is-open')&&!e.target.closest('.navbar'))closeMobileMenu();});
  function toast(message){const el=$('#toast');if(!el)return;el.textContent=message;el.classList.add('is-visible');clearTimeout(window._yrToast);window._yrToast=setTimeout(()=>el.classList.remove('is-visible'),3600);}
  const searchModal=$('#site-search');
  $$('[data-search-open]').forEach(el=>el.addEventListener('click',()=>{if(!searchModal)return;searchModal.showModal();$('#global-search-input')?.focus();}));
  $('[data-close-modal]')?.addEventListener('click',()=>searchModal?.close());
  searchModal?.addEventListener('click',e=>{if(e.target===searchModal)searchModal.close();});
  $('#global-search-input')?.addEventListener('input',e=>{
    const q=e.target.value.trim().toLowerCase();const matches=q?products.filter(p=>(p.brand+' '+p.model).toLowerCase().includes(q)).slice(0,5):[];
    $('#global-suggestions').innerHTML=matches.map(p=>`<a href="camera.html?id=${encodeURIComponent(p.id)}"><img src="${image(p.img)}" alt=""><span>${esc(p.brand)} ${esc(p.model)}</span><b>→</b></a>`).join('')||'<p>Masukkan nama merek atau model untuk melihat saran kamera.</p>';
  });
  // Kartu tanpa kotak: foto di atas putih, lalu label unit, nama, harga, dan status sebagai teks kecil bertitik warna.
  const uniq=(arr,k)=>[...new Set(arr.map(p=>p[k]).filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y)));
/* Pil filter dinamis (merek/warna) dari data unit; satu pilihan aktif, 'all' = semua. */
function pills(node,values,all,onPick){if(!node)return{ok:()=>true,reset(){}};let cur='all';node.hidden=!values.length;const draw=()=>{node.innerHTML=[['all',all],...values.map(v=>[v,v])].map(([v,l])=>`<button class="pill${cur===v?' active':''}" type="button" aria-pressed="${cur===v}" data-v="${esc(v)}">${esc(l)}</button>`).join('');};draw();node.addEventListener('click',e=>{const b=e.target.closest('.pill');if(!b)return;cur=b.dataset.v;draw();onPick();});return{ok:v=>cur==='all'||String(v||'').toLowerCase()===cur.toLowerCase(),reset(){cur='all';draw();}};}
const productCard=p=>`<article class="item-card"><a class="item-art" href="camera.html?id=${encodeURIComponent(p.id)}" tabindex="-1" aria-hidden="true"><img src="${image(p.img)}" loading="lazy" alt=""></a><div class="card-data"><span class="state-label" data-status="${esc(p.status)}">${p.status==='Ready'?'Ready':p.status==='Sold'?'Sold':'On hold'}</span><h3>${esc(p.brand)} ${esc(p.model)}</h3><span class="card-price">${rupiah(p.price)}</span><a class="v3-box-btn card-cta" href="camera.html?id=${encodeURIComponent(p.id)}">View details<span class="visually-hidden"> ${esc(p.brand)} ${esc(p.model)}</span></a></div></article>`;
  function mountProducts(node,arr){if(node)node.innerHTML=arr.map(productCard).join('');}
  const finder=$('#homeProducts');
  if(finder){const search=$('#homeSearch'),sort=$('#homeSort');const fb=pills($('#homeBrandPills'),uniq(products,'brand'),'All brands',()=>update()),fc=pills($('#homeColorPills'),uniq(products,'color'),'All colors',()=>update());function update(){let a=products.filter(p=>fb.ok(p.brand)&&fc.ok(p.color)&&(p.brand+' '+p.model).toLowerCase().includes(search.value.trim().toLowerCase()));if(sort.value==='low')a.sort((x,y)=>x.price-y.price);if(sort.value==='high')a.sort((x,y)=>y.price-x.price);mountProducts(finder,a);$('#homeEmpty').hidden=a.length!==0;$('#homeCount').textContent=`${a.length} kamera ditemukan`;}
    search.addEventListener('input',update);sort.addEventListener('change',update);update();}
  const shop=$('#shopProducts');if(shop){const search=$('#shopSearch'),price=$('#shopPrice'),sort=$('#shopSort');const fb=pills($('#shopBrandPills'),uniq(products,'brand'),'All brands',()=>render()),fc=pills($('#shopColorPills'),uniq(products,'color'),'All colors',()=>render());const filters=$('#advancedFilters');$('#moreFilters')?.addEventListener('click',()=>{filters.hidden=!filters.hidden;$('#moreFilters').setAttribute('aria-expanded',String(!filters.hidden));});const query=params.get('search');if(query)search.value=query;
    function render(){let arr=products.filter(p=>{const text=(p.brand+' '+p.model).toLowerCase(),q=search.value.trim().toLowerCase();return(!q||text.includes(q))&&fb.ok(p.brand)&&fc.ok(p.color)&&(price.value==='all'||(price.value==='low'&&p.price<1700000)||(price.value==='mid'&&p.price>=1700000&&p.price<=2000000)||(price.value==='high'&&p.price>2000000));});if(sort.value==='low')arr.sort((a,b)=>a.price-b.price);if(sort.value==='high')arr.sort((a,b)=>b.price-a.price);mountProducts(shop,arr);$('#shopCount').textContent=`${arr.length} UNIT`;$('#shopEmpty').hidden=!!arr.length;}
    [search,price,sort].forEach(n=>n.addEventListener('input',render));$('#resetShop')?.addEventListener('click',()=>{search.value='';price.value='all';sort.value='default';fb.reset();fc.reset();render();});render();}
  // Foto contoh hasil jepretan digicam (assets/photos/). Dimensi dipakai agar tembok galeri tidak bergeser saat gambar termuat.
  const galleryPhotos=[
    {f:'photos/hasil-19.jpeg',w:1280,h:960,label:'Di antara tanaman',alt:'Perempuan berbaju putih berdiri di halaman dengan semak hijau'},
    {f:'photos/hasil-14.jpeg',w:960,h:1280,label:'Suapan pertama',alt:'Perempuan berkacamata menyuapkan makanan dengan garpu di depan dinding kuning'},
    {f:'photos/hasil-20.jpeg',w:960,h:1280,label:'Tepi laut',alt:'Perempuan berbaju putih bersandar di batu tepi laut dengan langit berkabut'},
    {f:'photos/hasil-23.jpeg',w:960,h:1280,label:'Kucing di malam hari',alt:'Kucing jingga diangkat seseorang pada malam hari'},
    {f:'photos/hasil-12.jpeg',w:1280,h:960,label:'Kucing jingga',alt:'Kucing jingga berada di pelukan seseorang dalam cahaya hangat'},
    {f:'photos/hasil-07.jpeg',w:960,h:1280,label:'Meja kafe',alt:'Perempuan berbaju hitam bertopang dagu di meja kafe dengan roti dan minuman hijau'},
    {f:'photos/hasil-21.jpeg',w:960,h:1280,label:'Dagu di tangan',alt:'Perempuan berkacamata bertopang dagu di kafe bernuansa kuning'},
    {f:'photos/hasil-22.jpeg',w:1280,h:960,label:'Dinding foto',alt:'Dinding penuh foto cetak di belakang lampu berkap putih'},
    {f:'photos/hasil-24.jpeg',w:1280,h:960,label:'Nasi dan lauk',alt:'Sepiring nasi dengan lauk daging dan sayur di atas meja kuning'},
    {f:'photos/hasil-16.jpeg',w:960,h:1280,label:'Minuman hijau',alt:'Perempuan berkacamata memegang minuman hijau di dapur kafe'},
    {f:'photos/hasil-03.jpeg',w:1280,h:960,label:'Kafe dan bola disko',alt:'Sudut kafe dengan lampu gantung, bola disko, dan tanaman palem'},
    {f:'photos/hasil-06.jpeg',w:1280,h:960,label:'Dinding karang',alt:'Perempuan berbaju putih berdiri di depan dinding karang keemasan'},
    {f:'photos/hasil-15.jpeg',w:1280,h:960,label:'Dinding kaca',alt:'Pria berambut ikal berblazer kotak di depan dinding bata kaca'},
    {f:'photos/hasil-17.jpeg',w:960,h:1280,label:'Taman putih',alt:'Perempuan berbaju putih berdiri di taman hijau dengan bunga kuning di tasnya'},
    {f:'photos/hasil-05.jpeg',w:960,h:1280,label:'Tanaman di cahaya hangat',alt:'Pot tanaman berbentuk wajah di atas ubin putih dengan cahaya hangat di tirai'},
    {f:'photos/hasil-10.jpeg',w:1280,h:960,label:'Langit malam',alt:'Perempuan berbaju putih berdiri di pantai di bawah langit senja yang gelap'},
    {f:'photos/hasil-04.jpeg',w:1280,h:960,label:'Potret di celah karang',alt:'Potret dekat perempuan berbaju rajut biru muda di antara dinding karang'},
    {f:'photos/hasil-13.jpeg',w:1280,h:960,label:'Siluet senja',alt:'Potret pria berbaju putih dengan wajah terang berlebih di depan langit senja yang gelap'},
    {f:'photos/hasil-18.jpeg',w:960,h:1280,label:'Pantai senja',alt:'Seseorang menoleh di pantai dengan langit senja dan ombak di belakangnya'},
    {f:'photos/hasil-09.jpeg',w:1280,h:960,label:'Cahaya dari celah',alt:'Perempuan menoleh ke samping di celah karang dengan cahaya terang di belakangnya'},
    {f:'photos/hasil-08.jpeg',w:1280,h:960,label:'Celah karang',alt:'Perempuan membuka kedua telapak tangan di depan wajah di antara dua dinding karang'},
    {f:'photos/hasil-02.jpeg',w:1280,h:960,label:'Batu berlumut',alt:'Perempuan duduk di batu berlumut di pantai dengan pondok beratap jerami di belakangnya'},
    {f:'photos/hasil-11.jpeg',w:1280,h:960,label:'Makan siang di kafe',alt:'Pria berambut ikal duduk di depan kafe menyantap pizza di atas piring'}
  ];
  const carouselPick=['photos/hasil-14.jpeg','photos/hasil-18.jpeg','photos/hasil-19.jpeg','photos/hasil-15.jpeg','photos/hasil-03.jpeg'];const homeRow=$('#homeGalleryRow');
  if(homeRow)homeRow.innerHTML=carouselPick.map(f=>{const p=galleryPhotos.find(x=>x.f===f);return `<li class="v3-cslide"><img src="${image(p.f)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" alt="${esc(p.alt)}"></li>`;}).join('');
  // Rental availability is confirmed manually; do not render simulated calendar dates.
  const rentGrid=$('#rentalProducts');if(rentGrid){const search=$('#rentalSearch');const fb=pills($('#rentBrandPills'),uniq(rentals,'brand'),'All brands',()=>render());function render(){const r=rentals.filter(p=>fb.ok(p.brand)&&(p.brand+' '+p.model).toLowerCase().includes(search.value.toLowerCase()));rentGrid.innerHTML=r.map(p=>`<article class="rental-card"><div class="rental-card-img"><img src="${image(p.img)}" alt="Foto ${esc(p.brand)} ${esc(p.model)}"><span data-status="${esc(p.status)}">${esc(p.status)}</span></div><div class="rental-card-text"><small>RENTAL / UNIT TERPISAH</small><h3>${esc(p.brand)} ${esc(p.model)}</h3><p>${rupiah(p.rate)} <span>/ hari · harga contoh</span></p><a href="#rentalAvailability" class="outline-link">Info jadwal ↓</a></div></article>`).join('')||'<p>Tidak ada kamera rental yang cocok.</p>';}search?.addEventListener('input',render);render();}
  const wall=$('#galleryWall');if(wall)wall.innerHTML=galleryPhotos.map((p,i)=>`<figure class="gallery-cell" data-label="${esc(p.label)}"><img src="${image(p.f)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" alt="${esc(p.alt)}"></figure>`).join('');
  // Detailed unit gallery and lightbox (arrow keys + swipe for mobile).
  let lightboxImages=[],lightboxAt=0;const lightbox=$('#lightbox');
  const queryId=params.get('id');if($('#productDetail')){const p=products.find(v=>v.id===queryId),mount=$('#productDetail');if(!p){mount.innerHTML='<div class="not-found"><h1>Kamera tidak ditemukan.</h1><a href="shop.html">← Kembali ke katalog</a></div>';$$('.detail-gallery-section').forEach(e=>e.hidden=true);}
    else{mount.innerHTML=`<div class="detail-visual"><img src="${image(p.img)}" alt="Foto ${esc(p.brand)} ${esc(p.model)}"></div><div class="detail-info"><p class="eyebrow">YUNGROLL / UNIT ${esc(p.id)}</p><h1>${esc(p.brand)}<br>${esc(p.model)}</h1><span class="status-detail" data-status="${esc(p.status)}">${p.status==='Ready'?'Tersedia':p.status==='Sold'?'Terjual':esc(p.status)}</span><p class="detail-price">${rupiah(p.price)}</p><h2 class="condition-heading">Deskripsi kondisi</h2><p class="detail-condition">${esc(p.condition||'Deskripsi kondisi belum ditambahkan.')}</p>${p.status==='Ready'?`<a class="pill-dark full-cta" href="checkout.html?product=${encodeURIComponent(p.id)}">Beli unit ini →</a>`:'<span class="disabled-cta">Unit tidak tersedia untuk checkout</span>'}</div>`;
    const conditionNames=['Bodi depan','Bodi atas','Bodi belakang','Layar dan tes fungsi'];const conditionImgs=[0,1,2,3].map(i=>p.conditionPhotos?.[i]||'camera-angle-placeholder.svg');$('#conditionGrid').innerHTML=conditionNames.map((n,i)=>`<button type="button" class="condition-photo photo-open" data-photo-src="${image(conditionImgs[i])}" aria-label="${p.conditionPhotos?.[i]?'Perbesar foto':'Perbesar slot'} ${n}"><img src="${image(conditionImgs[i])}" alt="${p.conditionPhotos?.[i]?`Foto kondisi ${n}`:`Slot foto ${n} belum diisi`}"><span class="condition-caption">${n}</span></button>`).join('');$('#sampleGrid').innerHTML=p.shots.map((name,i)=>`<button class="sample-photo photo-open" type="button" data-photo-src="${image(name)}" aria-label="Perbesar hasil foto ${i+1}"><img src="${image(name)}" alt="Contoh hasil foto ${i+1}"></button>`).join('');lightboxImages=[...$$('.photo-open')].map(e=>e.dataset.photoSrc);$$('.photo-open').forEach((e,i)=>e.addEventListener('click',()=>{lightboxAt=i;showLightbox();lightbox?.showModal();}));}}
  function showLightbox(){const img=$('#lightboxImage');if(!img)return;img.src=lightboxImages[lightboxAt];$('#lightboxCount').textContent=`${lightboxAt+1} / ${lightboxImages.length}`;}function advance(delta){if(!lightboxImages.length)return;lightboxAt=(lightboxAt+delta+lightboxImages.length)%lightboxImages.length;showLightbox();}$$('[data-lightbox-close]').forEach(b=>b.addEventListener('click',()=>lightbox?.close()));$('[data-lightbox-next]')?.addEventListener('click',()=>advance(1));$('[data-lightbox-prev]')?.addEventListener('click',()=>advance(-1));document.addEventListener('keydown',e=>{if(!lightbox?.open)return;if(e.key==='ArrowRight')advance(1);if(e.key==='ArrowLeft')advance(-1);});let touchX=0;lightbox?.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].screenX;},{passive:true});lightbox?.addEventListener('touchend',e=>{const d=e.changedTouches[0].screenX-touchX;if(Math.abs(d)>40)advance(d>0?-1:1);},{passive:true});
  // Checkout / Midtrans SANDBOX ONLY. Client callbacks never prove payment success.
  const checkoutForm=$('#checkoutForm');
  if(checkoutForm){
    const p=products.find(v=>v.id===params.get('product'));
    const card=$('#checkoutProduct'),subtotal=$('#summarySubtotal'),shipping=$('#summaryShipping'),total=$('#summaryTotal');
    const area=$('#areaSearch'),results=$('#areaList'),areaStatus=$('#areaStatus'),resultBox=$('#shippingResult'),getRates=$('#getRates');
    const payBtn=$('#payWithMidtrans'),message=$('#paymentStatus'),configMessage=$('#sandboxConfigStatus');
    let selectedArea=null,selectedRate=null,searchTimer=0,searchSeq=0,rateSeq=0,working=false,sandboxReady=false,lastOrder=null;
    let cooldownUntil=0,cooldownTimer=null;
    const lastOrderKey='yr-sandbox-last-order-v9-2';
    try{const stored=sessionStorage.getItem(lastOrderKey);if(/^[A-Za-z0-9_.~-]{1,50}$/.test(stored||''))lastOrder=stored;}catch{}
    if(lastOrder){const statusBtn=$('#checkPaymentStatus');if(statusBtn){statusBtn.hidden=false;statusBtn.disabled=false;}}
    const endpoint='/api/midtrans/config';
    if(!p||p.status!=='Ready'){
      card.innerHTML='<p>Unit tidak ditemukan atau tidak tersedia. Silakan pilih unit Ready dari katalog jual.</p>';
      getRates.disabled=true;checkoutForm.querySelectorAll('input, textarea').forEach(x=>x.disabled=true);
    } else {
      card.innerHTML=`<div class="checkout-product"><img src="${image(p.img)}" alt="Unit kamera"><div><strong>${esc(p.brand)} ${esc(p.model)}</strong><span>1 UNIT KAMERA</span><a href="shop.html">Ganti kamera</a></div></div>`;
      subtotal.textContent=total.textContent=rupiah(p.price);
    }
    async function apiJson(response){
      const contentType=response.headers.get('content-type')||'';
      if(!contentType.includes('application/json'))throw Error('Server YUNGROLL tidak memberikan respons JSON. Buka website lewat server Wrangler/Cloudflare, jangan file://.');
      const data=await response.json();if(!response.ok||data.success===false){const err=new Error(data.error||`Kesalahan server HTTP ${response.status}`);err.reason=data.reason||'';err.retryAfterSec=Number(data.retryAfterSec)||0;err.providerCode=data.code||'';throw err;}return data;
    }
    // Petunjuk di bawah tombol bayar menyebut langkah yang masih kurang, bukan kalimat statis.
    const payHint=$('#payHint');
    const buyerReady=()=>{const f=n=>checkoutForm.elements.namedItem(n);return ['name','phone','email','emailConfirm','address'].every(n=>f(n)?.validity.valid)&&f('email').value.trim().toLowerCase()===f('emailConfirm').value.trim().toLowerCase();};
    const payHintText=()=>{
      if(!p||p.status!=='Ready')return 'Unit ini tidak bisa dibeli. Pilih unit Ready dari katalog.';
      const missing=[];if(!buyerReady())missing.push('data pembeli');if(!selectedArea)missing.push('wilayah tujuan');if(!selectedRate)missing.push('layanan pengiriman (tekan Cek ongkir)');
      if(missing.length)return `Belum lengkap: ${missing.join(' · ')}.`;
      return sandboxReady?'Semua siap. Periksa ringkasan pesanan, lalu bayar.':'Data lengkap. Menunggu koneksi Midtrans Sandbox…';
    };
    const updateButtons=()=>{const cooling=Date.now()<cooldownUntil;payBtn.disabled=working||cooling||!sandboxReady||!p||p.status!=='Ready'||!selectedArea||!selectedRate;if(payHint&&!working&&!cooling)payHint.textContent=payHintText();};
    checkoutForm.addEventListener('input',updateButtons);updateButtons();
    function setCooldown(seconds){
      cooldownUntil=Date.now()+Math.min(3600,Math.max(1,Math.ceil(seconds)))*1000;
      if(cooldownTimer)clearInterval(cooldownTimer);
      const tick=()=>{const left=Math.ceil((cooldownUntil-Date.now())/1000);if(left<=0){clearInterval(cooldownTimer);cooldownTimer=null;cooldownUntil=0;updateButtons();show('Batas percobaan sudah selesai. Boleh mencoba satu kali lagi.','payment-pending');return;}updateButtons();show(`Batas percobaan lokal. Jangan klik berulang; coba lagi dalam ${left} detik.`,'payment-pending');};
      tick();cooldownTimer=setInterval(tick,1000);
    }
    const resetRateOnly=()=>{selectedRate=null;shipping.textContent='Belum dipilih';if(p)total.textContent=rupiah(p.price);updateButtons();};
    const reset=()=>{rateSeq++;selectedArea=null;results.hidden=true;resetRateOnly();resultBox.innerHTML='<p>Ongkir perlu dihitung ulang setelah wilayah tujuan berubah.</p>';};
    async function loadSnap(clientKey,url){
      if(window.snap?.pay)return;
      if(!/^https:\/\/app\.sandbox\.midtrans\.com\/snap\/snap\.js$/.test(url))throw Error('URL Snap Sandbox tidak sesuai.');
      await new Promise((resolve,reject)=>{
        const sc=document.createElement('script');sc.src=url;sc.setAttribute('data-client-key',clientKey);sc.onload=resolve;sc.onerror=()=>reject(Error('Gagal memuat Snap.js. Periksa koneksi atau pemblokir script.'));document.head.append(sc);
      });
      if(!window.snap?.pay)throw Error('Snap.js tidak aktif. Periksa pengaturan browser.');
    }
    fetch(endpoint,{cache:'no-store'}).then(apiJson).then(async cfg=>{
      if(!cfg.sandbox||!cfg.configured){configMessage.textContent='Midtrans Sandbox belum terhubung. Isi MIDTRANS_CLIENT_KEY dan MIDTRANS_SERVER_KEY di .env, lalu restart server.';return;}
      let popupAvailable=true;
      try{await loadSnap(cfg.clientKey,cfg.snapScript);}catch{popupAvailable=false;}
      sandboxReady=true;
      configMessage.textContent=popupAvailable?'Konfigurasi Sandbox terbaca. Key baru akan diuji oleh Midtrans saat tombol pembayaran ditekan.':'Konfigurasi Sandbox terbaca, tetapi popup Snap.js tidak dapat dimuat. Jika token berhasil dibuat, gunakan tautan pembayaran alternatif.';
      updateButtons();
    }).catch(e=>{configMessage.textContent=e.message;});
    area?.addEventListener('input',()=>{
      const q=area.value.trim();reset();clearTimeout(searchTimer);const seq=++searchSeq;
      if(q.length<3){areaStatus.textContent='Ketik minimal 3 karakter.';return;}
      areaStatus.textContent='Mencari wilayah…';
      searchTimer=setTimeout(async()=>{
        try {
          const data=await apiJson(await fetch('/api/areas?q='+encodeURIComponent(q)));
          if(seq!==searchSeq)return;
          const arr=data.areas||[];
          results.innerHTML=arr.map((a,i)=>`<button type="button" data-area-index="${i}"><strong>${esc(a.name)}</strong><span>${esc(a.postalCode)}</span></button>`).join('')||'<p>Tidak ada wilayah cocok. Coba nama kecamatan atau kode pos.</p>';
          results.hidden=false;
          $$('[data-area-index]',results).forEach(button=>button.addEventListener('click',()=>{
            selectedArea=arr[Number(button.dataset.areaIndex)];area.value=selectedArea.name;results.hidden=true;
            areaStatus.textContent=`Area terpilih · ${selectedArea.name} (${selectedArea.postalCode||'kode pos tidak tersedia'}).`;
            resetRateOnly();resultBox.innerHTML='<p>Pilih "Cek ongkir" untuk menampilkan layanan pengiriman.</p>';
          }));
          areaStatus.textContent=`${arr.length} wilayah ditemukan.`;
        }catch(e){if(seq===searchSeq){results.hidden=false;results.textContent=e.message;areaStatus.textContent='Gagal mencari area.';}}
      },360);
    });
    getRates?.addEventListener('click',async()=>{
      if(!p)return;
      if(!selectedArea){toast('Pilih wilayah dari hasil autocomplete terlebih dahulu.');area.focus();return;}
      const seq=++rateSeq;getRates.disabled=true;getRates.textContent='Sedang menghitung…';resetRateOnly();
      resultBox.innerHTML='<p>Menghitung biaya pengiriman…</p>';
      try{
        const data=await apiJson(await fetch('/api/shipping/rates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:p.id,destinationAreaId:selectedArea.id})}));
        if(seq!==rateSeq)return;
        const prices=data.pricing||[];
        if(!prices.length){resultBox.innerHTML='<p>Tidak ada layanan pengiriman yang tersedia untuk rute ini. Coba wilayah lain.</p>';return;}
        resultBox.innerHTML=`<p class="rate-source">${prices.length} PILIHAN PENGIRIMAN</p>`+prices.map((r,i)=>`<label class="shipping-option"><input type="radio" name="shipping" value="${i}" ${i===0?'checked':''}><span><strong>${esc(r.courierName)} ${esc(r.serviceName)}</strong><small>${esc(r.duration||'Estimasi belum tersedia')}</small></span><b>${rupiah(r.price)}</b></label>`).join('')+'<p class="checkout-hint">Quote berlaku 3 menit. Periksa kembali jika kedaluwarsa.</p>';
        const setRate=i=>{selectedRate=prices[i];shipping.textContent=rupiah(selectedRate.price);total.textContent=rupiah(p.price+selectedRate.price);updateButtons();};
        setRate(0);$$('[name="shipping"]',resultBox).forEach(b=>b.addEventListener('change',()=>setRate(Number(b.value))));
      }catch(e){resultBox.innerHTML=`<p class="error-message">${esc(e.message)}</p>`;}finally{getRates.disabled=false;getRates.textContent='Segarkan ongkir';}
    });
    function show(text,style=''){message.className='payment-status '+style;message.textContent=text;}
    async function checkStatus(orderId){
      show('Memeriksa status langsung dari Midtrans Sandbox…');
      try{
        const d=await apiJson(await fetch(`/api/midtrans/orders/${encodeURIComponent(orderId)}/status`,{cache:'no-store'}));
        const st=d.order.status;
        if(st==='paid'){
          const state=d.order.emailReceipt||'not_sent';
          const detail=d.order.receiptMessage?` Detail email: ${d.order.receiptMessage}`:'';
          const note=state==='accepted'?' Receipt diterima Resend (belum tentu masuk Inbox).':state==='failed'?` Email gagal. Cek Admin dan Resend sebelum mencoba ulang.${detail}`:state==='sending'?' Email sedang diproses.':` Email belum terkirim.${detail||(d.emailReady===false?' Konfigurasi belum siap: '+(d.emailMissing||[]).join(', '):' Cek konfigurasi Resend dan alamat penerima di Admin.')}`;
          show(`Pembayaran Sandbox terverifikasi: LUNAS. Order: ${orderId}. Ini bukan pembayaran nyata.${note}`,'payment-ok');
        }
        else if(st==='pending'||st==='review')show(`Status pembayaran: ${st.toUpperCase()}. Order: ${orderId}. Coba cek lagi setelah menyelesaikan simulasi.`,'payment-pending');
        else show(`Status transaksi: ${st.toUpperCase()}. Order: ${orderId}.`,'payment-pending');
      }catch(e){show(`Status belum dapat diverifikasi: ${e.message}. Order: ${orderId}.`,'payment-pending');}
    }
    async function startPayment(route,body){
      if(working||!sandboxReady)return;
      working=true;updateButtons();show('Meminta token pembayaran dari server…');
      try{
        const d=await apiJson(await fetch(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}));
        lastOrder=d.orderId;
        try{sessionStorage.setItem(lastOrderKey,lastOrder);}catch{}
        const statusButton=$('#checkPaymentStatus');statusButton.hidden=false;statusButton.disabled=false;
        const alternative=$('#midtransRedirectFallback');
        if(alternative&&/^https:\/\/app\.sandbox\.midtrans\.com\//.test(d.redirectUrl||'')){alternative.href=d.redirectUrl;alternative.hidden=false;}
        show(`Order Sandbox: ${d.orderId} · ${rupiah(d.amount)}. Buka pilihan pembayaran…`);
        if(window.snap?.pay){
          window.snap.pay(d.token,{
            onSuccess:()=>checkStatus(d.orderId),
            onPending:()=>checkStatus(d.orderId),
            onError:()=>show(`Jendela pembayaran mengalami masalah. Order: ${d.orderId}. Gunakan tautan alternatif atau Periksa status.`,'payment-pending'),
            onClose:()=>show(`Jendela pembayaran ditutup. Jika pembayaran sudah dilakukan, periksa status order ${d.orderId}.`,'payment-pending')
          });
        }else show('Popup Snap.js tidak tersedia. Klik "Buka halaman pembayaran Midtrans" di bawah untuk melanjutkan Sandbox.','payment-pending');
      }catch(e){if(e.retryAfterSec){setCooldown(e.retryAfterSec);}else{show(e.message,'payment-error');}}
      finally{working=false;updateButtons();}
    }
    $('#checkPaymentStatus')?.addEventListener('click',()=>{if(lastOrder)checkStatus(lastOrder);});
    checkoutForm.elements.namedItem('emailConfirm')?.addEventListener('input',()=>checkoutForm.elements.namedItem('emailConfirm').setCustomValidity(''));
    checkoutForm.addEventListener('submit',e=>{
      e.preventDefault();if(!p||!selectedArea||!selectedRate){show('Pilih wilayah dan cek ongkir sebelum pembayaran.','payment-error');return;}
      if(!checkoutForm.reportValidity())return;
      const fieldEmail=checkoutForm.elements.namedItem('email'),fieldConfirm=checkoutForm.elements.namedItem('emailConfirm');
      fieldConfirm.setCustomValidity(fieldEmail.value.trim().toLowerCase()!==fieldConfirm.value.trim().toLowerCase()?'Alamat email tidak sama.':'' );
      if(!checkoutForm.reportValidity())return;
      const domain=fieldEmail.value.trim().toLowerCase().split('@')[1];
      const typo={'gmial.com':'gmail.com','gamil.com':'gmail.com','gmail.co':'gmail.com','gmail.con':'gmail.com','yaho.com':'yahoo.com','yahoo.co':'yahoo.com','outlok.com':'outlook.com'};
      if(typo[domain]&&!confirm(`Kamu menulis @${domain}. Apakah maksudnya @${typo[domain]}? Pilih Batal untuk memperbaiki, OK hanya jika alamat tadi memang benar.`))return;
      const fd=new FormData(checkoutForm);
      startPayment('/api/midtrans/create-checkout',{productId:p.id,destinationAreaId:selectedArea.id,shippingQuoteId:selectedRate.quoteId,
        name:String(fd.get('name')||''),phone:String(fd.get('phone')||''),email:String(fd.get('email')||''),emailConfirm:String(fd.get('emailConfirm')||''),address:String(fd.get('address')||''),turnstileToken:window.yrTurnstileToken||''});
    });
    fetch('/api/security/config',{cache:'no-store'}).then(r=>r.json()).then(cfg=>{
      if(!cfg.turnstileEnabled||!cfg.siteKey)return;
      const mount=$('#turnstileMount');mount.hidden=false;
      const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
      script.onload=()=>window.turnstile?.render(mount,{sitekey:cfg.siteKey,callback:token=>{window.yrTurnstileToken=token;},'expired-callback':()=>{window.yrTurnstileToken='';}});
      document.head.appendChild(script);
    }).catch(()=>{});
    updateButtons();
  }
  // Scroll-trigger reveal uses progressive enhancement and respects reduced motion.
  const reveals=$$('.item-card,.section-top,.lower-split,.guide-preview,.hero-duo,.gallery-cell,.guide-block');
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const observer=new IntersectionObserver(entries=>{for(const en of entries)if(en.isIntersecting){en.target.classList.add('visible');observer.unobserve(en.target);}}, {threshold:.06});reveals.forEach(x=>{x.classList.add('reveal-on-scroll');observer.observe(x);});}

  // Admin demo: local-only prototypes. This data is never sent to the server or shown as real inventory.
  if(document.body.dataset.page==='admin'){
    const get=(name, fallback)=>{try{return JSON.parse(localStorage.getItem(name)||'null')||fallback;}catch{return fallback;}};
    const set=(name,value)=>{try{localStorage.setItem(name,JSON.stringify(value));}catch{toast('Browser tidak mengizinkan penyimpanan lokal.');}};
    $$('.admin-demo-nav button').forEach(btn=>btn.addEventListener('click',()=>{
      $$('.admin-demo-nav button').forEach(b=>b.classList.toggle('active',b===btn));
      $$('.admin-tab-panel').forEach(p=>p.hidden=p.id!==`admin-${btn.dataset.adminTab}`);
    }));
    let demoProducts=get('yr-admin-products-v8',[]),demoGuides=get('yr-admin-guides-v8',[]),demoShips=get('yr-admin-ships-v8',[]);
    let demoRent=get('yr-admin-rent-v8',[{id:'RR-001',unit:'Rental / Canon A620',status:'Menunggu persetujuan',blocked:true},{id:'RR-002',unit:'Rental / Sony W810',status:'Menunggu persetujuan',blocked:true}]);
    function drawProducts(){const target=$('#adminProductList');target.innerHTML=demoProducts.map((p,i)=>`<article class="admin-list-item"><div><h3>${esc(p.name)} · ${rupiah(p.price)}</h3><p>${esc(p.type.toUpperCase())} · ${esc(p.status)} · ${esc(p.condition.slice(0,150))}</p></div><div><button type="button" data-demo-remove="${i}">Hapus</button></div></article>`).join('')||'<p class="checkout-hint">Belum ada unit baru di perangkat ini.</p>';$$('[data-demo-remove]',target).forEach(btn=>btn.addEventListener('click',()=>{demoProducts.splice(Number(btn.dataset.demoRemove),1);set('yr-admin-products-v8',demoProducts);drawProducts();}));}
    drawProducts();
    $('#adminPhoto').addEventListener('change',e=>{const file=e.target.files?.[0];const dest=$('#adminImagePreview');if(!file){dest.textContent='Belum ada foto.';return;}if(!file.type.startsWith('image/')){dest.textContent='Pilih file gambar.';return;}const reader=new FileReader();reader.onload=()=>{const img=document.createElement('img');img.alt='Preview cover yang dipilih';img.src=reader.result;dest.replaceChildren(img);};reader.readAsDataURL(file);});
    $('#adminProductForm').addEventListener('submit',e=>{e.preventDefault();const p={name:$('#adminProductName').value.trim(),price:Number($('#adminProductPrice').value),type:$('#adminProductKind').value,status:$('#adminProductStatus').value,condition:$('#adminProductCondition').value.trim()};if(!p.name||p.price<1||!p.condition)return;demoProducts.unshift(p);set('yr-admin-products-v8',demoProducts);e.target.reset();$('#adminImagePreview').textContent='Belum ada foto cover yang dipilih.';drawProducts();toast('Unit tersimpan di browser ini. Belum tersedia di katalog publik.');});
    function drawRental(){const target=$('#adminRentalList');target.innerHTML=demoRent.map((r,i)=>`<article class="admin-list-item"><div><h3>${esc(r.unit)}</h3><p>${esc(r.id)} · ${esc(r.status)} · ${r.blocked?'Tanggal ditahan':'Tanggal dilepas'}</p></div><div>${r.status==='Menunggu persetujuan'?`<button type="button" data-demo-approve="${i}">Setujui</button><button type="button" data-demo-reject="${i}">Tolak & lepas</button>`:''}</div></article>`).join('');$$('[data-demo-approve]',target).forEach(btn=>btn.addEventListener('click',()=>{demoRent[Number(btn.dataset.demoApprove)].status='Disetujui';set('yr-admin-rent-v8',demoRent);drawRental();}));$$('[data-demo-reject]',target).forEach(btn=>btn.addEventListener('click',()=>{let r=demoRent[Number(btn.dataset.demoReject)];r.status='Ditolak';r.blocked=false;set('yr-admin-rent-v8',demoRent);drawRental();}));}drawRental();
    function drawShips(){const target=$('#adminShipList');target.innerHTML=demoShips.map(s=>`<article class="admin-list-item"><div><h3>${esc(s.order)}</h3><p>${esc(s.status)} · Resi: ${esc(s.resi)}</p></div></article>`).join('')||'<p class="checkout-hint">Belum ada status pengiriman.</p>';}drawShips();
    $('#adminShipmentForm').addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(e.target);const record={order:fd.get('order'),resi:fd.get('resi'),status:fd.get('status')};const found=demoShips.findIndex(s=>s.order===record.order);if(found>=0)demoShips[found]=record;else demoShips.unshift(record);set('yr-admin-ships-v8',demoShips);e.target.reset();drawShips();toast('Resi tersimpan di browser ini.');});
    function drawGuides(){const target=$('#adminGuideList');target.innerHTML=demoGuides.map((g,i)=>`<article class="admin-list-item"><div><h3>${esc(g.title)}</h3><p>${esc(g.body.slice(0,160))}</p></div><div><button type="button" data-remove-guide="${i}">Hapus</button></div></article>`).join('')||'<p class="checkout-hint">Belum ada artikel demo tambahan.</p>';$$('[data-remove-guide]',target).forEach(btn=>btn.addEventListener('click',()=>{demoGuides.splice(Number(btn.dataset.removeGuide),1);set('yr-admin-guides-v8',demoGuides);drawGuides();}));}drawGuides();
    $('#adminGuideForm').addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(e.target);demoGuides.unshift({title:String(fd.get('title')),body:String(fd.get('body'))});set('yr-admin-guides-v8',demoGuides);e.target.reset();drawGuides();toast('Artikel tersimpan di browser ini dan belum diterbitkan.');});
  }
})();

# Generator diagram SRS YUNGROLL (ERD, class, sequence) -> PNG. Hanya dokumentasi akademik; tidak menyentuh source code website.
# Jalankan: powershell -ExecutionPolicy Bypass -File gen_diagrams.ps1 -Out <folder>
param([string]$Out = (Join-Path $PSScriptRoot '..\output\diagrams'))
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force -Path $Out | Out-Null

function Px($n, $b = $false) { $st = if ($b) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }; New-Object System.Drawing.Font('Arial', [single]$n, $st, [System.Drawing.GraphicsUnit]::Pixel) }
$script:ink = [System.Drawing.Brushes]::Black
$script:pen = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2)
$script:penThin = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 90, 90), 1.5)
$script:head = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(232, 232, 232))
$script:white = [System.Drawing.Brushes]::White

function New-Canvas($w, $h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.Clear([System.Drawing.Color]::White)
  return @{ bmp = $bmp; g = $g }
}
# Judul internal (baris pertama) dipotong: caption 'Gambar N.' ada di dokumen SRS.
function Save-Canvas($c, $name) {
  $c.g.Dispose(); $p = Join-Path $Out $name
  $rect = New-Object System.Drawing.Rectangle(0, 52, $c.bmp.Width, ($c.bmp.Height - 52))
  $crop = $c.bmp.Clone($rect, $c.bmp.PixelFormat)
  $crop.Save($p, [System.Drawing.Imaging.ImageFormat]::Png); $crop.Dispose(); $c.bmp.Dispose(); Write-Host "ok $name"
}

function Draw-Text($g, $text, $font, $x, $y) { $g.DrawString($text, $font, $script:ink, [single]$x, [single]$y) }
function Draw-CText($g, $text, $font, $cx, $y) { $s = $g.MeasureString($text, $font); $g.DrawString($text, $font, $script:ink, [single]($cx - $s.Width / 2), [single]$y) }
function Draw-Label($g, $text, $font, $cx, $cy) {
  $s = $g.MeasureString($text, $font)
  $g.FillRectangle($script:white, [single]($cx - $s.Width / 2), [single]($cy - $s.Height / 2), [single]$s.Width, [single]$s.Height)
  $g.DrawString($text, $font, $script:ink, [single]($cx - $s.Width / 2), [single]($cy - $s.Height / 2))
}
function Draw-Arrow($g, $x1, $y1, $x2, $y2, $dashed = $false, $open = $true) {
  $p = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2)
  if ($dashed) { $p.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash }
  if ($open) { $p.CustomEndCap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap(5, 6) }
  $g.DrawLine($p, [single]$x1, [single]$y1, [single]$x2, [single]$y2); $p.Dispose()
}

# Kotak kelas/entitas: header (judul), lalu satu atau dua kompartemen baris. Mengembalikan @{x;y;w;h}.
function Draw-Class($g, $x, $y, $w, $title, $stereo, $sec1, $sec2) {
  $fT = Px 24 $true; $fB = Px 21; $lh = 29
  if ($sec1.Count -eq 0 -and $sec2 -and $sec2.Count -gt 0) { $sec1 = $sec2; $sec2 = @() }
  $hh = if ($stereo) { 62 } else { 42 }
  $h = $hh + 12 + ($sec1.Count * $lh) + 8
  if ($sec2 -and $sec2.Count -gt 0) { $h += 12 + ($sec2.Count * $lh) }
  $g.FillRectangle($script:white, [single]$x, [single]$y, [single]$w, [single]$h)
  $g.FillRectangle($script:head, [single]$x, [single]$y, [single]$w, [single]$hh)
  $g.DrawRectangle($script:pen, [single]$x, [single]$y, [single]$w, [single]$h)
  if ($stereo) { Draw-CText $g $stereo (Px 18) ($x + $w / 2) ($y + 6); Draw-CText $g $title $fT ($x + $w / 2) ($y + 28) } else { Draw-CText $g $title $fT ($x + $w / 2) ($y + 8) }
  $g.DrawLine($script:pen, [single]$x, [single]($y + $hh), [single]($x + $w), [single]($y + $hh))
  $yy = $y + $hh + 8
  foreach ($r in $sec1) { Draw-Text $g $r $fB ($x + 12) $yy; $yy += $lh }
  if ($sec2 -and $sec2.Count -gt 0) {
    $yy += 4; $g.DrawLine($script:penThin, [single]$x, [single]$yy, [single]($x + $w), [single]$yy); $yy += 8
    foreach ($r in $sec2) { Draw-Text $g $r $fB ($x + 12) $yy; $yy += $lh }
  }
  return @{ x = $x; y = $y; w = $w; h = $h }
}
function Mid($b, $side) { switch ($side) { 'L' { @($b.x, ($b.y + $b.h / 2)) } 'R' { @(($b.x + $b.w), ($b.y + $b.h / 2)) } 'T' { @(($b.x + $b.w / 2), $b.y) } 'B' { @(($b.x + $b.w / 2), ($b.y + $b.h)) } } }
function Link($g, $a, $sa, $b, $sb, $label, $m1, $m2, $dashed = $false, $arrow = $false) {
  $p1 = Mid $a $sa; $p2 = Mid $b $sb
  Draw-Arrow $g $p1[0] $p1[1] $p2[0] $p2[1] $dashed $arrow
  $f = Px 19
  if ($m1) { $dx = $p2[0] - $p1[0]; $dy = $p2[1] - $p1[1]; $len = [math]::Sqrt($dx * $dx + $dy * $dy); Draw-Label $g $m1 $f ($p1[0] + $dx / $len * 22 + ($(if ($sa -in 'T', 'B') { 16 } else { 0 }))) ($p1[1] + $dy / $len * 22 - ($(if ($sa -in 'L', 'R') { 14 } else { 0 }))) }
  if ($m2) { $dx = $p1[0] - $p2[0]; $dy = $p1[1] - $p2[1]; $len = [math]::Sqrt($dx * $dx + $dy * $dy); Draw-Label $g $m2 $f ($p2[0] + $dx / $len * 22 + ($(if ($sb -in 'T', 'B') { 16 } else { 0 }))) ($p2[1] + $dy / $len * 22 - ($(if ($sb -in 'L', 'R') { 14 } else { 0 }))) }
  if ($label) { Draw-Label $g $label (Px 19) (($p1[0] + $p2[0]) / 2) (($p1[1] + $p2[1]) / 2) }
}

# ---------------- ERD ----------------
$c = New-Canvas 1300 1130; $g = $c.g
Draw-Text $g 'Entity Relationship Diagram Database YUNGROLL (Cloudflare D1)' (Px 26 $true) 20 12
$cam = Draw-Class $g 20 70 360 'cameras' $null @('PK  id : TEXT', 'brand : TEXT', 'model : TEXT', 'price : INTEGER', 'status : TEXT', 'published : INTEGER (0/1)', 'data_json : TEXT', 'created_at : TEXT', 'updated_at : TEXT') $null
$ord = Draw-Class $g 500 70 380 'orders' $null @('PK  order_id : TEXT', 'kind : TEXT', 'amount : INTEGER', 'FK  product_id : TEXT', 'product_name : TEXT', 'buyer_name : TEXT', 'buyer_phone : TEXT', 'buyer_email : TEXT', 'address : TEXT', 'destination_area_id : TEXT', 'shipping : INTEGER', 'status : TEXT', 'receipt_status : TEXT', 'receipt_message : TEXT', 'created_at : TEXT', 'updated_at : TEXT') $null
$rec = Draw-Class $g 1000 70 290 'receipt_attempts' $null @('PK  id : TEXT', 'FK  order_id : TEXT', 'email : TEXT', 'attempted_at : TEXT', 'status : TEXT', 'provider_id : TEXT', 'message : TEXT') $null
$shq = Draw-Class $g 20 520 360 'shipping_quotes' $null @('PK  id : TEXT', 'FK  product_id : TEXT', 'destination_area_id : TEXT', 'price : INTEGER', 'service_name : TEXT', 'expires_at : INTEGER', 'used_at : INTEGER') $null
$ly = 180
$g.DrawLine($script:pen, [single]($cam.x + $cam.w), [single]$ly, [single]$ord.x, [single]$ly)
Draw-Text $g '1' (Px 22 $true) ($cam.x + $cam.w + 8) ($ly - 30); Draw-Text $g 'N' (Px 22 $true) ($ord.x - 26) ($ly - 30); Draw-CText $g 'dibeli' (Px 19) (($cam.x + $cam.w + $ord.x) / 2) ($ly + 6)
$g.DrawLine($script:pen, [single]($ord.x + $ord.w), [single]$ly, [single]$rec.x, [single]$ly)
Draw-Text $g '1' (Px 22 $true) ($ord.x + $ord.w + 8) ($ly - 30); Draw-Text $g 'N' (Px 22 $true) ($rec.x - 26) ($ly - 30); Draw-CText $g 'dicatat' (Px 19) (($ord.x + $ord.w + $rec.x) / 2) ($ly + 6)
$g.DrawLine($script:pen, [single]($cam.x + 180), [single]($cam.y + $cam.h), [single]($shq.x + 180), [single]$shq.y)
Draw-Text $g '1' (Px 22 $true) ($cam.x + 190) ($cam.y + $cam.h + 6); Draw-Text $g 'N' (Px 22 $true) ($shq.x + 190) ($shq.y - 30); Draw-Text $g 'ditawarkan' (Px 19) ($cam.x + 190) (($cam.y + $cam.h + $shq.y) / 2 - 10)
Draw-Text $g 'Entitas pendukung (berdiri sendiri, tanpa relasi)' (Px 22 $true) 500 700
$a1 = Draw-Class $g 500 740 380 'admin_sessions' $null @('PK  id : TEXT', 'csrf : TEXT', 'expires_at : INTEGER') $null
$a2 = Draw-Class $g 1000 740 290 'rate_limits' $null @('PK  id : TEXT', 'cnt : INTEGER', 'expires_at : INTEGER') $null
$a3 = Draw-Class $g 500 920 380 'quiz_config' $null @('PK  id : INTEGER (selalu 1)', 'data_json : TEXT', 'updated_at : TEXT') $null
Draw-Text $g 'Keterangan: PK = primary key; FK = kunci rujukan logis. Skema D1 tidak mendefinisikan FOREIGN KEY, sehingga' (Px 19) 20 1070
Draw-Text $g 'relasi dijaga oleh logika Worker. Atribut kamera lain (warna, kondisi, foto) berada di kolom data_json.' (Px 19) 20 1098
Save-Canvas $c 'erd_yungroll.png'

# ---------------- Class: Checkout dan Pembayaran ----------------
$c = New-Canvas 1300 1290; $g = $c.g
Draw-Text $g 'Class Diagram Fitur Checkout dan Pembayaran (YGR-005, YGR-006)' (Px 26 $true) 20 12
$cam = Draw-Class $g 20 70 360 'Camera' $null @('id : string', 'brand : string', 'model : string', 'price : integer', 'status : Ready | On hold | Sold', 'published : boolean') @('getProduct(id)', 'listProducts()')
$ord = Draw-Class $g 470 70 400 'Order' $null @('order_id : string', 'kind : test | checkout', 'amount : integer', 'product_id : string', 'buyer_name, buyer_phone, buyer_email', 'address, destination_area_id', 'shipping : integer', 'status : pending | paid | ...', 'receipt_status : not_sent | sending |', '      accepted | failed') @('checkAndSetPaid(order)', 'maybeReceipt(orderId)')
$rec = Draw-Class $g 960 70 320 'ReceiptAttempt' $null @('id : string', 'order_id : string', 'email : string', 'attempted_at : string', 'status : string', 'provider_id : string', 'message : string') $null
$shq = Draw-Class $g 20 480 360 'ShippingQuote' $null @('id : string', 'product_id : string', 'destination_area_id : string', 'price : integer', 'service_name : string', 'expires_at : integer', 'used_at : integer') $null
$svc = Draw-Class $g 470 590 400 'CheckoutService' '<<Worker route>>' @() @('validateBuyer(body)', 'createCheckout()', 'getPaymentStatus(orderId)', 'handleNotification(body)')
$bit = Draw-Class $g 20 960 360 'BiteshipClient' '<<layanan eksternal>>' @() @('biteship(path) : cari area, tarif')
$mid = Draw-Class $g 470 960 400 'MidtransClient' '<<layanan eksternal>>' @() @('createSnap(order)', 'getMidtransStatus(orderId)', 'verifySignature(body)')
$res = Draw-Class $g 960 960 320 'ResendClient' '<<layanan eksternal>>' @() @('sendResend(email, html)')
$ly = 170
$g.DrawLine($script:pen, [single]($cam.x + $cam.w), [single]$ly, [single]$ord.x, [single]$ly)
Draw-Text $g '1' (Px 21 $true) ($cam.x + $cam.w + 6) ($ly - 28); Draw-Text $g '*' (Px 21 $true) ($ord.x - 22) ($ly - 28); Draw-CText $g 'membeli' (Px 19) (($cam.x + $cam.w + $ord.x) / 2) ($ly + 6)
$g.DrawLine($script:pen, [single]($ord.x + $ord.w), [single]$ly, [single]$rec.x, [single]$ly)
Draw-Text $g '1' (Px 21 $true) ($ord.x + $ord.w + 6) ($ly - 28); Draw-Text $g '*' (Px 21 $true) ($rec.x - 22) ($ly - 28); Draw-CText $g 'dicatat' (Px 19) (($ord.x + $ord.w + $rec.x) / 2) ($ly + 6)
$g.DrawLine($script:pen, [single]($cam.x + 180), [single]($cam.y + $cam.h), [single]($shq.x + 180), [single]$shq.y)
Draw-Text $g '1' (Px 21 $true) ($cam.x + 190) ($cam.y + $cam.h + 4); Draw-Text $g '*' (Px 21 $true) ($shq.x + 190) ($shq.y - 28); Draw-Text $g 'untuk unit' (Px 19) ($cam.x + 190) (($cam.y + $cam.h + $shq.y) / 2 - 10)
Draw-Arrow $g 670 $svc.y 670 ($ord.y + $ord.h) $true $true
Draw-Text $g 'membuat dan memperbarui order' (Px 19) 684 (($ord.y + $ord.h + $svc.y) / 2 - 10)
Draw-Arrow $g $svc.x 650 ($shq.x + $shq.w) 650 $true $true
Draw-CText $g 'memakai' (Px 19) (($svc.x + $shq.x + $shq.w) / 2) 624
foreach ($t in @($bit, $mid, $res)) { Draw-Arrow $g ($svc.x + $svc.w / 2) ($svc.y + $svc.h) ($t.x + $t.w / 2) $t.y $true $true }
Draw-Text $g 'Catatan: kode website berbasis fungsi JavaScript (src/worker.js, src/core.js). Diagram ini adalah diagram kelas' (Px 19) 20 1190
Draw-Text $g 'konseptual: kelas data mengikuti tabel D1, kelas layanan memetakan fungsi dan rute backend. Garis putus-putus = dependensi.' (Px 19) 20 1218
Save-Canvas $c 'class_checkout.png'

# ---------------- Class: Pengelolaan Katalog ----------------
$c = New-Canvas 1300 1230; $g = $c.g
Draw-Text $g 'Class Diagram Fitur Login Admin dan Pengelolaan Katalog (YGR-008, YGR-009)' (Px 26 $true) 20 12
$ctl = Draw-Class $g 440 70 420 'AdminRoutes' '<<Worker route>>' @() @('login(password)', 'logout()', 'listCameras()', 'saveCamera(data)', 'uploadPhoto(file)')
$ses = Draw-Class $g 20 360 380 'AdminSession' $null @('id : string', 'csrf : string', 'expires_at : integer (8 jam)') @('adminSession(req)', 'requireAdmin(req, write)')
$rl = Draw-Class $g 20 700 380 'RateLimit' $null @('id : string', 'cnt : integer', 'expires_at : integer') @('limit(key, max, window)')
$val = Draw-Class $g 440 360 420 'ProductValidator' $null @('brand 2-60, model 2-100 karakter', 'price 1.000 - 1.000.000.000', 'status : Ready | On hold | Sold', 'kondisi maks. 4.000 karakter', 'foto kondisi maks. 4, hasil maks. 6') @('validateProduct(body, prior)', 'validatePhotoRefs(product)')
$cam = Draw-Class $g 440 740 420 'Camera' $null @('id : string', 'brand, model : string', 'price : integer', 'status : Ready | On hold | Sold', 'published : boolean', 'data_json : color, condition, img,', '      shots[], conditionPhotos[]') @('listProducts(admin)', 'getProduct(id)', 'updateProduct(id, data)')
$up = Draw-Class $g 900 360 380 'PhotoUploader' $null @('tipe : JPEG | PNG | WebP', 'ukuran maks. 4 MiB', 'kunci : uploads/<uuid>.<ext>') @('validImage(buffer, type)', 'simpan ke Cloudflare R2')
Link $g $ctl 'B' $val 'T' 'memvalidasi' $null $null $false $true
Link $g $ctl 'L' $ses 'T' 'membuat dan memeriksa' $null $null $false $true
Link $g $ctl 'R' $up 'T' 'mengunggah foto' $null $null $false $true
Link $g $val 'B' $cam 'T' 'menyimpan' $null $null $false $true
Draw-Arrow $g 210 ($ses.y + $ses.h) 210 $rl.y $true $true
Draw-Text $g 'login dibatasi oleh' (Px 19) 224 ($ses.y + $ses.h + 40)
Draw-Text $g 'Catatan: kelas konseptual yang memetakan fungsi backend (src/worker.js, src/core.js). Rute tulis admin wajib' (Px 19) 20 1140
Draw-Text $g 'memiliki sesi, token CSRF, dan origin yang sama. Hanya kamera berstatus terbit yang tampil pada katalog publik.' (Px 19) 20 1168
Save-Canvas $c 'class_katalog_admin.png'

# ---------------- Sequence helper ----------------
function Draw-Sequence($title, $names, $xs, $msgs, $w, $name) {
  $rowH = 52; $top = 150
  $h = $top + ($msgs.Count * $rowH) + 70
  $c = New-Canvas $w $h; $g = $c.g
  Draw-Text $g $title (Px 26 $true) 20 12
  $fN = Px 21 $true; $fM = Px 19
  for ($i = 0; $i -lt $names.Count; $i++) {
    $bw = 150; $bx = $xs[$i] - $bw / 2
    $g.FillRectangle($script:head, [single]$bx, 70, [single]$bw, 56); $g.DrawRectangle($script:pen, [single]$bx, 70, [single]$bw, 56)
    $lines = $names[$i] -split '\|'
    $ty = if ($lines.Count -gt 1) { 76 } else { 88 }
    foreach ($ln in $lines) { Draw-CText $g $ln $fN $xs[$i] $ty; $ty += 24 }
    $dp = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 120, 120), 1.5); $dp.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
    $g.DrawLine($dp, [single]$xs[$i], 126, [single]$xs[$i], [single]($h - 40)); $dp.Dispose()
  }
  $y = $top + 18; $n = 1
  foreach ($m in $msgs) {
    $f = $xs[$m[0]]; $t = $xs[$m[1]]; $label = "$n. " + $m[2]; $ret = ($m.Count -gt 3 -and $m[3] -eq 'r')
    if ($m[0] -eq $m[1]) {
      $pp = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2); $pp.CustomEndCap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap(5, 6)
      $g.DrawLine($script:pen, [single]$f, [single]($y - 10), [single]($f + 46), [single]($y - 10)); $g.DrawLine($script:pen, [single]($f + 46), [single]($y - 10), [single]($f + 46), [single]($y + 10)); $g.DrawLine($pp, [single]($f + 46), [single]($y + 10), [single]$f, [single]($y + 10)); $pp.Dispose()
      Draw-Text $g $label $fM ($f + 54) ($y - 12)
    } else {
      Draw-Arrow $g $f $y $t $y $ret $true
      $s = $g.MeasureString($label, $fM); $cx = ($f + $t) / 2
      $lx = [math]::Max(8, [math]::Min($cx - $s.Width / 2, $w - $s.Width - 8))
      $g.FillRectangle($script:white, [single]$lx, [single]($y - 24), [single]$s.Width, 20)
      $g.DrawString($label, $fM, $script:ink, [single]$lx, [single]($y - 27))
    }
    $y += $rowH; $n++
  }
  Save-Canvas $c $name
}

# ---------------- Sequence: Checkout dan Pembayaran ----------------
# indeks: 0 Pengunjung, 1 Browser, 2 Worker, 3 D1, 4 Biteship, 5 Midtrans, 6 Resend
$names = @('Pengunjung', 'Browser', 'Worker', 'Cloudflare|D1', 'Biteship', 'Midtrans|Sandbox', 'Resend')
$xs = @(90, 290, 520, 740, 940, 1140, 1330)
$msgs = @(
  @(0, 1, 'Pilih unit Ready, klik Beli'),
  @(1, 2, 'GET /api/areas (cari wilayah)'),
  @(2, 4, 'Cari area tujuan'),
  @(4, 2, 'Daftar area', 'r'),
  @(2, 1, 'Daftar wilayah', 'r'),
  @(1, 2, 'POST /api/shipping/rates'),
  @(2, 3, 'Periksa unit terbit dan Ready'),
  @(2, 4, 'Minta tarif ongkir'),
  @(4, 2, 'Tarif per layanan', 'r'),
  @(2, 3, 'Simpan shipping_quotes'),
  @(2, 1, 'Pilihan ongkir', 'r'),
  @(0, 1, 'Pilih ongkir, klik Bayar'),
  @(1, 2, 'POST /api/midtrans/create-checkout'),
  @(2, 2, 'validateBuyer, periksa ulang'),
  @(2, 3, 'Pakai quote, simpan order pending'),
  @(2, 5, 'Buat transaksi Snap'),
  @(5, 2, 'Token pembayaran', 'r'),
  @(2, 1, 'Token Snap', 'r'),
  @(1, 5, 'Bayar melalui Snap (Sandbox)'),
  @(0, 1, 'Klik Periksa Status'),
  @(1, 2, 'GET /api/midtrans/orders/:id/status'),
  @(2, 5, 'Cek status (server-ke-server)'),
  @(5, 2, 'Status transaksi', 'r'),
  @(2, 3, 'Perbarui status order'),
  @(2, 6, '[jika paid] Kirim receipt'),
  @(6, 2, 'Respons accepted/failed', 'r'),
  @(2, 3, 'Catat receipt_status dan receipt_attempts'),
  @(2, 1, 'Status pembayaran dan receipt', 'r'),
  @(1, 0, 'Tampilkan status', 'r')
)
Draw-Sequence 'Sequence Diagram Fitur Checkout dan Pembayaran (YGR-005, YGR-006)' $names $xs $msgs 1400 'sequence_checkout.png'

# ---------------- Sequence: Login Admin dan Kelola Katalog ----------------
# indeks: 0 Admin, 1 Browser, 2 Worker, 3 D1, 4 R2
$names = @('Admin|YUNGROLL', 'Browser', 'Worker', 'Cloudflare|D1', 'Cloudflare|R2')
$xs = @(100, 360, 660, 940, 1190)
$msgs = @(
  @(0, 1, 'Buka halaman login, isi password'),
  @(1, 2, 'POST /api/admin/login'),
  @(2, 3, 'Periksa batas percobaan (rate_limits)'),
  @(2, 2, 'Bandingkan password'),
  @(2, 3, 'Simpan admin_sessions (8 jam)'),
  @(2, 1, 'Cookie sesi HttpOnly dan token CSRF', 'r'),
  @(0, 1, 'Buka menu Kamera dan Stok'),
  @(1, 2, 'GET /api/admin/products'),
  @(2, 3, 'Ambil semua kamera (termasuk draft)'),
  @(2, 1, 'Daftar kamera', 'r'),
  @(0, 1, 'Isi formulir, pilih foto, klik Simpan'),
  @(1, 2, 'POST /api/admin/upload (+ X-Admin-CSRF)'),
  @(2, 2, 'Cek sesi, CSRF, tipe, 4 MiB, magic bytes'),
  @(2, 4, 'Simpan foto uploads/uuid'),
  @(2, 1, 'Kunci foto', 'r'),
  @(1, 2, 'POST atau PATCH /api/admin/products'),
  @(2, 2, 'validateProduct, validatePhotoRefs'),
  @(2, 3, 'Simpan data kamera'),
  @(2, 1, 'Hasil operasi', 'r'),
  @(1, 0, 'Tampilkan pesan hasil', 'r')
)
Draw-Sequence 'Sequence Diagram Fitur Login Admin dan Pengelolaan Katalog (YGR-008, YGR-009)' $names $xs $msgs 1300 'sequence_admin.png'

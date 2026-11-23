# Tahap 8 penyelarasan SRS: menambah DAFTAR TABEL dan DAFTAR GAMBAR otomatis (setelah Daftar Isi) memakai Microsoft Word.
# Cara kerja: setiap keterangan "Tabel N." / "Gambar N." diberi field TC tersembunyi, lalu dua field TOC (\f T dan \f G)
# menyusun daftar beserta nomor halaman. Daftar Isi utama ikut diperbarui karena nomor halamannya bergeser.
# Pakai: powershell -File scripts\tambah-daftar-gambar-tabel.ps1 -Sumber <srs-lama.docx> -Tujuan <srs-baru.docx>
param([Parameter(Mandatory = $true)][string]$Sumber, [Parameter(Mandatory = $true)][string]$Tujuan)
$ErrorActionPreference = 'Stop'
$Sumber = (Resolve-Path $Sumber).Path
$Tujuan = [System.IO.Path]::GetFullPath($Tujuan)
Copy-Item -LiteralPath $Sumber -Destination $Tujuan -Force   # kerja di salinan; berkas sumber tidak disentuh
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($Tujuan, $false, $false)
  $miss = [Type]::Missing

  # 1. Field TC tersembunyi di akhir setiap keterangan "Tabel N." (id T) dan "Gambar N." (id G).
  $nT = 0; $nG = 0
  foreach ($p in $doc.Paragraphs) {
    $t = $p.Range.Text.TrimEnd("`r", "`a", "`n", " ")
    $id = $null
    if ($t -match '^Tabel \d+\. ') { $id = 'T'; $nT++ }
    elseif ($t -match '^Gambar \d+\. ') { $id = 'G'; $nG++ }
    if ($id) {
      $r = $p.Range
      $r.MoveEnd(1, -1) | Out-Null   # sebelum tanda akhir paragraf
      $r.Collapse(0)                 # ke akhir
      $clean = $t.Replace('"', "'")
      $doc.Fields.Add($r, -1, "TC `"$clean`" \f $id \l 1", $false) | Out-Null
    }
  }
  "Keterangan diberi penanda: tabel=$nT gambar=$nG"

  # 2. Sisipkan judul dan placeholder daftar tepat sebelum RIWAYAT REVISI (paragraf itu sudah berformat judul + halaman baru).
  $riw = $null
  foreach ($p in $doc.Paragraphs) { if ($p.Range.Text.StartsWith('RIWAYAT REVISI')) { $riw = $p; break } }
  if (-not $riw) { throw 'RIWAYAT REVISI tidak ditemukan' }
  $start = $riw.Range.Start
  $ins = $doc.Range($start, $start)
  $ins.InsertBefore("DAFTAR TABEL`r`rDAFTAR GAMBAR`r`r")
  $paras = @()
  $i = $doc.Range($start, $start).Paragraphs(1)
  $cur = $i
  for ($k = 0; $k -lt 4; $k++) { $paras += $cur; $cur = $cur.Next() }
  # placeholder (paragraf kosong) tidak boleh memulai halaman baru; judul tetap halaman baru
  $paras[1].PageBreakBefore = 0
  $paras[3].PageBreakBefore = 0

  # 3. Field TOC berdasarkan TC (UseFields) dengan TableID T dan G.
  $rT = $paras[1].Range; $rT.MoveEnd(1, -1) | Out-Null
  $doc.TablesOfContents.Add($rT, $false, 1, 1, $true, 'T', $true, $true, $miss, $true, $true, $false) | Out-Null
  $paras = @()
  foreach ($p in $doc.Paragraphs) { if ($p.Range.Text.StartsWith('DAFTAR GAMBAR')) { $paras += $p; $paras += $p.Next(); break } }
  $rG = $paras[1].Range; $rG.MoveEnd(1, -1) | Out-Null
  $doc.TablesOfContents.Add($rG, $false, 1, 1, $true, 'G', $true, $true, $miss, $true, $true, $false) | Out-Null

  # 4. Perbarui semua daftar (dua kali: halaman bergeser setelah daftar baru terbentuk).
  1..2 | ForEach-Object { foreach ($toc in $doc.TablesOfContents) { $toc.Update() } }
  "Jumlah daftar: " + $doc.TablesOfContents.Count + "; halaman: " + $doc.ComputeStatistics(2)
  $doc.Save()
  $doc.Close($false)
} finally {
  $word.Quit()
}
"selesai: $Tujuan"

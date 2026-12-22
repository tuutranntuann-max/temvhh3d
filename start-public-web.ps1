# 1-Click Mở Web TEMV Trên Tên Miền Cố Định https://temvtruyenhh3dvn.pages.dev
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "   KHỞI ĐỘNG WEB TEMV -> https://temvtruyenhh3dvn.pages.dev      " -ForegroundColor Yellow
Write-Host "=================================================================" -ForegroundColor Cyan

Set-Location $PSScriptRoot

# 1. Đọc biến bảo mật đồng bộ từ server/.env (không lưu cứng trong mã nguồn)
$envFile = Join-Path $PSScriptRoot "server\.env"
$syncSecret = ""
$publicDomain = "https://temvtruyenhh3dvn.pages.dev"
if (Test-Path $envFile) {
  foreach ($line in Get-Content $envFile) {
    if ($line -match "^\s*TEMV_SYNC_SECRET\s*=\s*(.+)\s*$") { $syncSecret = $Matches[1].Trim() }
    if ($line -match "^\s*TEMV_PUBLIC_DOMAIN\s*=\s*(.+)\s*$") { $publicDomain = $Matches[1].Trim() }
  }
}

# 2. Đóng gói bản mới nhất của Client & Admin
npm run build

# 3. Khởi động Backend Server cổng 4000 nếu chưa chạy
$portCheck = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
if (-not $portCheck) {
  Write-Host "Đang bật máy chủ TEMV cổng 4000..." -ForegroundColor Green
  Start-Process -FilePath "node" -ArgumentList "server/index.js" -WorkingDirectory $PSScriptRoot -WindowStyle Minimized
  Start-Sleep -Seconds 2
}

# 4. Mở kết nối Cloudflare Tunnel và tự động trỏ tên miền https://temvtruyenhh3d.pages.dev vào máy chủ
$logPath = Join-Path $PSScriptRoot "server\tunnel.log"
if (Test-Path $logPath) { Remove-Item $logPath -Force }

$proc = Start-Process -FilePath "C:\Program Files (x86)\cloudflared\cloudflared.exe" `
  -ArgumentList "tunnel --protocol http2 --url http://localhost:4000 --logfile `"$logPath`"" `
  -PassThru -NoNewWindow

Write-Host "Đang kết nối tên miền $publicDomain ..." -ForegroundColor Cyan
$tunnelUrl = ""
for ($i = 0; $i -lt 25; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $logPath) {
    $content = Get-Content $logPath -Raw -ErrorAction SilentlyContinue
    if ($content -match "(https://[a-z0-9-]+\.trycloudflare\.com)") {
      $tunnelUrl = $Matches[1]
      break
    }
  }
}

if ($tunnelUrl -and $syncSecret) {
  $body = @{ originUrl = $tunnelUrl } | ConvertTo-Json
  Invoke-RestMethod -Method Post -Uri "$publicDomain/__temv_sync_origin" `
    -Headers @{ "x-temv-sync-secret" = $syncSecret; "Content-Type" = "application/json" } `
    -Body $body | Out-Null

  Write-Host "`n✅ ĐÃ KẾT NỐI THÀNH CÔNG TÊN MIỀN ĐẸP CỐ ĐỊNH:" -ForegroundColor Green
  Write-Host "   🌐 Web Chính : $publicDomain" -ForegroundColor Yellow
  Write-Host "   ✍️ Viết Truyện: $publicDomain/viet-truyen" -ForegroundColor Cyan
  Write-Host "   🛡️ Web Admin : $publicDomain/admin/" -ForegroundColor Magenta
  Write-Host "`n(Giữ cửa sổ này mở để duy trì kết nối web trực tuyến)" -ForegroundColor DarkGray
} else {
  Write-Host "Link trực tiếp: $tunnelUrl" -ForegroundColor Yellow
}

Wait-Process -Id $proc.Id

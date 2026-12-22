# Trỏ cố định tên miền https://temvtruyenhh3dvn.pages.dev vào Hosting 24/7 (Render / Koyeb / VPS)
param(
  [Parameter(Mandatory = $true)]
  [string]$CloudUrl
)

$CloudUrl = $CloudUrl.Trim().TrimEnd('/')
if ($CloudUrl -notmatch '^https://') {
  Write-Host "❌ CloudUrl phải bắt đầu bằng https:// (ví dụ: https://temv-truyen-phim-247.onrender.com)" -ForegroundColor Red
  exit 1
}

$envFile = Join-Path $PSScriptRoot "server\.env"
$syncSecret = ""
if (Test-Path $envFile) {
  foreach ($line in Get-Content $envFile) {
    if ($line -match "^\s*TEMV_SYNC_SECRET\s*=\s*(.+)\s*$") { $syncSecret = $Matches[1].Trim() }
  }
}

if (-not $syncSecret) {
  Write-Host "❌ Không tìm thấy TEMV_SYNC_SECRET trong server\.env" -ForegroundColor Red
  exit 1
}

$body = @{ originUrl = $CloudUrl } | ConvertTo-Json
foreach ($domain in @("https://temvtruyenhh3dvn.pages.dev", "https://temvtruyenhh3d.pages.dev")) {
  try {
    $res = Invoke-RestMethod -Method Post -Uri "$domain/__temv_sync_origin" `
      -Headers @{ "x-temv-sync-secret" = $syncSecret; "Content-Type" = "application/json" } `
      -Body $body
    Write-Host "✅ Đã trỏ $domain -> $CloudUrl thành công!" -ForegroundColor Green
  } catch {
    Write-Host "⚠️ Không thể đồng bộ $domain : $($_.Exception.Message)" -ForegroundColor Yellow
  }
}

Write-Host "`n🎉 XONG! Từ bây giờ bạn có thể TẮT MÁY TÍNH mà web vẫn chạy 24/7 trên $CloudUrl và https://temvtruyenhh3dvn.pages.dev !" -ForegroundColor Cyan

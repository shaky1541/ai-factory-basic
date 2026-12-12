# OpenAI API 키를 화면에 표시하지 않고 입력받아 .env에 저장한다.
# 기존 줄(FAL_KEY 등)은 그대로 두고, OPENAI_API_KEY 줄만 추가하거나 바꾼다.
$envPath = Join-Path (Split-Path $PSScriptRoot -Parent) '.env'
$name = 'OPENAI_API_KEY'

$secure = Read-Host "OpenAI API key 붙여넣기 (화면에 안 보임, 붙여넣고 Enter)" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr).Trim() }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }

if (-not $key) { Write-Host "입력이 비어 있어 저장하지 않았습니다." -ForegroundColor Yellow; return }
if ($key -notmatch '^sk-') { Write-Host "주의: OpenAI 키는 보통 sk- 로 시작해요. 그래도 저장합니다." -ForegroundColor Yellow }

$lines = @()
if (Test-Path $envPath) { $lines = @(Get-Content $envPath -Encoding UTF8) }
$lines = @($lines | Where-Object { $_ -notmatch "^\s*$name\s*=" })
$lines += "$name=$key"
[IO.File]::WriteAllLines($envPath, $lines, (New-Object Text.UTF8Encoding $false))
$key = $null

$names = ($lines | ForEach-Object { ($_ -split '=', 2)[0] }) -join ', '
Write-Host "저장 완료: $name -> $envPath" -ForegroundColor Green
Write-Host ".env 안의 항목: $names (값은 표시하지 않음)"

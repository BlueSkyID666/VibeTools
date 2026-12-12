#requires -Version 5.1
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$python = "server\.venv-desktop\Scripts\python.exe"
if (-not (Test-Path $python)) {
    py -3.13 -m venv server\.venv-desktop
}

& $python -m pip install -q --upgrade pip
& $python -m pip install -q -e "server" pywebview pyinstaller pillow

$env:VIBETOOLS_DESKTOP = "1"
pnpm.cmd gen
if ($LASTEXITCODE -ne 0) { throw "registry generation failed" }

pnpm.cmd exec next build
if ($LASTEXITCODE -ne 0) { throw "static export failed" }

& $python -m PyInstaller `
    --noconfirm --clean --onefile --windowed `
    --name VibeTools `
    --icon "desktop\icon.ico" `
    --paths server `
    --add-data "out;frontend" `
    --add-data "src/generated/registry.json;." `
    --add-data "desktop/icon.ico;." `
    --collect-all webview `
    --hidden-import clr `
    --hidden-import pythonnet `
    --hidden-import uvicorn.logging `
    --hidden-import uvicorn.loops.auto `
    --hidden-import uvicorn.protocols.http.auto `
    --hidden-import uvicorn.protocols.websockets.auto `
    --hidden-import uvicorn.lifespan.on `
    "desktop\launcher.py"
if ($LASTEXITCODE -ne 0) { throw "pyinstaller failed" }

$exe = Join-Path $root "dist\VibeTools.exe"
$size = [math]::Round((Get-Item $exe).Length / 1MB, 1)
Write-Host "OK: $exe ($size MB)"

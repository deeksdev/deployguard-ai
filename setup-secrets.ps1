$ErrorActionPreference = "Stop"
$dir = Join-Path $env:LOCALAPPDATA "DeployGuard"
$file = Join-Path $dir "secrets.xml"
New-Item -ItemType Directory -Path $dir -Force | Out-Null
Write-Host "Credentials are encrypted by Windows for this user and machine."
$db = Read-Host "PostgreSQL password" -AsSecureString
$groq = Read-Host "Groq API key" -AsSecureString
$hind = Read-Host "Hindsight API key" -AsSecureString
[pscustomobject]@{ DB_PASSWORD=$db; GROQ_API_KEY=$groq; HINDSIGHT_API_KEY=$hind } |
    Export-Clixml -LiteralPath $file
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls $dir /inheritance:r /grant:r "$($user):(OI)(CI)F" | Out-Null
Write-Host "Encrypted credentials saved outside the project. Run this only again if a key changes."

$ErrorActionPreference = "Stop"
$file = Join-Path $env:LOCALAPPDATA "DeployGuard\secrets.xml"
if (-not (Test-Path $file)) { Write-Error "Run .\setup-secrets.ps1 from the project root first."; exit 1 }
try {
    $s = Import-Clixml -LiteralPath $file
    foreach ($n in @("DB_PASSWORD","GROQ_API_KEY","HINDSIGHT_API_KEY")) {
        if (-not $s.$n) { throw "Missing saved credential: $n" }
        $v = [System.Net.NetworkCredential]::new("", $s.$n).Password
        Set-Item "Env:$n" $v
    }
} catch { Write-Error "Could not load saved credentials. Run setup-secrets.ps1 again. $($_.Exception.Message)"; exit 1 }
Set-Location (Join-Path $PSScriptRoot "backend")
if (Test-Path ".\mvnw.cmd") { .\mvnw.cmd spring-boot:run } else { mvn spring-boot:run }

# Saves the MongoDB Atlas connection string in backend\.env (Git ignores this file).
# In Atlas: Connect > Drivers, copy the connection string (with the password filled in), then run this.
$s = (Get-Clipboard -Raw)
if ($s) { $s = $s.Trim() }
if (-not $s -or -not $s.StartsWith("mongodb")) {
  $s = Read-Host "Paste the MongoDB connection string (mongodb+srv://...)"
  $s = $s.Trim()
}
if ($s -match "<db_password>" -or $s -match "<password>") {
  Write-Host "The string still contains <db_password>. Replace it with the real password and copy it again."
  exit 1
}
Set-Content -Path "$PSScriptRoot\backend\.env" -Encoding ascii -Value @(
  "MONGO_URI=$s",
  "DB_NAME=insightlab",
  "FRONTEND_ORIGIN=http://localhost:5174"
)
Set-Clipboard -Value " "
Write-Host "Saved backend\.env"

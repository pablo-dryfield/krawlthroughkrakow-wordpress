[CmdletBinding()]
param([Parameter(ValueFromRemainingArguments = $true)][string[]] $PublisherArguments)
$ErrorActionPreference = 'Stop'
$galleryCredentialPath = Join-Path $env:USERPROFILE '.ktk\storefront-ftps-password.xml'
$gallerySecurePassword = Import-Clixml -LiteralPath $galleryCredentialPath
$galleryPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($gallerySecurePassword)
try {
    $env:KTK_FTP_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($galleryPointer)
    & python (Join-Path $PSScriptRoot 'publish-social-gallery.py') @PublisherArguments
    exit $LASTEXITCODE
} finally {
    Remove-Item Env:KTK_FTP_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($galleryPointer)
}

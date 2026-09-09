param(
  [string]$ProjectRoot = 'E:\cafe lifestyle',
  [string]$RunId = 'skill05-20260908-000001'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-Sha256Bytes([byte[]]$Bytes) {
  $algorithm = [System.Security.Cryptography.SHA256]::Create()
  try { return ([BitConverter]::ToString($algorithm.ComputeHash($Bytes))).Replace('-', '') }
  finally { $algorithm.Dispose() }
}

function Read-ZipEntryBytes($Entry) {
  $stream = $Entry.Open()
  $memory = [System.IO.MemoryStream]::new()
  try {
    $stream.CopyTo($memory)
    return $memory.ToArray()
  } finally {
    $memory.Dispose()
    $stream.Dispose()
  }
}

function ConvertFrom-ArticleFrontmatter([string]$Text) {
  $record = [ordered]@{}
  foreach ($line in ($Text -split "`r?`n")) {
    if ($line -notmatch '^([A-Za-z0-9_]+):\s*(.*)$') { continue }
    $key = $Matches[1]
    $rawValue = $Matches[2]
    try { $record[$key] = $rawValue | ConvertFrom-Json }
    catch { throw "Invalid JSON value for frontmatter field '$key'." }
  }
  return [pscustomobject]$record
}

$packages = Join-Path $ProjectRoot 'content-prep\packages'
$zipPath = Join-Path $packages "diy-cafe-space-content-package-$RunId.zip"
$fileManifestPath = Join-Path $packages "package-file-manifest-$RunId.json"
$verificationPath = Join-Path $ProjectRoot "content-prep\package-verification-$RunId.json"
$extractParent = Join-Path $ProjectRoot 'content-prep\package-extract-test'
$extractRoot = Join-Path $extractParent $RunId
$buildRoot = Join-Path $ProjectRoot "content-prep\package-build\$RunId"
$allowedTop = @('articles', 'assets', 'approved-slugs.json', 'category-map.json', 'media-manifest.json', 'package-manifest-v1.json')
$externalPairs = @{
  'approved-slugs.json' = "approved-slugs-$RunId.json"
  'category-map.json' = "category-map-$RunId.json"
  'media-manifest.json' = "media-manifest-$RunId.json"
  'package-manifest-v1.json' = "package-manifest-$RunId.json"
}

if (-not (Test-Path -LiteralPath $zipPath -PathType Leaf)) { throw "ZIP missing: $zipPath" }
$manifest = Get-Content -Raw -LiteralPath $fileManifestPath | ConvertFrom-Json
$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$failures = [System.Collections.Generic.List[string]]::new()
$entryRecords = @()
try {
  $entries = @($zip.Entries | Where-Object { -not $_.FullName.EndsWith('/') })
  $entryNames = @($entries | ForEach-Object { $_.FullName.Replace('\', '/') })
  if ($entryNames.Count -ne ($entryNames | Sort-Object -Unique).Count) { $failures.Add('duplicate ZIP entry') }
  foreach ($name in $entryNames) {
    if ($name.StartsWith('/') -or $name -match '^[A-Za-z]:' -or $name.Split('/') -contains '..') { $failures.Add("unsafe path: $name") }
    if ($allowedTop -notcontains $name.Split('/')[0]) { $failures.Add("forbidden top-level root: $name") }
  }

  foreach ($entry in $entries) {
    $bytes = Read-ZipEntryBytes $entry
    $entryRecords += [pscustomobject]@{
      relative_path = $entry.FullName.Replace('\', '/')
      size_bytes = $bytes.Length
      sha256 = Get-Sha256Bytes $bytes
    }
  }

  $expectedFiles = @($manifest.files)
  if ($entryRecords.Count -ne $manifest.normalized_file_count) { $failures.Add('normalized file count mismatch') }
  foreach ($expected in $expectedFiles) {
    $actual = $entryRecords | Where-Object relative_path -eq $expected.relative_path
    if ($null -eq $actual) { $failures.Add("missing entry: $($expected.relative_path)"); continue }
    if ($actual.size_bytes -ne $expected.size_bytes) { $failures.Add("size mismatch: $($expected.relative_path)") }
    if ($actual.sha256 -ne $expected.sha256) { $failures.Add("hash mismatch: $($expected.relative_path)") }
  }

  foreach ($pair in $externalPairs.GetEnumerator()) {
    $entry = $zip.GetEntry($pair.Key)
    $externalBytes = [System.IO.File]::ReadAllBytes((Join-Path $packages $pair.Value))
    if ($null -eq $entry -or (Get-Sha256Bytes (Read-ZipEntryBytes $entry)) -ne (Get-Sha256Bytes $externalBytes)) {
      $failures.Add("embedded/external mismatch: $($pair.Key)")
    }
  }

  $articleEntries = @($entries | Where-Object { $_.FullName -like 'articles/*/article.md' })
  $mediaEntries = @($entries | Where-Object { $_.FullName -like 'assets/images/*/*.webp' })
  if ($articleEntries.Count -ne 32) { $failures.Add("article count is $($articleEntries.Count), expected 32") }
  if ($mediaEntries.Count -ne 64) { $failures.Add("media count is $($mediaEntries.Count), expected 64") }

  foreach ($entry in $articleEntries) {
    $name = $entry.FullName.Replace('\', '/')
    if ($name -notmatch '^articles/(recipes|spaces|equipment|lifestyle)/[a-z0-9]+(?:-[a-z0-9]+)*/article\.md$') { $failures.Add("invalid article path: $name") }
    $text = [Text.Encoding]::UTF8.GetString((Read-ZipEntryBytes $entry))
    if ($text -notmatch '(?s)^---\r?\n(.*?)\r?\n---\r?\n(.+)$') { $failures.Add("invalid frontmatter/body: $name"); continue }
    $frontmatterText = $Matches[1]
    $body = $Matches[2]
    try { $frontmatter = ConvertFrom-ArticleFrontmatter $frontmatterText } catch { $failures.Add("frontmatter invalid: $name ($($_.Exception.Message))"); continue }
    foreach ($field in @('slug','title','category','section','excerpt','body_format','featured_image','closing_image','published_at','updated_at','seo_title','seo_description')) {
      if ([string]::IsNullOrWhiteSpace([string]$frontmatter.$field)) { $failures.Add("missing $field`: $name") }
    }
    if ($frontmatter.body_format -ne 'markdown') { $failures.Add("body format mismatch: $name") }
    if ($frontmatter.featured_image -notmatch '^/assets/images/[^/]+/featured\.webp$') { $failures.Add("featured path mismatch: $name") }
    if ($frontmatter.closing_image -notmatch '^/assets/images/[^/]+/closing\.webp$') { $failures.Add("closing path mismatch: $name") }
    if ($body.Trim().Length -eq 0) { $failures.Add("empty body: $name") }
  }

  $packageManifest = [Text.Encoding]::UTF8.GetString((Read-ZipEntryBytes $zip.GetEntry('package-manifest-v1.json'))) | ConvertFrom-Json
  $mediaManifest = [Text.Encoding]::UTF8.GetString((Read-ZipEntryBytes $zip.GetEntry('media-manifest.json'))) | ConvertFrom-Json
  if ($packageManifest.article_count -ne 32 -or $packageManifest.media_count -ne 64) { $failures.Add('package manifest counts mismatch') }
  if ($packageManifest.media_contract_version -ne 'v2' -or $packageManifest.media_root -ne '/assets/images/') { $failures.Add('package media contract mismatch') }
  if ($mediaManifest.item_count -ne 64 -or $mediaManifest.featured_count -ne 32 -or $mediaManifest.closing_count -ne 32 -or $mediaManifest.missing_media_assignment -ne 0) { $failures.Add('media manifest counts mismatch') }

  if (Test-Path -LiteralPath $extractRoot) { throw "Refusing to overwrite extraction path: $extractRoot" }
  [System.IO.Directory]::CreateDirectory($extractParent) | Out-Null
  [System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractRoot)
  foreach ($record in $entryRecords) {
    $extractedPath = Join-Path $extractRoot ($record.relative_path.Replace('/', '\'))
    if (-not (Test-Path -LiteralPath $extractedPath -PathType Leaf)) { $failures.Add("extraction missing: $($record.relative_path)"); continue }
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $extractedPath).Hash -ne $record.sha256) { $failures.Add("extraction hash mismatch: $($record.relative_path)") }
  }
} finally {
  $zip.Dispose()
}

$extractDeletedBytes = 0
if (Test-Path -LiteralPath $extractRoot) {
  $resolvedExtract = (Resolve-Path -LiteralPath $extractRoot).Path
  $resolvedParent = (Resolve-Path -LiteralPath $extractParent).Path
  if ([System.IO.Path]::GetDirectoryName($resolvedExtract) -ne $resolvedParent -or [System.IO.Path]::GetFileName($resolvedExtract) -ne $RunId) { throw 'Extraction cleanup path guard failed.' }
  $extractDeletedBytes = (Get-ChildItem -LiteralPath $resolvedExtract -Recurse -File | Measure-Object Length -Sum).Sum
  Remove-Item -LiteralPath $resolvedExtract -Recurse -Force
}

$buildDeletedBytes = 0
if (Test-Path -LiteralPath $buildRoot) {
  $resolvedBuild = (Resolve-Path -LiteralPath $buildRoot).Path
  $expectedBuildParent = (Resolve-Path -LiteralPath (Join-Path $ProjectRoot 'content-prep\package-build')).Path
  if ([System.IO.Path]::GetDirectoryName($resolvedBuild) -ne $expectedBuildParent -or [System.IO.Path]::GetFileName($resolvedBuild) -ne $RunId) { throw 'Package-build cleanup path guard failed.' }
  $buildDeletedBytes = (Get-ChildItem -LiteralPath $resolvedBuild -Recurse -File | Measure-Object Length -Sum).Sum
  Remove-Item -LiteralPath $resolvedBuild -Recurse -Force
}

$zipHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $zipPath).Hash
$manifestHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $fileManifestPath).Hash
$result = [ordered]@{
  schema_version = 'skill05-package-verification-v1'
  site_id = 'diy-cafe-space'
  run_id = $RunId
  status = if ($failures.Count -eq 0) { 'PASS' } else { 'FAIL' }
  zip_path = $zipPath.Substring($ProjectRoot.Length + 1).Replace('\', '/')
  outer_archive_sha256 = $zipHash
  zip_size_bytes = (Get-Item -LiteralPath $zipPath).Length
  normalized_file_manifest_path = $fileManifestPath.Substring($ProjectRoot.Length + 1).Replace('\', '/')
  normalized_file_manifest_sha256 = $manifestHash
  normalized_file_count = $entryRecords.Count
  total_uncompressed_bytes = ($entryRecords | Measure-Object size_bytes -Sum).Sum
  article_count = @($entryRecords | Where-Object relative_path -like 'articles/*/article.md').Count
  media_count = @($entryRecords | Where-Object relative_path -like 'assets/images/*/*.webp').Count
  embedded_external_manifest_match = -not ($failures | Where-Object { $_ -like 'embedded/external*' })
  extraction_test = if ($failures | Where-Object { $_ -like 'extraction*' }) { 'FAIL' } else { 'PASS' }
  allowed_root_validation = if ($failures | Where-Object { $_ -like 'forbidden top-level*' -or $_ -like 'unsafe path*' }) { 'FAIL' } else { 'PASS' }
  absolute_path_count = @($failures | Where-Object { $_ -like 'unsafe path*' }).Count
  legal_markdown_count = @($entryRecords | Where-Object relative_path -match '(^|/)(legal|privacy|terms|user-agreement)').Count
  failures = @($failures)
  cleanup = [ordered]@{
    extraction_root_deleted = -not (Test-Path -LiteralPath $extractRoot)
    extraction_deleted_bytes = $extractDeletedBytes
    package_build_root_deleted = -not (Test-Path -LiteralPath $buildRoot)
    package_build_deleted_bytes = $buildDeletedBytes
  }
  verified_at = (Get-Date).ToUniversalTime().ToString('o')
}
$result | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $verificationPath -Encoding utf8
if ($failures.Count -gt 0) { $failures | ForEach-Object { Write-Error $_ }; exit 1 }
$result | ConvertTo-Json -Depth 20

# GovStocks - local server
# Serves the app in .\app and fetches public data (House Clerk, SEC EDGAR, Yahoo prices)
# on the browser's behalf, caching every response in .\cache.
param([int]$Port = 8787, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is much faster without its progress bar

$Root     = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir   = [IO.Path]::GetFullPath((Join-Path $Root 'app')) + '\'
$CacheDir = Join-Path $Root 'cache'
$CfgPath  = Join-Path $Root 'config.json'
New-Item -ItemType Directory -Force $CacheDir | Out-Null

$cfg = Get-Content $CfgPath -Raw | ConvertFrom-Json
$UA  = $cfg.userAgent
# config.local.json (not in git) holds private settings such as the real contact email for the SEC
$LocalCfg = Join-Path $Root 'config.local.json'
if (Test-Path $LocalCfg) { $loc = Get-Content $LocalCfg -Raw | ConvertFrom-Json; if ($loc.userAgent) { $UA = $loc.userAgent } }
$Allowed = @('disclosures-clerk.house.gov', 'data.sec.gov', 'www.sec.gov',
             'query1.finance.yahoo.com', 'query2.finance.yahoo.com')
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$Mime = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8';
           '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8';
           '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.ico' = 'image/x-icon' }
$script:LastSec = [DateTime]::MinValue

function Get-UrlHash([string]$s) {
    $sha = [Security.Cryptography.SHA1]::Create()
    ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($s)) | ForEach-Object { $_.ToString('x2') }) -join ''
}

function Send-Bytes($ctx, [int]$code, [byte[]]$bytes, [string]$type) {
    $res = $ctx.Response
    $res.StatusCode = $code
    $res.ContentType = $type
    $res.Headers['Cache-Control'] = 'no-store'
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
    $res.OutputStream.Close()
}

function Send-Text($ctx, [int]$code, [string]$text, [string]$type = 'text/plain; charset=utf-8') {
    Send-Bytes $ctx $code ([Text.Encoding]::UTF8.GetBytes($text)) $type
}

# ttl: seconds a cached copy stays fresh; -1 = forever (filings never change)
function Get-Upstream([Uri]$uri, [int]$ttl) {
    $file = Join-Path $CacheDir ((Get-UrlHash $uri.AbsoluteUri) + '.bin')
    $meta = "$file.type"
    $haveCache = Test-Path $file
    if ($haveCache) {
        $age = ((Get-Date) - (Get-Item $file).LastWriteTime).TotalSeconds
        if ($ttl -lt 0 -or $age -lt $ttl) {
            return @{ bytes = [IO.File]::ReadAllBytes($file); type = (Get-Content $meta -Raw); cache = 'HIT' }
        }
    }
    # SEC asks for <= 10 requests/second
    if ($uri.Host -like '*sec.gov') {
        $wait = 125 - ((Get-Date) - $script:LastSec).TotalMilliseconds
        if ($wait -gt 0) { Start-Sleep -Milliseconds ([int]$wait) }
        $script:LastSec = Get-Date
    }
    try {
        $req = [Net.HttpWebRequest]::Create($uri)
        $req.UserAgent = $UA
        $req.AutomaticDecompression = [Net.DecompressionMethods]::GZip -bor [Net.DecompressionMethods]::Deflate
        $req.Timeout = 30000
        $resp = $req.GetResponse()
        $ms = New-Object IO.MemoryStream
        $resp.GetResponseStream().CopyTo($ms)
        $type = $resp.ContentType
        $resp.Close()
        $bytes = $ms.ToArray()
        [IO.File]::WriteAllBytes($file, $bytes)
        Set-Content -Path $meta -Value $type -NoNewline -Encoding ascii
        return @{ bytes = $bytes; type = $type; cache = 'MISS' }
    } catch {
        if ($haveCache) {   # upstream down: serve the stale copy
            return @{ bytes = [IO.File]::ReadAllBytes($file); type = (Get-Content $meta -Raw); cache = 'STALE' }
        }
        $code = 502
        $ex = $_.Exception
        while ($ex -and -not ($ex -is [Net.WebException])) { $ex = $ex.InnerException }
        if ($ex -and $ex.Response) { $code = [int]$ex.Response.StatusCode }
        throw "upstream:$code"
    }
}

# ---------- Senate eFD (efdsearch.senate.gov) ----------
# The Senate site only serves reports after the visitor accepts its terms of use
# (no commercial use, no credit rating, no fundraising). We accept them once per session.
$SenBase = 'https://efdsearch.senate.gov'
$script:SenSession = $null

function Connect-Senate {
    $r = Invoke-WebRequest "$SenBase/search/home/" -UserAgent $UA -UseBasicParsing -SessionVariable sess -TimeoutSec 30
    $tok = [regex]::Match($r.Content, 'name="csrfmiddlewaretoken" value="([^"]+)"').Groups[1].Value
    $null = Invoke-WebRequest "$SenBase/search/home/" -Method Post -WebSession $sess -UserAgent $UA -UseBasicParsing -TimeoutSec 30 `
        -Body @{ prohibition_agreement = '1'; csrfmiddlewaretoken = $tok } -Headers @{ Referer = "$SenBase/search/home/" }
    $script:SenSession = $sess
}

function Get-SenateCsrf { ($script:SenSession.Cookies.GetCookies($SenBase) | Where-Object Name -eq 'csrftoken').Value }

function Read-Cache([string]$key, [int]$ttl) {
    $file = Join-Path $CacheDir ((Get-UrlHash $key) + '.bin')
    if ((Test-Path $file) -and ($ttl -lt 0 -or ((Get-Date) - (Get-Item $file).LastWriteTime).TotalSeconds -lt $ttl)) { return [IO.File]::ReadAllText($file) }
    return $null
}
function Write-Cache([string]$key, [string]$text) {
    [IO.File]::WriteAllText((Join-Path $CacheDir ((Get-UrlHash $key) + '.bin')), $text)
}

# All Periodic Transaction Reports filed since Jan 1 of $year, as one JSON array
function Get-SenateList([int]$year, [int]$ttl) {
    $key = "senate-list:$year"
    $hit = Read-Cache $key $ttl
    if ($hit) { return $hit }
    $rows = New-Object System.Collections.ArrayList
    for ($attempt = 0; $attempt -lt 2; $attempt++) {
        try {
            if (-not $script:SenSession) { Connect-Senate }
            $rows.Clear(); $start = 0
            do {
                $csrf = Get-SenateCsrf
                $body = @{ start = "$start"; length = '100'; report_types = '[11]'; filer_types = '[]'
                           submitted_start_date = "01/01/$year 00:00:00"; submitted_end_date = ''; candidate_state = ''
                           senator_state = ''; office_id = ''; first_name = ''; last_name = ''; csrfmiddlewaretoken = $csrf }
                $r = Invoke-WebRequest "$SenBase/search/report/data/" -Method Post -WebSession $script:SenSession -UserAgent $UA -UseBasicParsing `
                    -TimeoutSec 30 -Body $body -Headers @{ Referer = "$SenBase/search/"; 'X-CSRFToken' = $csrf }
                $j = $r.Content | ConvertFrom-Json
                foreach ($d in $j.data) { [void]$rows.Add($d) }
                $start += 100
            } while ($start -lt $j.recordsTotal -and $j.data.Count -gt 0)
            break
        } catch {
            $script:SenSession = $null
            if ($attempt -eq 1) { $stale = Read-Cache $key -1; if ($stale) { return $stale }; throw }
        }
    }
    $json = ConvertTo-Json -InputObject @($rows.ToArray()) -Depth 4 -Compress
    Write-Cache $key $json
    return $json
}

# One electronic PTR page (HTML). Filed reports never change, so they are cached forever.
function Get-SenatePtr([string]$id) {
    $key = "senate-ptr:$id"
    $hit = Read-Cache $key -1
    if ($hit) { return $hit }
    for ($attempt = 0; $attempt -lt 2; $attempt++) {
        if (-not $script:SenSession) { Connect-Senate }
        $r = Invoke-WebRequest "$SenBase/search/view/ptr/$id/" -WebSession $script:SenSession -UserAgent $UA -UseBasicParsing -TimeoutSec 30
        if ($r.Content -match '<table') { Write-Cache $key $r.Content; return $r.Content }
        $script:SenSession = $null   # got bounced to the terms page: session expired
    }
    throw 'senate report unavailable'
}

function Invoke-Request($ctx) {
    $path = $ctx.Request.Url.AbsolutePath
    if ($path -eq '/api/senate/list') {
        $q = $ctx.Request.QueryString
        $ttl = 21600; if ($q['ttl']) { $ttl = [int]$q['ttl'] }
        $year = (Get-Date).Year; if ($q['year'] -match '^\d{4}$') { $year = [int]$q['year'] }
        try { Send-Text $ctx 200 (Get-SenateList $year $ttl) 'application/json; charset=utf-8' }
        catch { Send-Text $ctx 502 "senate: $($_.Exception.Message)" }
        return
    }
    if ($path -eq '/api/senate/ptr') {
        $id = $ctx.Request.QueryString['id']
        if ($id -notmatch '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') { Send-Text $ctx 400 'bad id'; return }
        try { Send-Text $ctx 200 (Get-SenatePtr $id) 'text/html; charset=utf-8' }
        catch { Send-Text $ctx 502 "senate: $($_.Exception.Message)" }
        return
    }
    if ($path -eq '/api/fetch') {
        $q = $ctx.Request.QueryString
        $ttl = 21600
        if ($q['ttl']) { $ttl = [int]$q['ttl'] }
        $u = $null
        if (-not [Uri]::TryCreate($q['url'], [UriKind]::Absolute, [ref]$u) -or $u.Scheme -ne 'https' -or $Allowed -notcontains $u.Host) {
            Send-Text $ctx 400 'host not allowed'; return
        }
        try { $r = Get-Upstream $u $ttl }
        catch {
            $m = "$($_.Exception.Message)"
            $code = 502
            if ($m -match '^upstream:(\d+)$') { $code = [int]$Matches[1] }
            Send-Text $ctx $code $m; return
        }
        $ctx.Response.Headers['X-Cache'] = $r.cache
        Send-Bytes $ctx 200 $r.bytes $r.type
        return
    }
    if ($path -eq '/api/config') {
        Send-Text $ctx 200 (Get-Content $CfgPath -Raw) 'application/json; charset=utf-8'; return
    }
    $rel = 'index.html'
    if ($path -ne '/') { $rel = [Uri]::UnescapeDataString($path.TrimStart('/')) }
    $full = [IO.Path]::GetFullPath((Join-Path $AppDir $rel))
    if (-not $full.StartsWith($AppDir) -or -not (Test-Path $full -PathType Leaf)) { Send-Text $ctx 404 'not found'; return }
    $type = $Mime[[IO.Path]::GetExtension($full).ToLower()]
    if (-not $type) { $type = 'application/octet-stream' }
    Send-Bytes $ctx 200 ([IO.File]::ReadAllBytes($full)) $type
}

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host ""
Write-Host "  GovStocks is running at http://localhost:$Port/" -ForegroundColor Green
Write-Host "  Keep this window open while you use the app. Press Ctrl+C to stop."
Write-Host ""
if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }

try {
    while ($listener.IsListening) {
        $task = $listener.GetContextAsync()
        while (-not $task.AsyncWaitHandle.WaitOne(500)) { }   # lets Ctrl+C through
        $ctx = $task.GetAwaiter().GetResult()
        try { Invoke-Request $ctx }
        catch { try { Send-Text $ctx 500 "$($_.Exception.Message)" } catch { } }
    }
} finally {
    $listener.Stop()
}

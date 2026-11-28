# One-shot local receiver: accepts a single POST from the GovStocks page and saves the body.
param([string]$Out)
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add('http://localhost:8790/')
$l.Start()
try {
  while ($true) {
    $c = $l.GetContext()
    $c.Response.Headers.Add('Access-Control-Allow-Origin', 'http://localhost:8787')
    $c.Response.Headers.Add('Access-Control-Allow-Methods', 'POST, OPTIONS')
    $c.Response.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
    if ($c.Request.HttpMethod -eq 'POST') {
      $fs = [System.IO.File]::Create($Out)
      $c.Request.InputStream.CopyTo($fs)
      $fs.Close()
      $c.Response.StatusCode = 200
      $c.Response.Close()
      break
    }
    $c.Response.StatusCode = 204
    $c.Response.Close()
  }
} finally { $l.Stop() }
"saved $((Get-Item $Out).Length) bytes"

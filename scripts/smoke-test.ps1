param(
  [string]$ServerBase = "http://localhost:4000",
  [string]$ClientBase = "http://localhost:5173"
)

$ErrorActionPreference = "Stop"

function Invoke-JsonRequest {
  param(
    [string]$Method,
    [string]$Url,
    [hashtable]$Headers,
    [object]$Body,
    [string]$ContentType = "application/json"
  )

  $requestParams = @{
    Method          = $Method
    Uri             = $Url
    UseBasicParsing = $true
  }

  if ($Headers) {
    $requestParams.Headers = $Headers
  }

  if ($null -ne $Body) {
    $requestParams.Body = $Body
    $requestParams.ContentType = $ContentType
  }

  try {
    $response = Invoke-WebRequest @requestParams
    $statusCode = [int]$response.StatusCode
    $content = $response.Content
  }
  catch {
    if (-not $_.Exception.Response) {
      throw
    }

    $statusCode = [int]$_.Exception.Response.StatusCode
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $content = $reader.ReadToEnd()
    $reader.Dispose()
    $stream.Dispose()
  }

  $json = $null
  if ($content) {
    try {
      $json = $content | ConvertFrom-Json
    }
    catch {
      $json = $null
    }
  }

  [pscustomobject]@{
    StatusCode = $statusCode
    Content    = $content
    Json       = $json
  }
}

function Invoke-MultipartUpload {
  param(
    [string]$Url,
    [string]$Token,
    [string]$VideoPath,
    [string]$CoverPath,
    [string]$Title
  )

  $outputFile = [System.IO.Path]::GetTempFileName()
  try {
    $statusCode = & curl.exe -s `
      -o $outputFile `
      -w "%{http_code}" `
      -X POST $Url `
      -H "Authorization: Bearer $Token" `
      -F "title=$Title" `
      -F "description=Smoke uploaded by automation" `
      -F "tags=smoke,upload" `
      -F "status=published" `
      -F "sortWeight=55" `
      -F "duration=6" `
      -F "videoFile=@$VideoPath;type=video/mp4" `
      -F "coverFile=@$CoverPath;type=image/png"

    $content = Get-Content -Raw $outputFile
    $json = $null
    if ($content) {
      try {
        $json = $content | ConvertFrom-Json
      }
      catch {
        $json = $null
      }
    }

    [pscustomobject]@{
      StatusCode = [int]$statusCode
      Content    = $content
      Json       = $json
    }
  }
  finally {
    Remove-Item $outputFile -Force -ErrorAction SilentlyContinue
  }
}

function Assert-Check {
  param(
    [string]$Name,
    [bool]$Condition,
    [string]$Detail
  )

  [pscustomobject]@{
    Name   = $Name
    Passed = $Condition
    Detail = $Detail
  }
}

$results = New-Object System.Collections.Generic.List[object]
$suffix = Get-Date -Format "yyyyMMddHHmmss"
$userName = "smoke_$suffix"
$userEmail = "$userName@example.com"
$userPassword = "Smoke123456"
$uploadTitle = "Smoke Upload $suffix"
$userToken = $null
$adminToken = $null
$uploadedVideoId = $null

$coverBytes = [Convert]::FromBase64String(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aV7sAAAAASUVORK5CYII="
)
$tempCoverPath = Join-Path $env:TEMP "tikflow-smoke-cover-$suffix.png"
[System.IO.File]::WriteAllBytes($tempCoverPath, $coverBytes)
$sampleVideoPath = Join-Path $PSScriptRoot "..\server\uploads\videos\sample-flower.mp4"

try {
  $health = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/health"
  $results.Add((Assert-Check "API health" ($health.StatusCode -eq 200 -and $health.Json.success) "status=$($health.StatusCode)"))

  $frontend = Invoke-WebRequest -UseBasicParsing -Uri $ClientBase
  $results.Add((Assert-Check "Frontend home" ($frontend.StatusCode -eq 200 -and $frontend.Content -match "root") "status=$($frontend.StatusCode)"))

  $feed = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/videos"
  $feedItems = @($feed.Json.data.items)
  $results.Add((Assert-Check "Public feed list" ($feed.StatusCode -eq 200 -and $feedItems.Count -ge 1) "items=$($feedItems.Count)"))

  $firstVideo = $feedItems[0]
  $coverUrl = "$ServerBase$($firstVideo.coverUrl)"
  $videoUrl = "$ServerBase$($firstVideo.videoUrl)"
  $coverResponse = Invoke-WebRequest -UseBasicParsing -Uri $coverUrl
  $videoResponse = Invoke-WebRequest -UseBasicParsing -Method Head -Uri $videoUrl
  $results.Add((Assert-Check "Media assets" ($coverResponse.StatusCode -eq 200 -and $videoResponse.StatusCode -eq 200) "cover=$($coverResponse.StatusCode), video=$($videoResponse.StatusCode)"))

  $unauthLike = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/videos/$($firstVideo.id)/like"
  $results.Add((Assert-Check "Unauthorized interaction blocked" ($unauthLike.StatusCode -eq 401) "status=$($unauthLike.StatusCode)"))

  $registerBody = @{
    username = $userName
    email    = $userEmail
    password = $userPassword
  } | ConvertTo-Json
  $register = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/auth/register" -Body $registerBody
  $userToken = $register.Json.data.token
  $results.Add((Assert-Check "User register" ($register.StatusCode -eq 201 -and $userToken) "status=$($register.StatusCode)"))

  $loginBody = @{
    emailOrUsername = $userName
    password        = $userPassword
  } | ConvertTo-Json
  $login = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/auth/login" -Body $loginBody
  $userToken = $login.Json.data.token
  $results.Add((Assert-Check "User login" ($login.StatusCode -eq 200 -and $userToken) "status=$($login.StatusCode)"))

  $userHeaders = @{ Authorization = "Bearer $userToken" }
  $me = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/auth/me" -Headers $userHeaders
  $results.Add((Assert-Check "User profile restore" ($me.StatusCode -eq 200 -and $me.Json.data.username -eq $userName) "username=$($me.Json.data.username)"))

  $like = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/videos/$($firstVideo.id)/like" -Headers $userHeaders
  $unlike = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/videos/$($firstVideo.id)/like" -Headers $userHeaders
  $results.Add((Assert-Check "Like toggle" ($like.StatusCode -eq 200 -and $like.Json.data.liked -and $unlike.Json.data.liked -eq $false) "likedThenUnliked"))

  $favorite = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/videos/$($firstVideo.id)/favorite" -Headers $userHeaders
  $favorites = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/me/favorites" -Headers $userHeaders
  $favoriteExists = @($favorites.Json.data | Where-Object { $_.id -eq $firstVideo.id }).Count -ge 1
  $unfavorite = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/videos/$($firstVideo.id)/favorite" -Headers $userHeaders
  $results.Add((Assert-Check "Favorite flow" ($favorite.StatusCode -eq 200 -and $favoriteExists -and $unfavorite.Json.data.favorited -eq $false) "favoriteListContains=$favoriteExists"))

  $commentBody = @{ content = "Smoke comment $suffix" } | ConvertTo-Json
  $createComment = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/videos/$($firstVideo.id)/comments" -Headers $userHeaders -Body $commentBody
  $commentId = $createComment.Json.data.id
  $listComments = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/videos/$($firstVideo.id)/comments" -Headers $userHeaders
  $commentPresent = @($listComments.Json.data | Where-Object { $_.id -eq $commentId }).Count -ge 1
  $deleteComment = Invoke-JsonRequest -Method "DELETE" -Url "$ServerBase/api/comments/$commentId" -Headers $userHeaders
  $listCommentsAfterDelete = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/videos/$($firstVideo.id)/comments" -Headers $userHeaders
  $commentRemoved = @($listCommentsAfterDelete.Json.data | Where-Object { $_.id -eq $commentId }).Count -eq 0
  $results.Add((Assert-Check "Comment create/delete" ($createComment.StatusCode -eq 201 -and $commentPresent -and $deleteComment.StatusCode -eq 200 -and $commentRemoved) "created=$commentId"))

  $forbiddenAdmin = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/admin/videos" -Headers $userHeaders
  $results.Add((Assert-Check "User blocked from admin" ($forbiddenAdmin.StatusCode -eq 403) "status=$($forbiddenAdmin.StatusCode)"))

  $adminLoginBody = @{
    emailOrUsername = "admin"
    password        = "Admin123456"
  } | ConvertTo-Json
  $adminLogin = Invoke-JsonRequest -Method "POST" -Url "$ServerBase/api/auth/login" -Body $adminLoginBody
  $adminToken = $adminLogin.Json.data.token
  $adminHeaders = @{ Authorization = "Bearer $adminToken" }
  $results.Add((Assert-Check "Admin login" ($adminLogin.StatusCode -eq 200 -and $adminLogin.Json.data.user.role -eq "admin") "status=$($adminLogin.StatusCode)"))

  $adminVideos = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/admin/videos" -Headers $adminHeaders
  $results.Add((Assert-Check "Admin video list" ($adminVideos.StatusCode -eq 200 -and @($adminVideos.Json.data).Count -ge 1) "items=$(@($adminVideos.Json.data).Count)"))

  $adminComments = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/admin/comments" -Headers $adminHeaders
  $results.Add((Assert-Check "Admin comment list" ($adminComments.StatusCode -eq 200 -and @($adminComments.Json.data).Count -ge 1) "items=$(@($adminComments.Json.data).Count)"))

  $upload = Invoke-MultipartUpload -Url "$ServerBase/api/admin/videos" -Token $adminToken -VideoPath $sampleVideoPath -CoverPath $tempCoverPath -Title $uploadTitle
  $uploadedVideoId = $upload.Json.data.id
  $results.Add((Assert-Check "Admin upload video" ($upload.StatusCode -eq 201 -and $uploadedVideoId) "id=$uploadedVideoId"))

  $adminVideosAfterUpload = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/admin/videos?search=$([uri]::EscapeDataString($uploadTitle))" -Headers $adminHeaders
  $uploadedPresent = @($adminVideosAfterUpload.Json.data | Where-Object { $_.id -eq $uploadedVideoId }).Count -ge 1
  $results.Add((Assert-Check "Admin uploaded video visible" ($uploadedPresent) "present=$uploadedPresent"))

  $archiveBody = @{ status = "archived" } | ConvertTo-Json
  $archive = Invoke-JsonRequest -Method "PATCH" -Url "$ServerBase/api/admin/videos/$uploadedVideoId/status" -Headers $adminHeaders -Body $archiveBody
  $archivedList = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/admin/videos?search=$([uri]::EscapeDataString($uploadTitle))" -Headers $adminHeaders
  $archivedItem = @($archivedList.Json.data | Where-Object { $_.id -eq $uploadedVideoId })[0]
  $results.Add((Assert-Check "Admin status patch" ($archive.StatusCode -eq 200 -and $archivedItem.status -eq "archived") "status=$($archivedItem.status)"))

  $deleteUpload = Invoke-JsonRequest -Method "DELETE" -Url "$ServerBase/api/admin/videos/$uploadedVideoId" -Headers $adminHeaders
  $adminVideosAfterDelete = Invoke-JsonRequest -Method "GET" -Url "$ServerBase/api/admin/videos?search=$([uri]::EscapeDataString($uploadTitle))" -Headers $adminHeaders
  $deletedGone = @($adminVideosAfterDelete.Json.data | Where-Object { $_.id -eq $uploadedVideoId }).Count -eq 0
  $results.Add((Assert-Check "Admin delete uploaded video" ($deleteUpload.StatusCode -eq 200 -and $deletedGone) "deleted=$deletedGone"))
}
finally {
  Remove-Item $tempCoverPath -Force -ErrorAction SilentlyContinue
}

$failed = @($results | Where-Object { -not $_.Passed })
$report = [pscustomobject]@{
  ChangeScope        = "Frontend and backend smoke test across auth, feed, interactions, admin APIs, upload, and permission boundaries"
  RiskLevel          = "High"
  ChecksSelected     = @(
    "Availability checks for frontend and backend",
    "Public feed and media asset checks",
    "User register/login/me/interaction flow",
    "Permission boundary checks",
    "Admin list/upload/status/delete flow"
  )
  ChecksRun          = $results
  FailuresFound      = $failed
  RegressionCoverage = @(
    "Auth and role checks",
    "Feed read path",
    "Like/favorite/comment write paths",
    "Admin upload and moderation lifecycle"
  )
  ResidualRisk       = @(
    "No browser-driven visual assertions",
    "No autoplay gesture behavior check in a real browser",
    "No concurrent pagination or mobile touch gesture automation"
  )
  GateDecision       = $(if ($failed.Count -eq 0) { "PASS WITH RISK" } else { "FAIL" })
}

$report | ConvertTo-Json -Depth 10

if ($failed.Count -gt 0) {
  exit 1
}

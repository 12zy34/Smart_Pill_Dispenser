# 测试配置
$BASE_URL = "http://localhost:8000"
$CONCURRENT_USERS = 50
$REQUESTS_PER_USER = 10

# 测试结果
$responseTimes = @{}
$responseTimes["login"] = @()
$responseTimes["elder_list"] = @()
$responseTimes["plan_list"] = @()
$responseTimes["record_add"] = @()

# 测试登录接口
function Test-Login {
    param($userId)
    $startTime = Get-Date
    $response = Invoke-WebRequest -Uri "$BASE_URL/login/" -SessionVariable session
    $csrfToken = $response.Content -match 'name="csrfmiddlewaretoken" value="(.+?)"' | ForEach-Object { $Matches[1] }
    $body = @{
        csrfmiddlewaretoken = $csrfToken
        role = "family"
        account = "13800138000"
        password = "123456"
    }
    $response = Invoke-WebRequest -Uri "$BASE_URL/login/" -Method POST -Body $body -WebSession $session
    $endTime = Get-Date
    $responseTime = ($endTime - $startTime).TotalMilliseconds
    $responseTimes["login"] += $responseTime
    Write-Host "User $userId - Login: $($responseTime.ToString('0.00'))ms, Status: $($response.StatusCode)"
    return $session
}

# 测试老人列表接口
function Test-ElderList {
    param($userId, $session)
    $startTime = Get-Date
    $response = Invoke-WebRequest -Uri "$BASE_URL/elders/" -WebSession $session
    $endTime = Get-Date
    $responseTime = ($endTime - $startTime).TotalMilliseconds
    $responseTimes["elder_list"] += $responseTime
    Write-Host "User $userId - Elder List: $($responseTime.ToString('0.00'))ms, Status: $($response.StatusCode)"
}

# 测试计划列表接口
function Test-PlanList {
    param($userId, $session)
    $startTime = Get-Date
    $response = Invoke-WebRequest -Uri "$BASE_URL/elders/plans/" -WebSession $session
    $endTime = Get-Date
    $responseTime = ($endTime - $startTime).TotalMilliseconds
    $responseTimes["plan_list"] += $responseTime
    Write-Host "User $userId - Plan List: $($responseTime.ToString('0.00'))ms, Status: $($response.StatusCode)"
}

# 测试记录添加接口
function Test-RecordAdd {
    param($userId, $session)
    $response = Invoke-WebRequest -Uri "$BASE_URL/elders/records/add/" -WebSession $session
    $csrfToken = $response.Content -match 'name="csrfmiddlewaretoken" value="(.+?)"' | ForEach-Object { $Matches[1] }
    $startTime = Get-Date
    $body = @{
        csrfmiddlewaretoken = $csrfToken
        elderly = "1"
        plan = "1"
        medication_status = "TAKEN"
        actual_time = "2024-01-01T12:00"
        remark = "测试记录"
    }
    $response = Invoke-WebRequest -Uri "$BASE_URL/elders/records/add/" -Method POST -Body $body -WebSession $session
    $endTime = Get-Date
    $responseTime = ($endTime - $startTime).TotalMilliseconds
    $responseTimes["record_add"] += $responseTime
    Write-Host "User $userId - Record Add: $($responseTime.ToString('0.00'))ms, Status: $($response.StatusCode)"
}

# 单个用户的测试任务
function User-Task {
    param($userId)
    $session = Test-Login -userId $userId
    for ($i = 0; $i -lt $REQUESTS_PER_USER; $i++) {
        Test-ElderList -userId $userId -session $session
        Test-PlanList -userId $userId -session $session
        Test-RecordAdd -userId $userId -session $session
    }
}

# 主测试函数
function Run-StressTest {
    Write-Host "Starting stress test with $CONCURRENT_USERS concurrent users..."
    Write-Host "Each user will make $REQUESTS_PER_USER requests per endpoint"
    Write-Host "-" * 80
    
    # 创建并启动作业
    $jobs = @()
    for ($i = 1; $i -le $CONCURRENT_USERS; $i++) {
        $job = Start-Job -ScriptBlock ${function:User-Task} -ArgumentList $i
        $jobs += $job
    }
    
    # 等待所有作业完成
    Wait-Job -Job $jobs
    
    # 收集结果
    foreach ($job in $jobs) {
        Receive-Job -Job $job
    }
    
    # 计算并打印结果
    Write-Host "-" * 80
    Write-Host "Stress Test Results:"
    Write-Host "-" * 80
    
    foreach ($endpoint in $responseTimes.Keys) {
        $times = $responseTimes[$endpoint]
        if ($times.Count -gt 0) {
            $avgTime = ($times | Measure-Object -Average).Average
            $minTime = ($times | Measure-Object -Minimum).Minimum
            $maxTime = ($times | Measure-Object -Maximum).Maximum
            $sortedTimes = $times | Sort-Object
            $p95Index = [Math]::Floor($times.Count * 0.95)
            $p95Time = $sortedTimes[$p95Index]
            Write-Host "$($endpoint):"
            Write-Host "  Average: $($avgTime.ToString('0.00'))ms"
            Write-Host "  Minimum: $($minTime.ToString('0.00'))ms"
            Write-Host "  Maximum: $($maxTime.ToString('0.00'))ms"
            Write-Host "  95th Percentile: $($p95Time.ToString('0.00'))ms"
            Write-Host "  Total Requests: $($times.Count)"
            Write-Host
        }
    }
}

# 运行测试
Run-StressTest

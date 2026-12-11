param([ValidateSet('diagnostics','apps','processes','startup')][string]$Kind='diagnostics')
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
if($Kind -eq 'processes'){
 $items=@(Get-Process -ErrorAction SilentlyContinue | Sort-Object WorkingSet64 -Descending | Select-Object -First 100 | ForEach-Object { $seconds=$null;try{$seconds=[math]::Round($_.TotalProcessorTime.TotalSeconds,1)}catch{};@{name=[string]$_.ProcessName;pid=[int]$_.Id;memoryBytes=[double]$_.WorkingSet64;cpuSeconds=$seconds}})
 @{capturedAt=[DateTime]::UtcNow.ToString('o');items=$items;note='Top 100 processes by working set. CPU is accumulated seconds, not current percent.'}|ConvertTo-Json -Depth 5 -Compress
 exit
}
if($Kind -eq 'startup'){
 $items=@(Get-CimInstance Win32_StartupCommand -OperationTimeoutSec 10 | ForEach-Object {@{name=[string]$_.Name;command=[string]$_.Command;location=[string]$_.Location;user=[string]$_.User}})
 @{capturedAt=[DateTime]::UtcNow.ToString('o');items=$items;note='Startup entries reported by Win32_StartupCommand; not a complete inventory of services, scheduled tasks or disabled entries.'}|ConvertTo-Json -Depth 5 -Compress
 exit
}
if($Kind -eq 'apps'){
 $keys=@('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*')
 $apps=@(Get-ItemProperty $keys -ErrorAction SilentlyContinue | Where-Object {$_.DisplayName -and $_.SystemComponent -ne 1} | ForEach-Object {[pscustomobject]@{name=[string]$_.DisplayName;version=[string]$_.DisplayVersion;publisher=[string]$_.Publisher}} | Sort-Object name,version -Unique)
 @{capturedAt=[DateTime]::UtcNow.ToString('o');source='Windows uninstall registry';apps=$apps;note='Desktop applications registered for this user and machine. Store and portable applications may be absent.'}|ConvertTo-Json -Depth 5 -Compress
 exit
}
$result=[ordered]@{capturedAt=[DateTime]::UtcNow.ToString('o');os=$null;cpu=$null;memory=$null;volumes=@();physicalDisks=@();rebootPending=$null;notes=@()}
try{$os=Get-CimInstance Win32_OperatingSystem -OperationTimeoutSec 8;$result.os=@{name=[string]$os.Caption;build=[string]$os.BuildNumber;bootedAt=$os.LastBootUpTime.ToUniversalTime().ToString('o');uptimeHours=[math]::Round(((Get-Date)-$os.LastBootUpTime).TotalHours,1)};$result.memory=@{totalBytes=[double]$os.TotalVisibleMemorySize*1024;freeBytes=[double]$os.FreePhysicalMemory*1024}}catch{$result.notes+= 'Memoria e Windows indisponiveis nesta sessao.'}
try{$cpus=@(Get-CimInstance Win32_Processor -OperationTimeoutSec 8);$loads=@($cpus|Where-Object {$null -ne $_.LoadPercentage});$result.cpu=@{name=[string]$cpus[0].Name;logicalCores=[int](($cpus|Measure-Object NumberOfLogicalProcessors -Sum).Sum);loadPercent=if($loads.Count){[double](($loads|Measure-Object LoadPercentage -Average).Average)}else{$null}}}catch{$result.notes+='Processador indisponivel.'}
try{$result.volumes=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' -OperationTimeoutSec 8|ForEach-Object {$number=$null;try{$number=[int](Get-Partition -DriveLetter $_.DeviceID.Substring(0,1) -ErrorAction Stop).DiskNumber}catch{};@{drive=[string]$_.DeviceID;name=[string]$_.VolumeName;totalBytes=[double]$_.Size;freeBytes=[double]$_.FreeSpace;diskNumber=$number}})}catch{$result.notes+='Volumes indisponiveis.'}
try{$result.physicalDisks=@(Get-PhysicalDisk -ErrorAction Stop|ForEach-Object {@{name=[string]$_.FriendlyName;health=[string]$_.HealthStatus;mediaType=[string]$_.MediaType;sizeBytes=[double]$_.Size}})}catch{$result.notes+='O controlador ou as permissoes nao disponibilizaram a saude fisica dos discos.'}
try{$result.rebootPending=[bool]((Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending') -or (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'))}catch{$result.notes+='Estado de reinicio indisponivel.'}
$result|ConvertTo-Json -Depth 6 -Compress

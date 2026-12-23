param([ValidateSet('diagnostics','apps','processes','startup','devices','driver-updates','app-usage')][string]$Kind='diagnostics')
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
if($Kind -eq 'driver-updates'){
 $session=New-Object -ComObject Microsoft.Update.Session
 $session.ClientApplicationID='Clara driver review'
 $searcher=$session.CreateUpdateSearcher()
 $searcher.Online=$true
 $result=$searcher.Search("IsInstalled=0 and IsHidden=0 and Type='Driver'")
 $status=[int]$result.ResultCode
 if($status -notin @(2,3)){throw 'Windows Update search did not complete.'}
 $offers=@(for($i=0;$i -lt [Math]::Min(100,$result.Updates.Count);$i++){
  $update=$result.Updates.Item($i)
  $hardware='';$provider='';$model='';$driverDate=$null
  try{$hardware=[string]$update.DriverHardwareID}catch{}
  try{$provider=[string]$update.DriverProvider}catch{}
  try{$model=[string]$update.DriverModel}catch{}
  try{if($update.DriverVerDate){$driverDate=([DateTime]$update.DriverVerDate).ToString('yyyy-MM-dd')}}catch{}
  @{id=[string]$update.Identity.UpdateID;revision=[int]$update.Identity.RevisionNumber;title=[string]$update.Title;hardwareId=$hardware;provider=$provider;model=$model;date=$driverDate;optional=[bool]$update.BrowseOnly}
 })
 @{capturedAt=[DateTime]::UtcNow.ToString('o');offers=$offers;partial=($status -eq 3 -or $result.Updates.Count -gt 100)}|ConvertTo-Json -Depth 6 -Compress
 exit
}
if($Kind -eq 'devices'){
 $computer=$null
 try{$system=Get-CimInstance Win32_ComputerSystem -OperationTimeoutSec 6;$computer=@{manufacturer=[string]$system.Manufacturer;model=[string]$system.Model}}catch{}
 $drivers=@{}
 try{
  Get-CimInstance Win32_PnPSignedDriver -OperationTimeoutSec 12 | ForEach-Object {
   if($_.DeviceID){$drivers[$_.DeviceID]=@{version=[string]$_.DriverVersion;provider=[string]$_.DriverProviderName;inf=[string]$_.InfName;signed=$_.IsSigned;date=$(if($_.DriverDate -is [DateTime]){$_.DriverDate.ToString('yyyy-MM-dd')}else{$null})}}
  }
 }catch{}
 $devices=@(Get-CimInstance Win32_PnPEntity -OperationTimeoutSec 12 | Where-Object {$_.Present -ne $false -and $_.Name} | ForEach-Object {
  $driver=$null
  if($_.DeviceID){$driver=$drivers[$_.DeviceID]}
  @{name=[string]$_.Name;class=[string]$_.PNPClass;code=$_.ConfigManagerErrorCode;deviceId=[string]$_.DeviceID;manufacturer=[string]$_.Manufacturer;hardwareIds=@($_.HardwareID|Where-Object {$_}|Select-Object -First 16);compatibleIds=@($_.CompatibleID|Where-Object {$_}|Select-Object -First 16);driver=$driver}
 } | Sort-Object @{Expression={if($_.code -and $_.code -ne 0){0}else{1}}},name)
 @{capturedAt=[DateTime]::UtcNow.ToString('o');items=@($devices|Select-Object -First 500);partial=($devices.Count -gt 500);computer=$computer}|ConvertTo-Json -Depth 6 -Compress
 exit
}
function Get-SessionPaths {
 $sessionId=[System.Diagnostics.Process]::GetCurrentProcess().SessionId
 return @(Get-Process -ErrorAction SilentlyContinue | ForEach-Object {try {if($_.SessionId -eq $sessionId -and $_.Path){[string]$_.Path}}catch{}} | Sort-Object -Unique)
}
if($Kind -eq 'app-usage'){
 @{runningPaths=@(Get-SessionPaths)}|ConvertTo-Json -Depth 3 -Compress
 exit
}
if($Kind -eq 'apps'){
 $keys=@('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*')
 $apps=@(Get-ItemProperty $keys -ErrorAction SilentlyContinue | Where-Object {$_.DisplayName -and $_.SystemComponent -ne 1} | ForEach-Object {[pscustomobject]@{id=$(if($_.PSPath -match 'HKEY_CURRENT_USER'){'hkcu'}elseif($_.PSPath -match 'WOW6432Node'){'wow'}else{'hklm'})+':'+$_.PSChildName;name=[string]$_.DisplayName;version=[string]$_.DisplayVersion;publisher=[string]$_.Publisher;location=([string]$_.InstallLocation).Trim().Trim([char]34);estimatedBytes=if($_.EstimatedSize -is [ValueType] -and [double]$_.EstimatedSize -gt 0){[double]$_.EstimatedSize*1024}else{$null}}} | Sort-Object name,version -Unique)
 $running=@(Get-SessionPaths)
 @{capturedAt=[DateTime]::UtcNow.ToString('o');source='Windows uninstall registry';apps=$apps;runningPaths=$running;note='Desktop applications registered for this user and machine. Store and portable applications may be absent.'}|ConvertTo-Json -Depth 5 -Compress
 exit
}
$result=[ordered]@{capturedAt=[DateTime]::UtcNow.ToString('o');os=$null;cpu=$null;memory=$null;volumes=@();physicalDisks=@();rebootPending=$null;notes=@()}
try{$os=Get-CimInstance Win32_OperatingSystem -OperationTimeoutSec 8;$result.os=@{name=[string]$os.Caption;build=[string]$os.BuildNumber;bootedAt=$os.LastBootUpTime.ToUniversalTime().ToString('o');uptimeHours=[math]::Round(((Get-Date)-$os.LastBootUpTime).TotalHours,1)};$result.memory=@{totalBytes=[double]$os.TotalVisibleMemorySize*1024;freeBytes=[double]$os.FreePhysicalMemory*1024}}catch{$result.notes+= 'Memoria e Windows indisponiveis nesta sessao.'}
try{$cpus=@(Get-CimInstance Win32_Processor -OperationTimeoutSec 8);$loads=@($cpus|Where-Object {$null -ne $_.LoadPercentage});$result.cpu=@{name=[string]$cpus[0].Name;logicalCores=[int](($cpus|Measure-Object NumberOfLogicalProcessors -Sum).Sum);loadPercent=if($loads.Count){[double](($loads|Measure-Object LoadPercentage -Average).Average)}else{$null}}}catch{$result.notes+='Processador indisponivel.'}
try{$result.volumes=@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' -OperationTimeoutSec 8|ForEach-Object {$number=$null;try{$number=[int](Get-Partition -DriveLetter $_.DeviceID.Substring(0,1) -ErrorAction Stop).DiskNumber}catch{};@{drive=[string]$_.DeviceID;name=[string]$_.VolumeName;totalBytes=[double]$_.Size;freeBytes=[double]$_.FreeSpace;diskNumber=$number}})}catch{$result.notes+='Volumes indisponiveis.'}
try{$result.physicalDisks=@(Get-PhysicalDisk -ErrorAction Stop|ForEach-Object {@{name=[string]$_.FriendlyName;health=[string]$_.HealthStatus;mediaType=[string]$_.MediaType;sizeBytes=[double]$_.Size}})}catch{$result.notes+='O controlador ou as permissoes nao disponibilizaram a saude fisica dos discos.'}
try{$result.rebootPending=[bool]((Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending') -or (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'))}catch{$result.notes+='Estado de reinicio indisponivel.'}
$result|ConvertTo-Json -Depth 6 -Compress

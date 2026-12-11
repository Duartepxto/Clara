$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$result=[ordered]@{capturedAt=[DateTime]::UtcNow.ToString('o');boots=@();delays=@();systemEvents=@();applicationEvents=@();startup=@();storageReliability=@();memoryTests=@();notes=@();bootLogAvailable=$false}
function Fields($event){$data=@{};[xml]$xml=$event.ToXml();foreach($item in $xml.Event.EventData.Data){if($item.Name){$data[[string]$item.Name]=[string]$item.'#text'}};return $data}
function Milliseconds($data,$name){$value=0.0;if($data.ContainsKey($name) -and [double]::TryParse($data[$name],[ref]$value) -and $value -ge 0){return $value};return $null}
$channel='Microsoft-Windows-Diagnostics-Performance/Operational'
try{
 $log=Get-WinEvent -ListLog $channel -ErrorAction Stop;$result.bootLogAvailable=[bool]$log.IsEnabled
 if(!$log.IsEnabled){$result.notes+='O registo de desempenho do arranque esta desativado.'}
 else{
  $events=@(Get-WinEvent -FilterHashtable @{LogName=$channel;Id=100} -MaxEvents 12 -ErrorAction SilentlyContinue)
  $result.boots=@($events|ForEach-Object {$data=Fields $_;@{at=$_.TimeCreated.ToUniversalTime().ToString('o');durationMs=(Milliseconds $data 'BootTime');mainMs=(Milliseconds $data 'MainPathBootTime');postMs=(Milliseconds $data 'BootPostBootTime');startupApps=$data['BootNumStartupApps'];instance=$data['SystemBootInstance'];degradation=$data['BootIsDegradation']}})
  $since=if($events.Count){$events[-1].TimeCreated}else{(Get-Date).AddDays(-30)}
  $delays=@(Get-WinEvent -FilterHashtable @{LogName=$channel;Id=(101..110);StartTime=$since} -MaxEvents 80 -ErrorAction SilentlyContinue)
  $result.delays=@($delays|ForEach-Object {$d=Fields $_;@{at=$_.TimeCreated.ToUniversalTime().ToString('o');id=$_.Id;name=$d['Name'];friendlyName=$d['FriendlyName'];durationMs=(Milliseconds $d 'TotalTime');degradationMs=(Milliseconds $d 'DegradationTime')}})
  if(!$events.Count){$result.notes+='Nao existem eventos de arranque disponiveis neste registo.'}
 }
}catch{$result.notes+='Nao foi possivel ler o registo de desempenho do arranque nesta conta.'}
try{
 $events=@(Get-WinEvent -FilterHashtable @{LogName='System';Level=@(1,2,3);StartTime=(Get-Date).AddDays(-7)} -MaxEvents 150 -ErrorAction SilentlyContinue)
 $result.systemEvents=@($events | Where-Object {$_.ProviderName -match 'disk|storahci|stornvme|Ntfs|WHEA|Kernel-Power'} | Select-Object -First 30 | ForEach-Object {@{at=$_.TimeCreated.ToUniversalTime().ToString('o');id=$_.Id;provider=$_.ProviderName;level=[int]$_.Level}})
}catch{$result.notes+='Eventos de sistema indisponiveis.'}
try{
 $result.applicationEvents=@(Get-WinEvent -FilterHashtable @{LogName='Application';Id=@(1000,1001,1002);StartTime=(Get-Date).AddDays(-7)} -MaxEvents 30 -ErrorAction SilentlyContinue | Where-Object {$_.ProviderName -in @('Application Error','Windows Error Reporting','Application Hang')} | ForEach-Object {$d=Fields $_;@{at=$_.TimeCreated.ToUniversalTime().ToString('o');id=$_.Id;provider=$_.ProviderName;app=$d['AppName']}})
}catch{$result.notes+='Eventos de aplicacoes indisponiveis.'}
try{$result.startup=@(Get-CimInstance Win32_StartupCommand -OperationTimeoutSec 5|ForEach-Object {@{name=[string]$_.Name;location=[string]$_.Location}})}catch{$result.notes+='Inventario de arranque indisponivel.'}
try{
 $result.storageReliability=@(Get-PhysicalDisk -ErrorAction Stop | ForEach-Object {$disk=$_;try{$counter=Get-StorageReliabilityCounter -PhysicalDisk $disk -ErrorAction Stop;@{name=[string]$disk.FriendlyName;temperature=$counter.Temperature;wear=$counter.Wear;powerOnHours=$counter.PowerOnHours;readErrors=$counter.ReadErrorsUncorrected;writeErrors=$counter.WriteErrorsUncorrected}}catch{@{name=[string]$disk.FriendlyName;temperature=$null;wear=$null;powerOnHours=$null;readErrors=$null;writeErrors=$null}}})
}catch{$result.notes+='Contadores de fiabilidade dos discos indisponiveis.'}
try{$result.memoryTests=@(Get-WinEvent -FilterHashtable @{LogName='System';ProviderName='Microsoft-Windows-MemoryDiagnostics-Results'} -MaxEvents 3 -ErrorAction SilentlyContinue | ForEach-Object {@{at=$_.TimeCreated.ToUniversalTime().ToString('o');id=$_.Id;message=([string]$_.Message).Substring(0,[math]::Min(1500,([string]$_.Message).Length))}})}catch{}
$result|ConvertTo-Json -Depth 7 -Compress

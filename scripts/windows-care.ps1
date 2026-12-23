param([Parameter(Mandatory=$true)][ValidateSet('health','health-disk','health-patch','bin-size','bin-empty','names','apps','close')][string]$Action,[string]$Name='',[string]$Mode='ask')
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
function Out-Result($value){$value|ConvertTo-Json -Depth 6 -Compress}
function Get-Try([scriptblock]$block){try{& $block}catch{$null}}
$session=(Get-Process -Id $PID).SessionId
$windows=$env:SystemRoot.TrimEnd('\')+'\'
# An app can be closed only when all its visible processes run in this session,
# outside the Windows folder. Anything without a readable path is left alone.
function Get-Closable([string]$wanted){
 $all=@(Get-Process -Name $wanted -ErrorAction SilentlyContinue | Where-Object {$_.SessionId -eq $session})
 @($all | Where-Object {$p=Get-Try {$_.Path};$p -and !$p.StartsWith($windows,[StringComparison]::OrdinalIgnoreCase)})
}
switch($Action){
 'names'{Out-Result @{names=@(Get-Process | Select-Object -ExpandProperty ProcessName -Unique)}}
 'apps'{
  $names=@(Get-Process | Where-Object {$_.SessionId -eq $session} | Group-Object ProcessName | Where-Object {@($_.Group | Where-Object {$p=Get-Try {$_.Path};$p -and !$p.StartsWith($windows,[StringComparison]::OrdinalIgnoreCase)}).Count -gt 0} | ForEach-Object {$first=$_.Group | Where-Object {Get-Try {$_.Path}} | Select-Object -First 1;@{name=$_.Name;title=[string](Get-Try {$first.MainModule.FileVersionInfo.FileDescription})}})
  Out-Result @{apps=$names}
 }
 'close'{
  $targets=@(Get-Closable $Name)
  if(!$targets.Count){Out-Result @{found=0;left=0;closed=0};break}
  $ids=@($targets | ForEach-Object {$_.Id})
  if($Mode -eq 'force'){$targets | Stop-Process -Force -ErrorAction SilentlyContinue}
  else{$targets | Where-Object {$_.MainWindowHandle -ne 0} | ForEach-Object {[void]$_.CloseMainWindow()}}
  $limit=(Get-Date).AddSeconds(6)
  do{Start-Sleep -Milliseconds 300;$left=@(Get-Closable $Name | Where-Object {$ids -contains $_.Id})}while($left.Count -and (Get-Date) -lt $limit)
  Out-Result @{found=$ids.Count;left=$left.Count;closed=$ids.Count-$left.Count}
 }
 'bin-size'{
  $items=@((New-Object -ComObject Shell.Application).NameSpace(10).Items());$bytes=0.0
  foreach($i in $items){$s=Get-Try {[double]$i.ExtendedProperty('Size')};if($s){$bytes+=$s}}
  Out-Result @{files=$items.Count;bytes=$bytes}
 }
 'bin-empty'{Clear-RecycleBin -Force -ErrorAction Stop;Out-Result @{emptied=$true}}
 'health-disk'{
  $firewall=Get-Try {@(Get-NetFirewallProfile | ForEach-Object {@{name=[string]$_.Name;enabled=[bool]($_.Enabled -eq 'True')}})}
  $disks=Get-Try {@(Get-PhysicalDisk | ForEach-Object {@{name=[string]$_.FriendlyName;type=[string]$_.MediaType;health=[string]$_.HealthStatus;bytes=[double]$_.Size}})}
  $volumes=Get-Try {@(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object {@{drive=[string]$_.DeviceID;total=[double]$_.Size;free=[double]$_.FreeSpace}})}
  Out-Result @{firewall=$firewall;disks=$disks;volumes=$volumes}
 }
 'health-patch'{
  $patch=Get-Try {(Get-HotFix | Where-Object InstalledOn | Sort-Object InstalledOn -Descending | Select-Object -First 1).InstalledOn.ToString('o')}
  Out-Result @{patchAt=$patch}
 }
 'health'{
  $os=Get-Try {Get-CimInstance Win32_OperatingSystem}
  $battery=$null;$file=Join-Path ([IO.Path]::GetTempPath()) ('clara-battery-'+[guid]::NewGuid()+'.xml')
  try{
   if(Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue){
    [void](& powercfg.exe /batteryreport /xml /output $file)
    [xml]$xml=Get-Content -LiteralPath $file -Raw -Encoding UTF8
    $b=@($xml.BatteryReport.Batteries.Battery)[0]
    if($b){$battery=@{design=[double]$b.DesignCapacity;full=[double]$b.FullChargeCapacity;cycles=[int]$b.CycleCount}}
   }
  }catch{}finally{Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue}
  $defender=Get-Try {$m=Get-MpComputerStatus;@{antivirus=[bool]$m.AntivirusEnabled;realtime=[bool]$m.RealTimeProtectionEnabled;signatures=$(if($m.AntivirusSignatureLastUpdated){$m.AntivirusSignatureLastUpdated.ToUniversalTime().ToString('o')});scan=$(if($m.QuickScanEndTime){$m.QuickScanEndTime.ToUniversalTime().ToString('o')})}}
  $others=@(Get-Try {Get-CimInstance -Namespace root\SecurityCenter2 AntiVirusProduct | ForEach-Object {[string]$_.displayName}})
  $reboot=(Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired') -or (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending')
  $problems=@(Get-Try {Get-CimInstance Win32_PnPEntity -Filter 'ConfigManagerErrorCode<>0' | Where-Object {$_.ConfigManagerErrorCode -notin 22,45} | ForEach-Object {[string]$_.Name}})
  Out-Result @{capturedAt=[DateTime]::UtcNow.ToString('o');os=[string]$os.Caption;build=[string]$os.BuildNumber;bootAt=$(if($os){$os.LastBootUpTime.ToUniversalTime().ToString('o')});battery=$battery;defender=$defender;antivirus=$others;reboot=$reboot;devices=$problems}
 }
}

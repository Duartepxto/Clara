param([int]$ParentId=0)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$cores=[Environment]::ProcessorCount
$previous=@{}
$watch=[Diagnostics.Stopwatch]::StartNew()
$previousTime=$null
$devices=@()
try{$devices=@(Get-CimInstance Win32_VideoController -OperationTimeoutSec 3 | ForEach-Object {[string]$_.Name})}catch{}
while($true){
 if($ParentId -gt 0 -and !(Get-Process -Id $ParentId -ErrorAction SilentlyContinue)){break}
 $cycle=$watch.Elapsed.TotalMilliseconds
 $now=$watch.Elapsed.TotalSeconds
 $elapsed=if($null -ne $previousTime){$now-$previousTime}else{0}
 $next=@{};$items=@();$notes=@();$disks=$null;$network=$null;$gpus=$null
 try{
  $items=@(Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
   $cpu=$null;$seconds=$null;$key=$null
   try{$seconds=$_.TotalProcessorTime.TotalSeconds;$key=([string]$_.Id)+':'+$_.StartTime.ToUniversalTime().Ticks;if($elapsed -gt 0 -and $previous.ContainsKey($key)){$cpu=[math]::Round([math]::Max(0,[math]::Min(100,100*($seconds-$previous[$key])/$elapsed/$cores)),1)};$next[$key]=$seconds}catch{}
   @{name=[string]$_.ProcessName;pid=[int]$_.Id;memoryBytes=[double]$_.WorkingSet64;cpuPercent=$cpu;cpuSeconds=$seconds}
  })
 }catch{$notes+='Processos indisponiveis.'}
 $previous=$next;$previousTime=$now
 try{$disks=@(Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -OperationTimeoutSec 2 | Where-Object {$_.Name -ne '_Total'} | ForEach-Object {@{name=[string]$_.Name;activePercent=[math]::Max(0,[math]::Min(100,100-[double]$_.PercentIdleTime));readBytesPerSec=[double]$_.DiskReadBytesPersec;writeBytesPerSec=[double]$_.DiskWriteBytesPersec}})}catch{$notes+='Atividade dos discos indisponivel.'}
 try{$network=@(Get-CimInstance Win32_PerfFormattedData_Tcpip_NetworkInterface -OperationTimeoutSec 2 | ForEach-Object {@{name=[string]$_.Name;receivedBytesPerSec=[double]$_.BytesReceivedPersec;sentBytesPerSec=[double]$_.BytesSentPersec}})}catch{$notes+='Atividade de rede indisponivel.'}
 try{
  $engines=@(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -OperationTimeoutSec 2)
  $groups=@{}
  foreach($engine in $engines){
   # Sum processes sharing a hardware engine; do not add different engines.
   if($engine.Name -match 'luid_(.+)_phys_(\d+)_eng_(\d+)_engtype_(.+)$'){
    $adapter=$matches[1]+'_phys_'+$matches[2];$engineKey=$adapter+'_eng_'+$matches[3]
    if(!$groups.ContainsKey($adapter)){$groups[$adapter]=@{id=$adapter;engines=@{}}}
    if(!$groups[$adapter].engines.ContainsKey($engineKey)){$groups[$adapter].engines[$engineKey]=0.0}
    $groups[$adapter].engines[$engineKey]+=[double]$engine.UtilizationPercentage
   }
  }
  $gpus=@($groups.Values | ForEach-Object {$peak=($_.engines.Values|Measure-Object -Maximum).Maximum;@{id=$_.id;percent=[math]::Round([math]::Min(100,[double]$peak),1)}})
 }catch{$notes+='GPU: o controlador nao disponibilizou contadores compativeis.'}
 @{capturedAt=[DateTime]::UtcNow.ToString('o');processes=$items;processCount=$items.Count;disks=$disks;network=$network;gpus=$gpus;gpuNames=$devices;notes=$notes}|ConvertTo-Json -Depth 7 -Compress
 $remaining=2000-($watch.Elapsed.TotalMilliseconds-$cycle)
 if($remaining -gt 0){Start-Sleep -Milliseconds ([int]$remaining)}
}

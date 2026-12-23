param([int]$ParentId=0,[switch]$Light)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$cores=[Environment]::ProcessorCount
$previous=@{};$previousTime=$null
$watch=[Diagnostics.Stopwatch]::StartNew()
$devices=$null;$turn=0
# Raw performance counters, compared between two readings. This costs a few
# milliseconds; the formatted WMI classes took over half a second each.
$categories=@{};$before=@{}
function Read-Counters([string]$category,[string[]]$names){
 if(!$categories.ContainsKey($category)){$categories[$category]=[Diagnostics.PerformanceCounterCategory]::new($category)}
 $data=$categories[$category].ReadCategory();$result=@{}
 foreach($name in $names){
  $last=$before["$category|$name"];$samples=@{};$values=@{}
  $counter=$data[$name];if($null -eq $counter){throw 'Contador indisponivel.'}
  foreach($item in $counter.Values){$samples[$item.InstanceName]=$item.Sample;if($last -and $last.ContainsKey($item.InstanceName)){$values[$item.InstanceName]=[double][Diagnostics.CounterSample]::Calculate($last[$item.InstanceName],$item.Sample)}}
  $before["$category|$name"]=$samples;$result[$name]=$values
 }
 $result
}
while($true){
 if($ParentId -gt 0 -and !(Get-Process -Id $ParentId -ErrorAction SilentlyContinue)){break}
 $cycle=$watch.Elapsed.TotalMilliseconds
 $notes=@();$disks=$null;$network=$null;$gpus=$null
 $output=@{}
 # The process list is the heavy part, so it is read every other turn.
 if(!$Light -and $turn%2 -eq 0){
  $now=$watch.Elapsed.TotalSeconds;$elapsed=if($null -ne $previousTime){$now-$previousTime}else{0};$next=@{};$items=@()
  try{
   $items=@(Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
    $cpu=$null;$seconds=$null;$key=$null
    try{$seconds=$_.TotalProcessorTime.TotalSeconds;$key=([string]$_.Id)+':'+$_.StartTime.ToUniversalTime().Ticks;if($elapsed -gt 0 -and $previous.ContainsKey($key)){$cpu=[math]::Round([math]::Max(0,[math]::Min(100,100*($seconds-$previous[$key])/$elapsed/$cores)),1)};$next[$key]=$seconds}catch{}
    @{name=[string]$_.ProcessName;pid=[int]$_.Id;memoryBytes=[double]$_.WorkingSet64;cpuPercent=$cpu;cpuSeconds=$seconds}
   })
  }catch{$notes+='Processos indisponiveis.'}
  $previous=$next;$previousTime=$now;$output.processes=$items;$output.processCount=$items.Count
 }
 if(!$Light){try{$v=Read-Counters 'PhysicalDisk' @('% Idle Time','Disk Read Bytes/sec','Disk Write Bytes/sec');$disks=@($v['% Idle Time'].Keys | Where-Object {$_ -ne '_Total'} | ForEach-Object {@{name=[string]$_;activePercent=[math]::Max(0,[math]::Min(100,100-$v['% Idle Time'][$_]));readBytesPerSec=$v['Disk Read Bytes/sec'][$_];writeBytesPerSec=$v['Disk Write Bytes/sec'][$_]}})}catch{$notes+='Atividade dos discos indisponivel.'}}
 try{$v=Read-Counters 'Network Interface' @('Bytes Received/sec','Bytes Sent/sec');$network=@($v['Bytes Received/sec'].Keys | ForEach-Object {@{name=[string]$_;receivedBytesPerSec=$v['Bytes Received/sec'][$_];sentBytesPerSec=$v['Bytes Sent/sec'][$_]}})}catch{$notes+='Atividade de rede indisponivel.'}
 # The first GPU reading loads the driver's counters and can take seconds.
 if($turn -gt 1){
  try{
   $v=Read-Counters 'GPU Engine' @('Utilization Percentage');$groups=@{}
   foreach($name in $v['Utilization Percentage'].Keys){
    # Sum processes sharing a hardware engine; do not add different engines.
    if($name -match 'luid_(.+)_phys_(\d+)_eng_(\d+)_engtype_(.+)$'){
     $adapter=$matches[1]+'_phys_'+$matches[2];$engineKey=$adapter+'_eng_'+$matches[3]
     if(!$groups.ContainsKey($adapter)){$groups[$adapter]=@{}}
     $groups[$adapter][$engineKey]=[double]$groups[$adapter][$engineKey]+$v['Utilization Percentage'][$name]
    }
   }
   $gpus=@($groups.Keys | ForEach-Object {$peak=($groups[$_].Values|Measure-Object -Maximum).Maximum;@{id=$_;percent=[math]::Round([math]::Min(100,[double]$peak),1)}})
  }catch{$notes+='GPU: o controlador nao disponibilizou contadores compativeis.'}
  if(!$Light -and $null -eq $devices){$devices=@();try{$devices=@(Get-CimInstance Win32_VideoController -OperationTimeoutSec 3 | ForEach-Object {[string]$_.Name})}catch{}}
 }
 $output.capturedAt=[DateTime]::UtcNow.ToString('o');$output.disks=$disks;$output.network=$network;$output.gpus=$gpus;$output.gpuNames=@($devices);$output.notes=$notes
 $output|ConvertTo-Json -Depth 7 -Compress
 $turn++
 $remaining=$(if($Light){2000}else{1000})-($watch.Elapsed.TotalMilliseconds-$cycle)
 if($remaining -gt 0){Start-Sleep -Milliseconds ([int]$remaining)}
}

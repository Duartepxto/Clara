param([switch]$Updates,[switch]$Temporary,[switch]$Dumps,[switch]$Delivery)
# Runs with administrator rights after the Windows prompt. The places are fixed
# here. It writes no files: the exit code is the space freed, in MB.
$ErrorActionPreference='SilentlyContinue'
$ProgressPreference='SilentlyContinue'
$principal=[Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if(!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){exit -1}
$script:freed=0.0
$link=[IO.FileAttributes]::ReparsePoint
function Clear-Folder([string]$root,[DateTime]$before){
 $top=Get-Item -LiteralPath $root -Force;if(!$top -or ($top.Attributes -band $link)){return}
 $stack=[Collections.Generic.Stack[string]]::new();$stack.Push($root);$folders=[Collections.Generic.List[string]]::new()
 while($stack.Count){
  $folder=[IO.DirectoryInfo]::new($stack.Pop());if(!$folder.Exists -or ($folder.Attributes -band $link)){continue}
  try{$entries=$folder.GetFileSystemInfos()}catch{continue}
  foreach($entry in $entries){
   if($entry.Attributes -band $link){continue}
   if($entry -is [IO.DirectoryInfo]){$folders.Add($entry.FullName);$stack.Push($entry.FullName);continue}
   if($entry.LastWriteTimeUtc -gt $before){continue}
   $size=$entry.Length;try{$entry.Delete();$script:freed+=$size}catch{}
  }
 }
 # Not recursive on purpose: a folder that still holds something stays.
 for($i=$folders.Count-1;$i -ge 0;$i--){try{[IO.Directory]::Delete($folders[$i],$false)}catch{}}
}
$old=[DateTime]::UtcNow.AddDays(-3)
if($Temporary){Clear-Folder (Join-Path $env:SystemRoot 'Temp') $old}
if($Dumps){
 Clear-Folder (Join-Path $env:SystemRoot 'Minidump') ([DateTime]::MaxValue)
 Clear-Folder (Join-Path $env:SystemRoot 'LiveKernelReports') ([DateTime]::MaxValue)
 $dump=Get-Item -LiteralPath (Join-Path $env:SystemRoot 'MEMORY.DMP') -Force;if($dump){$size=$dump.Length;try{$dump.Delete();$script:freed+=$size}catch{}}
}
if($Delivery){$before=[double]((Get-DeliveryOptimizationStatus|Measure-Object FileSizeInCache -Sum).Sum);Delete-DeliveryOptimizationCache -Force;$after=[double]((Get-DeliveryOptimizationStatus|Measure-Object FileSizeInCache -Sum).Sum);$script:freed+=[math]::Max(0,$before-$after)}
# Never while Windows still has an update waiting for a restart.
if($Updates -and !(Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired')){
 $running=@('wuauserv','bits'|Where-Object {(Get-Service $_).Status -eq 'Running'})
 try{foreach($name in 'wuauserv','bits'){Stop-Service $name -Force};if((Get-Service wuauserv).Status -eq 'Stopped'){Clear-Folder (Join-Path $env:SystemRoot 'SoftwareDistribution\Download') ([DateTime]::MaxValue)}}
 finally{foreach($name in $running){Start-Service $name}}
}
exit [int][math]::Min(2000000,[math]::Round($script:freed/1MB))

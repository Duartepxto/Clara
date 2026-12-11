param(
 [ValidateSet('list','set')][string]$Action='list',
 [ValidateSet('user-run','user-folder')][string]$Scope='user-run',
 [string]$Name='',
 [ValidateSet(0,1)][int]$Enabled=1
)
# Lists startup entries and changes only the per-user approval state, the same
# switch used by Task Manager. Entries, commands and shortcuts are never removed.
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$approvedRoot='HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved'
$approvedKey=@{'user-run'='Run';'user-folder'='StartupFolder';'machine-run'='Run';'machine-run32'='Run32';'machine-folder'='StartupFolder'}
function Approval($hive,$scope,$name){
 $path=($hive+'\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\'+$approvedKey[$scope])
 try{$bytes=(Get-ItemProperty -LiteralPath $path -Name $name -ErrorAction Stop).$name}catch{return $true}
 if($bytes -isnot [byte[]] -or $bytes.Length -lt 1){return $true}
 return (($bytes[0] -band 1) -eq 0)
}
function RunEntries($path,$scope,$hive,$manageable){
 if(!(Test-Path -LiteralPath $path)){return @()}
 $key=Get-Item -LiteralPath $path
 @($key.GetValueNames() | Where-Object {$_ -ne ''} | ForEach-Object {
  $command=[string]$key.GetValue($_,'',[Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
  @{id=$scope+':'+$_;scope=$scope;name=[string]$_;command=$command;enabled=(Approval $hive $scope $_);manageable=$manageable}
 })
}
function FolderEntries($folder,$scope,$hive,$manageable){
 if(!$folder -or !(Test-Path -LiteralPath $folder)){return @()}
 @(Get-ChildItem -LiteralPath $folder -File -Force -ErrorAction SilentlyContinue | Where-Object {$_.Name -ne 'desktop.ini'} | ForEach-Object {
  @{id=$scope+':'+$_.Name;scope=$scope;name=[string]$_.Name;command=[string]$_.FullName;enabled=(Approval $hive $scope $_.Name);manageable=$manageable}
 })
}
function List(){
 $items=@()
 $items+=RunEntries 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' 'user-run' 'HKCU:' $true
 $items+=FolderEntries ([Environment]::GetFolderPath('Startup')) 'user-folder' 'HKCU:' $true
 $items+=RunEntries 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run' 'machine-run' 'HKLM:' $false
 $items+=RunEntries 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run' 'machine-run32' 'HKLM:' $false
 $items+=FolderEntries ([Environment]::GetFolderPath('CommonStartup')) 'machine-folder' 'HKLM:' $false
 return $items
}
if($Action -eq 'list'){
 @{capturedAt=[DateTime]::UtcNow.ToString('o');items=@(List)}|ConvertTo-Json -Depth 4 -Compress
 exit
}
if($Name.Length -lt 1 -or $Name.Length -gt 260){throw 'Nome de entrada invalido.'}
$entry=@(List) | Where-Object {$_.scope -eq $Scope -and $_.name -ceq $Name} | Select-Object -First 1
if(!$entry){throw 'A entrada de arranque ja nao existe.'}
$path=$approvedRoot+'\'+$approvedKey[$Scope]
if(!(Test-Path -LiteralPath $path)){New-Item -Path $path -Force | Out-Null}
$bytes=New-Object byte[] 12
if($Enabled -eq 1){$bytes[0]=2}else{
 $bytes[0]=3
 [BitConverter]::GetBytes([DateTime]::UtcNow.ToFileTimeUtc()).CopyTo($bytes,4)
}
New-ItemProperty -LiteralPath $path -Name $Name -PropertyType Binary -Value $bytes -Force | Out-Null
$after=Approval 'HKCU:' $Scope $Name
@{id=$entry.id;scope=$Scope;name=$Name;enabled=$after}|ConvertTo-Json -Compress

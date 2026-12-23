param([Parameter(Mandatory=$true)][ValidateSet('find','run','exists')][string]$Action,[Parameter(Mandatory=$true)][string]$Id)
# Runs the uninstaller that the app itself registered in Windows. The command
# always comes from the registry, never from the caller.
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$roots=@{hklm='HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall';wow='HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall';hkcu='HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall'}
$hive,$key=$Id.Split(':',2)
if(!$roots.ContainsKey($hive) -or !$key -or $key -match '[\\/]'){throw 'Identificador invalido.'}
$path=Join-Path $roots[$hive] $key
function Out-Result($value){$value|ConvertTo-Json -Depth 4 -Compress}
if(!(Test-Path -LiteralPath $path)){Out-Result @{found=$false};exit 0}
if($Action -eq 'exists'){Out-Result @{found=$true};exit 0}
$app=Get-ItemProperty -LiteralPath $path
$command=[string]$app.UninstallString;$file=$null;$arguments=''
if($app.WindowsInstaller -eq 1 -and $key -match '^\{[0-9A-Fa-f-]{36}\}$'){$file=Join-Path $env:SystemRoot 'System32\msiexec.exe';$arguments="/x $key"}
else{
 $command=[Environment]::ExpandEnvironmentVariables($command).Trim()
 if($command -match '^"([^"]+)"\s*(.*)$'){$file=$matches[1];$arguments=$matches[2]}
 elseif($command -match '^(?i)msiexec(\.exe)?\s+(.*)$'){$file=Join-Path $env:SystemRoot 'System32\msiexec.exe';$arguments=$matches[2] -replace '^(?i)/I','/X'}
 elseif($command -match '^(?i)(.+?\.exe)(\s+(.*))?$'){$file=$matches[1];$arguments=[string]$matches[3]}
}
$ready=[bool]($file -and [IO.Path]::IsPathRooted($file) -and (Test-Path -LiteralPath $file -PathType Leaf))
$info=@{found=$true;ready=$ready;name=[string]$app.DisplayName;publisher=[string]$app.Publisher;location=[string]$app.InstallLocation;program=[string]$file}
if($Action -eq 'find' -or !$ready){Out-Result $info;exit 0}
$start=@{FilePath=$file;Wait=$true;PassThru=$true;WorkingDirectory=(Split-Path -LiteralPath $file)};if($arguments){$start.ArgumentList=$arguments}
try{$process=Start-Process @start;$info.code=$process.ExitCode}catch{$info.refused=$true}
$info.found=Test-Path -LiteralPath $path
Out-Result $info

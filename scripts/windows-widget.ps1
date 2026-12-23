param([Parameter(Mandatory=$true)][long]$Handle)
# Ties the widget window to the desktop: it stays behind every other window and
# is still there after «Show desktop».
$ErrorActionPreference='Stop'
Add-Type -Namespace Clara -Name Desk -MemberDefinition @'
[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string c,string n);
[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")] public static extern IntPtr SetOwner(IntPtr h,int i,IntPtr v);
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);
[DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h,uint c);
'@
$window=[IntPtr]$Handle;$desktop=[Clara.Desk]::FindWindow('Progman',[NullString]::Value)
if($desktop -ne [IntPtr]::Zero){[void][Clara.Desk]::SetOwner($window,-8,$desktop)}
[void][Clara.Desk]::SetWindowPos($window,[IntPtr]1,0,0,0,0,0x13)
[Clara.Desk]::GetWindow($window,4) -eq $desktop

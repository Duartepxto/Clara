param([Parameter(Mandatory=$true)][ValidateSet('measure','tree')][string]$Mode)
# Read only. A folder listing already carries sizes and dates, so nothing is
# opened file by file, and several folders are listed at the same time.
# Input: one JSON line. Output: tab separated lines.
$ErrorActionPreference='Stop'
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
$request=[Console]::In.ReadLine()|ConvertFrom-Json
Add-Type -TypeDefinition @'
using System;using System.IO;using System.Text;using System.Linq;using System.Threading;using System.Threading.Tasks;using System.Collections.Generic;using System.Collections.Concurrent;using System.Runtime.InteropServices;
public static class ClaraDisk{
 const int Threads=8,Keep=60;const long Named=1048576;
 static readonly StreamWriter Out=new StreamWriter(Console.OpenStandardOutput(),new UTF8Encoding(false),65536);
 static void Write(string text){lock(Out){Out.Write(text);}}
 public static void Flush(string text){lock(Out){Out.Write(text);Out.Flush();}}
 // The person is waiting for this reading: ask Windows not to slow it down as
 // background work. It ends with the process.
 [StructLayout(LayoutKind.Sequential)] struct Throttling{public uint Version,Control,State;}
 [DllImport("kernel32.dll")] static extern bool SetProcessInformation(IntPtr process,int kind,ref Throttling value,int size);
 [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
 public static void FullSpeed(){try{var value=new Throttling{Version=1,Control=1,State=0};SetProcessInformation(GetCurrentProcess(),4,ref value,12);}catch(Exception){}}
 public static void Read(string id,string root,DateTime before,bool tree){
  long bytes=0,files=0;int left=1;
  var queue=new BlockingCollection<string>(new ConcurrentStack<string>());queue.Add(root);
  ThreadStart work=()=>{foreach(var folder in queue.GetConsumingEnumerable()){
   long sum=0;int count=0,links=0;var top=tree?new List<FileInfo>():null;var text=new StringBuilder();
   try{foreach(var entry in new DirectoryInfo(folder).EnumerateFileSystemInfos()){
    if((entry.Attributes&FileAttributes.Directory)!=0){
     // Links and junctions are never followed.
     if((entry.Attributes&FileAttributes.ReparsePoint)!=0&&IsLink(entry)){links++;continue;}
     Interlocked.Increment(ref left);queue.Add(entry.FullName);
    }else{var file=(FileInfo)entry;if(file.LastWriteTimeUtc>before)continue;
     // Files kept only in the cloud take no space on this disk.
     bool cloud=((int)file.Attributes&0x401000)!=0;if(!cloud)sum+=file.Length;count++;if(tree&&!cloud&&file.Length>=Named)top.Add(file);}
   }}catch(Exception){text.Append("S\t").Append(id).Append('\t').Append(folder).Append('\n');}
   Interlocked.Add(ref bytes,sum);Interlocked.Add(ref files,count);
   if(tree){
    for(int i=0;i<links;i++)text.Append("L\n");
    text.Append("D\t").Append(folder).Append('\t').Append(sum).Append('\t').Append(count).Append('\n');
    foreach(var file in top.OrderByDescending(f=>f.Length).Take(Keep))text.Append("F\t").Append(file.Name).Append('\t').Append(file.Length).Append('\n');
   }
   if(text.Length>0)Write(text.ToString());
   if(Interlocked.Decrement(ref left)==0)queue.CompleteAdding();
  }};
  var all=Enumerable.Range(0,Threads).Select(i=>{var t=new Thread(work);t.IsBackground=true;t.Start();return t;}).ToArray();
  while(!queue.IsCompleted){Thread.Sleep(120);Flush(tree?"":"P\t"+id+"\t"+Interlocked.Read(ref bytes)+"\t"+Interlocked.Read(ref files)+"\n");}
  foreach(var t in all)t.Join();
  Flush(tree?"":"E\t"+id+"\t"+bytes+"\t"+files+"\n");
 }
 // OneDrive folders carry the same flag as links. The reparse tag tells them
 // apart: only links and junctions stand for another place.
 [StructLayout(LayoutKind.Sequential,Pack=4,CharSet=CharSet.Unicode)] struct Found{public uint Attributes;public long A,B,C;public uint SizeHigh,SizeLow,Tag,Reserved;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=260)]public string Name;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=14)]public string Short;}
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr FindFirstFileW(string path,out Found found);
 [DllImport("kernel32.dll")] static extern bool FindClose(IntPtr handle);
 static bool IsLink(FileSystemInfo entry){Found found;var handle=FindFirstFileW(entry.FullName,out found);if(handle==new IntPtr(-1))return true;FindClose(handle);return (found.Tag&0x20000000)!=0;}
}
'@
[ClaraDisk]::FullSpeed()
foreach($job in $request.jobs){
 $before=if($job.before){[DateTime]::Parse($job.before,[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::AdjustToUniversal)}else{[DateTime]::MaxValue}
 [ClaraDisk]::Read([string]$job.id,[string]$job.root,$before,$Mode -eq 'tree')
}
[ClaraDisk]::Flush("Z`n")

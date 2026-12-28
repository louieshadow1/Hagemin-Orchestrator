using System;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Runtime.InteropServices;

// Identify the listener before contacting any local port.
class Host {
    [DllImport("iphlpapi.dll",SetLastError=true)]
    static extern uint GetExtendedTcpTable(IntPtr table,ref int size,bool sort,int family,int tableClass,uint reserved);
    static int Owner(int port){
        int size=0;
        GetExtendedTcpTable(IntPtr.Zero,ref size,false,2,3,0);
        if(size<4||size>10000000)return 2;
        IntPtr table=Marshal.AllocHGlobal(size);
        try{
            if(GetExtendedTcpTable(table,ref size,false,2,3,0)!=0)return 2;
            int count=Marshal.ReadInt32(table),found=0;
            for(int i=0;i<count;i++){
                int o=4+i*24;
                int n=Marshal.ReadByte(table,o+8)*256+Marshal.ReadByte(table,o+9);
                if(n!=port)continue;
                int addr=Marshal.ReadInt32(table,o+4);
                if(addr==0)return 3;
                if(addr!=0x0100007F)continue;
                if(found!=0)return 3;
                found=Marshal.ReadInt32(table,o+20);
            }
            if(found==0)return 0;
            using(var p=Process.GetProcessById(found)){
                using(var outp=Console.OpenStandardOutput()){
                    var bytes=Encoding.UTF8.GetBytes(p.MainModule.FileName);
                    outp.Write(bytes,0,bytes.Length);
                }
            }
            return 0;
        }finally{Marshal.FreeHGlobal(table);}
    }
    [STAThread] public static int Main(string[] args){
        try{
            if(args.Length==2&&args[0]=="owner")return Owner(int.Parse(args[1]));
            if(args.Length!=1)return 1;
            if(args[0]=="browser"){
                string url=Environment.GetEnvironmentVariable("PRESETS_LOCAL_LINK")??"";
                if(!System.Text.RegularExpressions.Regex.IsMatch(url,@"^http://127\.0\.0\.1:[0-9]{1,5}/#[a-f0-9]{48}$"))return 1;
                Environment.SetEnvironmentVariable("PRESETS_LOCAL_LINK",null);
                Process.Start(new ProcessStartInfo(url){UseShellExecute=true});return 0;
            }
            if(args[0]!="gateway"&&args[0]!="cli")return 1;
            var runtime=AppDomain.CurrentDomain.BaseDirectory;
            var start=new ProcessStartInfo(Path.Combine(runtime,"node.exe"),"\""+Path.GetFullPath(Path.Combine(runtime,@"..\app\console.mjs"))+"\" "+args[0]);
            start.WorkingDirectory=Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            start.UseShellExecute=true;start.WindowStyle=ProcessWindowStyle.Normal;
            Environment.SetEnvironmentVariable("NODE_OPTIONS",null);
            Environment.SetEnvironmentVariable("NODE_PATH",null);
            Process.Start(start);
            return 0;
        }catch{return 2;}
    }
}

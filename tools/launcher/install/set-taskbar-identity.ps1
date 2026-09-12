<#
    set-taskbar-identity.ps1 - faz o atalho e a janela do Salutis serem UM
    unico botao na barra de tarefas.

    O PROBLEMA
    ----------
    O Windows agrupa botoes da barra de tarefas pelo AppUserModelID (AUMID).
    O atalho fixado (wscript -> SalutisLauncher.vbs) e a janela do Salutis
    (Chromium em modo --app) tem AUMIDs diferentes por padrao, entao aparecem
    DOIS icones: o fixado e o da janela que acabou de abrir.

    A SOLUCAO
    ---------
    Carimbar no atalho o MESMO AUMID que o Chromium da a janela do app. O
    valor nao e inventado: e LIDO da janela em execucao (propriedade
    PKEY_AppUserModel_ID) e memorizado em `.salutis-launcher/aumid.txt` para
    as proximas instalacoes.

    Efeito colateral util: reescrever o .lnk faz o shell reler o icone, o que
    tambem resolve o icone antigo preso no cache do Explorer.

    Uso:
      powershell -ExecutionPolicy Bypass -File set-taskbar-identity.ps1
      powershell -ExecutionPolicy Bypass -File set-taskbar-identity.ps1 -Aumid "MSEdge...."
#>
[CmdletBinding()]
param(
    [string] $Aumid,
    [string[]] $Atalhos
)

$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential, Pack = 4)]
public struct PropertyKey {
  public Guid fmtid; public uint pid;
  public PropertyKey(Guid g, uint p) { fmtid = g; pid = p; }
}

[StructLayout(LayoutKind.Sequential)]
public class PropVariant : IDisposable {
  ushort vt; ushort r1; ushort r2; ushort r3; IntPtr p; int p2;
  public PropVariant() { vt = 0; }
  public static PropVariant FromString(string s) {
    PropVariant v = new PropVariant();
    v.vt = 31; // VT_LPWSTR
    v.p = Marshal.StringToCoTaskMemUni(s);
    return v;
  }
  public string AsString() { return vt == 31 ? Marshal.PtrToStringUni(p) : null; }
  public void Dispose() { PropVariantClear(this); GC.SuppressFinalize(this); }
  [DllImport("ole32.dll")] static extern int PropVariantClear([In, Out] PropVariant pvar);
}

[ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IPropertyStore {
  int GetCount(out uint c);
  int GetAt(uint i, out PropertyKey k);
  int GetValue(ref PropertyKey k, [In, Out] PropVariant v);
  int SetValue(ref PropertyKey k, [In] PropVariant v);
  int Commit();
}

[ComImport, Guid("0000010b-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IPersistFile {
  int GetClassID(out Guid pClassID);
  [PreserveSig] int IsDirty();
  int Load([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, uint dwMode);
  int Save([MarshalAs(UnmanagedType.LPWStr)] string pszFileName, [MarshalAs(UnmanagedType.Bool)] bool fRemember);
  int SaveCompleted([MarshalAs(UnmanagedType.LPWStr)] string pszFileName);
  int GetCurFile([MarshalAs(UnmanagedType.LPWStr)] out string ppszFileName);
}

[ComImport, Guid("00021401-0000-0000-C000-000000000046")]
public class ShellLink { }

public static class Identidade {
  [DllImport("shell32.dll")]
  static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid,
    [MarshalAs(UnmanagedType.Interface)] out IPropertyStore ps);

  static readonly Guid IID_IPropertyStore = new Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99");
  static readonly PropertyKey PKEY_AppUserModel_ID =
    new PropertyKey(new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), 5);

  /// AUMID de uma janela em execucao.
  public static string DaJanela(IntPtr hwnd) {
    IPropertyStore ps; Guid iid = IID_IPropertyStore;
    if (SHGetPropertyStoreForWindow(hwnd, ref iid, out ps) != 0 || ps == null) return null;
    using (var pv = new PropVariant()) {
      PropertyKey k = PKEY_AppUserModel_ID;
      if (ps.GetValue(ref k, pv) != 0) return null;
      return pv.AsString();
    }
  }

  /// Carimba o AUMID num arquivo .lnk.
  public static void NoAtalho(string caminhoLnk, string aumid) {
    var link = (IPersistFile)(new ShellLink());
    link.Load(caminhoLnk, 2 /* STGM_READWRITE */);
    var store = (IPropertyStore)link;
    using (var pv = PropVariant.FromString(aumid)) {
      PropertyKey k = PKEY_AppUserModel_ID;
      int hr = store.SetValue(ref k, pv);
      if (hr != 0) throw new InvalidOperationException("SetValue falhou: 0x" + hr.ToString("X8"));
      hr = store.Commit();
      if (hr != 0) throw new InvalidOperationException("Commit falhou: 0x" + hr.ToString("X8"));
    }
    link.Save(caminhoLnk, true);
  }

  /// Le o AUMID ja gravado num .lnk (null se nao houver).
  public static string DoAtalho(string caminhoLnk) {
    var link = (IPersistFile)(new ShellLink());
    link.Load(caminhoLnk, 0 /* STGM_READ */);
    var store = (IPropertyStore)link;
    using (var pv = new PropVariant()) {
      PropertyKey k = PKEY_AppUserModel_ID;
      if (store.GetValue(ref k, pv) != 0) return null;
      return pv.AsString();
    }
  }
}
"@ -ErrorAction Stop

$launcherDir = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$repoRoot = Split-Path -Parent (Split-Path -Parent $launcherDir)
$memoria = Join-Path $repoRoot '.salutis-launcher\aumid.txt'

# --- 1. Descobrir o AUMID -----------------------------------------------
if (-not $Aumid) {
    # Identificar a janela pelo TITULO seria frageil e ja se mostrou errado:
    # uma aba do Chrome pessoal com "Salutis" no titulo fez o script ler o
    # AUMID "Chrome" e quase carimbar o navegador pessoal do usuario no
    # atalho. O criterio correto e a LINHA DE COMANDO do processo: so a
    # janela do app tem `--app=` apontando para a nossa URL e o nosso
    # diretorio de perfil, e nao tem `--type=` (que marca processo filho).
    $perfilEsperado = (Join-Path $repoRoot '.salutis-launcher\browser-profile')
    $candidatos = Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" -ErrorAction SilentlyContinue |
        Where-Object {
            $_.CommandLine -and
            $_.CommandLine -like '*--app=*' -and
            $_.CommandLine -notlike '*--type=*' -and
            $_.CommandLine -like ('*' + $perfilEsperado + '*')
        }
    $janela = $null
    foreach ($c in $candidatos) {
        $proc = Get-Process -Id $c.ProcessId -ErrorAction SilentlyContinue
        if ($proc -and $proc.MainWindowHandle -ne 0) { $janela = $proc; break }
    }
    if ($janela) {
        $Aumid = [Identidade]::DaJanela($janela.MainWindowHandle)
        if ($Aumid -and ($Aumid -notmatch '^(Chrome|MSEdge|Microsoft\.)$')) {
            Write-Output "[taskbar] AUMID lido da janela em execucao: $Aumid"
            $pastaMemoria = Split-Path -Parent $memoria
            if (-not (Test-Path -LiteralPath $pastaMemoria)) { New-Item -ItemType Directory -Path $pastaMemoria -Force | Out-Null }
            Set-Content -LiteralPath $memoria -Value $Aumid -Encoding UTF8 -NoNewline
        }
    }
}
if (-not $Aumid -and (Test-Path -LiteralPath $memoria)) {
    $Aumid = (Get-Content -LiteralPath $memoria -Raw).Trim()
    if ($Aumid) { Write-Output "[taskbar] AUMID memorizado de instalacao anterior: $Aumid" }
}
if (-not $Aumid) {
    Write-Output '[taskbar] Nenhum AUMID disponivel.'
    Write-Output '          Abra o Salutis uma vez (clique no icone ou `npm run salutis -- app`)'
    Write-Output '          e rode este script de novo - ele le a identidade da janela aberta.'
    exit 2
}

# --- 2. Aplicar nos atalhos ---------------------------------------------
if (-not $Atalhos -or $Atalhos.Count -eq 0) {
    $Atalhos = @(
        (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Salutis Care OS.lnk'),
        (Join-Path ([Environment]::GetFolderPath('Programs')) 'Salutis Care OS.lnk'),
        # Copia que o Windows cria ao FIXAR na barra de tarefas - e ela que
        # manda no botao fixado, nao o atalho original.
        (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Salutis Care OS.lnk')
    )
}

$aplicados = 0
foreach ($atalho in $Atalhos) {
    if (-not (Test-Path -LiteralPath $atalho)) {
        Write-Output "[taskbar] ausente (ignorado): $atalho"
        continue
    }
    try {
        [Identidade]::NoAtalho($atalho, $Aumid)
        $conferido = [Identidade]::DoAtalho($atalho)
        if ($conferido -eq $Aumid) {
            Write-Output "[taskbar] OK: $atalho"
            $aplicados++
        } else {
            Write-Output "[taskbar] NAO CONFIRMADO: $atalho (leu '$conferido')"
        }
    } catch {
        Write-Output "[taskbar] falhou em $atalho : $($_.Exception.Message)"
    }
}

Write-Output ''
Write-Output "[taskbar] $aplicados atalho(s) com a identidade da janela do Salutis."
Write-Output '[taskbar] Reinicie o Explorer (ou faca logoff) para a barra de tarefas reagrupar.'

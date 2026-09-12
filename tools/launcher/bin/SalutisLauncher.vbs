' SalutisLauncher.vbs - inicializador SILENCIOSO do Salutis Care OS.
'
' Por que este arquivo existe: mesmo com "-WindowStyle Hidden", chamar
' powershell.exe direto de um atalho pisca uma janela de console por uma
' fracao de segundo. Executado por wscript.exe, o metodo Shell.Run com
' intWindowStyle = 0 nao cria janela nenhuma - e o unico caminho realmente
' silencioso no Windows sem introduzir um executavel proprio.
'
' Uso: e o alvo do atalho "Salutis Care OS" (barra de tarefas / menu
' iniciar / inicializacao do Windows). Argumentos opcionais sao repassados
' para SalutisTray.ps1 (ex.: -NoOpen, -NoStart).
Option Explicit

Dim fso, shell, pastaBase, scriptTray, comando, argumentos, i

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

pastaBase = fso.GetParentFolderName(WScript.ScriptFullName)
scriptTray = fso.BuildPath(pastaBase, "SalutisTray.ps1")

If Not fso.FileExists(scriptTray) Then
  MsgBox "Salutis Launcher: arquivo nao encontrado:" & vbCrLf & scriptTray, 16, "Salutis Care OS"
  WScript.Quit 1
End If

argumentos = ""
For i = 0 To WScript.Arguments.Count - 1
  argumentos = argumentos & " " & WScript.Arguments(i)
Next

' DPI: sem isto o processo do PowerShell nao e ciente de DPI e o Windows
' desenha a bandeja em resolucao logica para depois AMPLIAR por bitmap - o
' que deixa texto e icones borrados em telas com escala (125%, 150%...).
' __COMPAT_LAYER e a forma documentada de marcar o processo como ciente de
' DPI sem manifesto proprio e sem custo de inicializacao.
shell.Environment("Process")("__COMPAT_LAYER") = "HighDpiAware"

comando = "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & scriptTray & """" & argumentos

' 0 = janela oculta; False = nao espera o termino (a bandeja fica residente).
shell.Run comando, 0, False

<#
    make-icon.ps1 - gera o icone do Salutis a partir do LOGO OFICIAL.

    ORIGEM DO ATIVO (nao redesenhado, nao aproximado):
      apps/web/src/assets/branding/logo-login.svg
    marcado "Oficial" em apps/web/src/assets/branding/README.md, usado por
    LoginBrand.jsx ("logo oficial do Salutis Care OS") e byte a byte igual ao
    arquivo de marketing OneDrive/2-Salutis/Marketing/Logo/Logo.svg
    (SHA-256 db31f0fb...ad1fa4, conferido).

    RECORTE: o logotipo e um lockup (simbolo + "Salutis Care OS / INTELIGENCIA
    EM CUIDAR / powered by ISA"). Em 16-48 px o letreiro fica ilegivel - licao
    que o proprio repositorio ja registrou em IconRegistry.js, onde o icone e
    o "simbolo isolado do logotipo oficial". Este script localiza o simbolo
    por deteccao de conteudo e converte a caixa para unidades do viewBox, de
    modo que o recorte seja VETORIAL, nao um corte de bitmap.

    RASTERIZACAO: Chromium ja instalado (Edge/Chrome) em modo headless, com
    fundo transparente. Nenhuma dependencia nova, nenhum conversor externo.

    LIMITACAO CONHECIDA (medida, nao suposta): rasterizar CADA tamanho
    separadamente do vetor seria o ideal, mas o Chromium headless mostrou-se
    instavel por tamanho nesta maquina - em varias resolucoes (120, 128, 130,
    256 numa amostragem) ele nao produz arquivo algum, e em outras devolve a
    arte em escala errada. Por isso o vetor e rasterizado UMA vez em 512 px,
    com verificacao de enquadramento, e os tamanhos finais saem dai por
    reamostragem bicubica de alta qualidade - que e o que as ferramentas de
    icone fazem e o que produz borda limpa em 16 px.

    Uso:
      powershell -ExecutionPolicy Bypass -File make-icon.ps1
      powershell -ExecutionPolicy Bypass -File make-icon.ps1 -Forcar
      powershell -ExecutionPolicy Bypass -File make-icon.ps1 -Completo
#>
[CmdletBinding()]
param(
    [string] $Origem,
    [string] $Saida,
    [string] $SaidaPng,
    [switch] $Completo,
    [switch] $Forcar
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$installDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$launcherDir = Split-Path -Parent $installDir
$repoRoot    = Split-Path -Parent (Split-Path -Parent $launcherDir)

if (-not $Origem)   { $Origem   = Join-Path $repoRoot 'apps\web\src\assets\branding\logo-login.svg' }
if (-not $Saida)    { $Saida    = Join-Path $launcherDir 'assets\salutis.ico' }
if (-not $SaidaPng) { $SaidaPng = Join-Path $launcherDir 'assets\salutis-256.png' }

if (-not (Test-Path -LiteralPath $Origem)) { throw "Logo oficial nao encontrado: $Origem" }
if ((Test-Path -LiteralPath $Saida) -and -not $Forcar) {
    Write-Output "[make-icon] ja existe: $Saida (use -Forcar para regerar)"
    exit 0
}
$pastaSaida = Split-Path -Parent $Saida
if (-not (Test-Path -LiteralPath $pastaSaida)) { New-Item -ItemType Directory -Path $pastaSaida -Force | Out-Null }

# ---------------------------------------------------------------- utilitarios

function Set-AtributosDaRaiz {
    # Reescreve width/height/viewBox APENAS na tag <svg> raiz.
    #
    # Por que uma funcao dedicada: [regex]::Replace($t, $p, $novo, 1) NAO
    # significa "substituir uma vez" - o quarto parametro dessa sobrecarga e
    # RegexOptions, e o 1 era lido como IgnoreCase. O efeito era reescrever
    # tambem o <image width="878" height="879"> embutido no ativo oficial, o
    # que deslocava o desenho e gerava um icone vazio.
    param([string] $Svg, [int] $Lado, [string] $ViewBox)
    $m = [regex]::Match($Svg, '<svg [^>]*>')
    if (-not $m.Success) { throw 'SVG sem tag raiz <svg>.' }
    $tag = $m.Value
    $tag = [regex]::Replace($tag, 'width="[0-9.]+"', ('width="' + $Lado + '"'))
    $tag = [regex]::Replace($tag, 'height="[0-9.]+"', ('height="' + $Lado + '"'))
    if ($ViewBox) { $tag = [regex]::Replace($tag, 'viewBox="[^"]+"', ('viewBox="' + $ViewBox + '"')) }
    return $Svg.Remove($m.Index, $m.Length).Insert($m.Index, $tag)
}

function Find-Chromium {
    $candidatos = @(
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
    )
    foreach ($c in $candidatos) { if ($c -and (Test-Path -LiteralPath $c)) { return $c } }
    return $null
}

function Get-Pixels {
    param([System.Drawing.Bitmap] $Bitmap)
    $rect = New-Object System.Drawing.Rectangle -ArgumentList @(0, 0, $Bitmap.Width, $Bitmap.Height)
    $dados = $Bitmap.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $bytes = New-Object byte[] ($dados.Stride * $Bitmap.Height)
    [System.Runtime.InteropServices.Marshal]::Copy($dados.Scan0, $bytes, 0, $bytes.Length)
    $stride = $dados.Stride
    $Bitmap.UnlockBits($dados)
    return @{ Bytes = $bytes; Stride = $stride }
}

function Get-CaixaDeConteudo {
    # Bounding box dos pixels com alfa relevante.
    param([System.Drawing.Bitmap] $Bitmap, [int] $Limiar = 24)
    $info = Get-Pixels -Bitmap $Bitmap
    $bytes = $info.Bytes; $stride = $info.Stride
    $minX = $Bitmap.Width; $maxX = -1; $minY = $Bitmap.Height; $maxY = -1
    for ($y = 0; $y -lt $Bitmap.Height; $y++) {
        $base = $y * $stride
        for ($x = 0; $x -lt $Bitmap.Width; $x++) {
            if ($bytes[$base + ($x * 4) + 3] -gt $Limiar) {
                if ($x -lt $minX) { $minX = $x }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }
    if ($maxX -lt 0) { return $null }
    return @{ X = $minX; Y = $minY; Largura = ($maxX - $minX + 1); Altura = ($maxY - $minY + 1) }
}

function Test-Enquadramento {
    # Verificacao GEOMETRICA (invariante a escala): como o viewBox foi
    # recortado no simbolo mais margem, o desenho tem de ocupar quase toda a
    # arte. Rejeita render corrompido/parcial.
    param([System.Drawing.Bitmap] $Bitmap)
    $caixa = Get-CaixaDeConteudo -Bitmap $Bitmap -Limiar 8
    if (-not $caixa) { return $false }
    return (($caixa.Largura / $Bitmap.Width) -ge 0.70) -and (($caixa.Altura / $Bitmap.Height) -ge 0.70)
}

function Get-CaixaDoSimbolo {
    # Primeiro bloco de linhas com conteudo a partir do topo = simbolo. Um vao
    # vertical vazio de pelo menos 2% da altura separa o simbolo do letreiro;
    # vaos menores sao internos ao proprio desenho.
    param([System.Drawing.Bitmap] $Bitmap)
    $info = Get-Pixels -Bitmap $Bitmap
    $bytes = $info.Bytes; $stride = $info.Stride
    $largura = $Bitmap.Width; $altura = $Bitmap.Height; $LIMIAR = 24

    $temConteudo = New-Object bool[] $altura
    for ($y = 0; $y -lt $altura; $y++) {
        $base = $y * $stride
        for ($x = 0; $x -lt $largura; $x++) {
            if ($bytes[$base + ($x * 4) + 3] -gt $LIMIAR) { $temConteudo[$y] = $true; break }
        }
    }
    $vaoMinimo = [int]($altura * 0.02)
    $inicio = -1; $fim = -1
    for ($y = 0; $y -lt $altura; $y++) {
        if ($temConteudo[$y]) {
            if ($inicio -lt 0) { $inicio = $y }
            $fim = $y
        } elseif ($inicio -ge 0) {
            $vao = 0
            for ($k = $y; ($k -lt $altura) -and (-not $temConteudo[$k]); $k++) { $vao++ }
            if ($vao -ge $vaoMinimo) { break }
        }
    }
    if ($inicio -lt 0) { throw 'A imagem rasterizada esta vazia.' }

    $esquerda = $largura; $direita = -1
    for ($y = $inicio; $y -le $fim; $y++) {
        $base = $y * $stride
        for ($x = 0; $x -lt $largura; $x++) {
            if ($bytes[$base + ($x * 4) + 3] -gt $LIMIAR) {
                if ($x -lt $esquerda) { $esquerda = $x }
                if ($x -gt $direita) { $direita = $x }
            }
        }
    }
    return @{ X = $esquerda; Y = $inicio; Largura = ($direita - $esquerda + 1); Altura = ($fim - $inicio + 1) }
}

function New-Redimensionado {
    param([System.Drawing.Bitmap] $Fonte, [int] $Lado)
    $bmp = New-Object System.Drawing.Bitmap -ArgumentList @($Lado, $Lado, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.SmoothingMode = 'HighQuality'
    $g.PixelOffsetMode = 'HighQuality'
    $g.CompositingQuality = 'HighQuality'
    $alvo = New-Object System.Drawing.Rectangle -ArgumentList @(0, 0, $Lado, $Lado)
    $g.DrawImage($Fonte, $alvo)
    $g.Dispose()
    return $bmp
}

function ConvertTo-BytesDib {
    # Bytes DIB no layout do ICO: BITMAPINFOHEADER com altura DOBRADA
    # (XOR + mascara AND), pixels BGRA de baixo para cima, mascara zerada
    # (a transparencia vem do alfa dos 32 bits). Entradas DIB nos tamanhos
    # pequenos porque System.Drawing.Icon - usado pela bandeja - nao
    # decodifica ICO com payload PNG.
    param([System.Drawing.Bitmap] $Bitmap)
    $largura = $Bitmap.Width; $altura = $Bitmap.Height
    $info = Get-Pixels -Bitmap $Bitmap
    $pixels = $info.Bytes; $stride = $info.Stride

    $bytesMascara = ([int][Math]::Floor(($largura + 31) / 32)) * 4
    $memoria = New-Object System.IO.MemoryStream
    $w = New-Object System.IO.BinaryWriter($memoria)
    $w.Write([UInt32] 40)
    $w.Write([Int32] $largura)
    $w.Write([Int32] ($altura * 2))
    $w.Write([UInt16] 1)
    $w.Write([UInt16] 32)
    $w.Write([UInt32] 0)
    $w.Write([UInt32] (($largura * $altura * 4) + ($bytesMascara * $altura)))
    $w.Write([Int32] 0); $w.Write([Int32] 0)
    $w.Write([UInt32] 0); $w.Write([UInt32] 0)
    for ($y = $altura - 1; $y -ge 0; $y--) { $w.Write($pixels, ($y * $stride), ($largura * 4)) }
    $w.Write((New-Object byte[] ($bytesMascara * $altura)))
    $w.Flush()
    $bytes = $memoria.ToArray()
    $w.Dispose(); $memoria.Dispose()
    # A virgula impede o PowerShell de DESENROLAR o byte[] no pipeline (sem
    # ela o chamador recebe Object[] e o BinaryWriter grava lixo).
    return , $bytes
}

# ------------------------------------------------------------------ execucao

$chromium = Find-Chromium
if (-not $chromium) { throw 'Nenhum Chromium (Edge/Chrome) encontrado para rasterizar o SVG oficial.' }

$temp = Join-Path ([System.IO.Path]::GetTempPath()) ('salutis-icone-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp -Force | Out-Null
try {
    $svgOriginal = Get-Content -LiteralPath $Origem -Raw

    $mvb = [regex]::Match($svgOriginal, 'viewBox="([-0-9.]+) ([-0-9.]+) ([-0-9.]+) ([-0-9.]+)"')
    if (-not $mvb.Success) { throw 'O SVG oficial nao declara viewBox - impossivel recortar por vetor.' }
    $cultura = [System.Globalization.CultureInfo]::InvariantCulture
    $vbX = [double]::Parse($mvb.Groups[1].Value, $cultura)
    $vbY = [double]::Parse($mvb.Groups[2].Value, $cultura)
    $vbW = [double]::Parse($mvb.Groups[3].Value, $cultura)
    $vbH = [double]::Parse($mvb.Groups[4].Value, $cultura)

    $contador = 0
    function New-RasterDoVetor {
        param([int] $Lado, [string] $ViewBox)
        $script:contador++
        $corpo = Set-AtributosDaRaiz -Svg $svgOriginal -Lado $Lado -ViewBox $ViewBox
        $arquivoSvg = Join-Path $temp ("render-$script:contador.svg")
        [System.IO.File]::WriteAllText($arquivoSvg, $corpo, (New-Object System.Text.UTF8Encoding($false)))
        $arquivoPng = Join-Path $temp ("render-$script:contador.png")
        $argumentos = @(
            '--headless=new', '--disable-gpu', '--no-sandbox',
            ('--user-data-dir=' + (Join-Path $temp ("perfil-$script:contador"))),
            ('--screenshot=' + $arquivoPng),
            ('--window-size=' + $Lado + ',' + $Lado),
            '--default-background-color=00000000',
            '--hide-scrollbars',
            '--force-device-scale-factor=1',
            '--virtual-time-budget=3000',
            $arquivoSvg
        )
        Start-Process -FilePath $chromium -ArgumentList $argumentos -WindowStyle Hidden -Wait | Out-Null
        if (-not (Test-Path -LiteralPath $arquivoPng)) { return $null }
        $carregado = [System.Drawing.Bitmap]::FromFile($arquivoPng)
        $copia = New-Object System.Drawing.Bitmap -ArgumentList @($carregado)
        $carregado.Dispose()
        return $copia
    }

    # 1. Rasterizacao base (logotipo inteiro) para localizar o simbolo.
    $LADO_BASE = 1024
    $base = $null
    for ($tentativa = 1; $tentativa -le 4 -and -not $base; $tentativa++) {
        $base = New-RasterDoVetor -Lado $LADO_BASE -ViewBox $null
    }
    if (-not $base) { throw 'A rasterizacao base nao produziu imagem.' }

    # 2. Caixa do simbolo, convertida para unidades do viewBox (recorte vetorial).
    if ($Completo) {
        $recorteVB = '{0} {1} {2} {3}' -f $vbX, $vbY, $vbW, $vbH
        Write-Output '[make-icon] usando o logotipo COMPLETO (-Completo)'
    } else {
        $caixa = Get-CaixaDoSimbolo -Bitmap $base
        Write-Output ('[make-icon] simbolo localizado no logotipo oficial: {0}x{1} px em ({2},{3})' -f $caixa.Largura, $caixa.Altura, $caixa.X, $caixa.Y)
        $escalaX = $vbW / $LADO_BASE
        $escalaY = $vbH / $LADO_BASE
        $ladoVB = ([Math]::Max($caixa.Largura, $caixa.Altura) * 1.12) * [Math]::Max($escalaX, $escalaY)
        $x0 = $vbX + (($caixa.X + ($caixa.Largura / 2.0)) * $escalaX) - ($ladoVB / 2.0)
        $y0 = $vbY + (($caixa.Y + ($caixa.Altura / 2.0)) * $escalaY) - ($ladoVB / 2.0)
        $recorteVB = '{0} {1} {2} {3}' -f $x0.ToString($cultura), $y0.ToString($cultura), $ladoVB.ToString($cultura), $ladoVB.ToString($cultura)
    }
    $base.Dispose()

    # 3. Mestre: uma unica rasterizacao do vetor ja recortado, verificada.
    $LADO_MESTRE = 1024
    $mestre = $null
    for ($tentativa = 1; $tentativa -le 4; $tentativa++) {
        $candidato = New-RasterDoVetor -Lado $LADO_MESTRE -ViewBox $recorteVB
        if ($candidato -and (Test-Enquadramento -Bitmap $candidato)) { $mestre = $candidato; break }
        if ($candidato) { $candidato.Dispose() }
        Write-Output ('[make-icon] mestre saiu mal enquadrado - refazendo ({0}/4)' -f $tentativa)
    }
    if (-not $mestre) { throw 'Nao foi possivel rasterizar o simbolo a partir do vetor.' }
    Write-Output ("[make-icon] mestre vetorial rasterizado em ${LADO_MESTRE}x${LADO_MESTRE} px")

    # 4. Tamanhos finais, por reamostragem de alta qualidade, cada um verificado.
    $tamanhos = @(16, 20, 24, 32, 40, 48, 64, 128, 256)
    $LIMITE_DIB = 64
    $imagens = @()
    foreach ($lado in $tamanhos) {
        $bmp = New-Redimensionado -Fonte $mestre -Lado $lado
        if (-not (Test-Enquadramento -Bitmap $bmp)) { throw "O icone de $lado px saiu mal enquadrado." }
        if ($lado -le $LIMITE_DIB) {
            $bytes = [byte[]] (ConvertTo-BytesDib -Bitmap $bmp)
            $formato = 'DIB'
        } else {
            $memoria = New-Object System.IO.MemoryStream
            $bmp.Save($memoria, [System.Drawing.Imaging.ImageFormat]::Png)
            $bytes = $memoria.ToArray()
            $memoria.Dispose()
            $formato = 'PNG'
        }
        $imagens += , @{ Tamanho = $lado; Bytes = $bytes; Formato = $formato }
        if ($lado -eq 256) { $bmp.Save($SaidaPng, [System.Drawing.Imaging.ImageFormat]::Png) }
        $bmp.Dispose()
    }
    $mestre.Dispose()

    # 5. ICO multi-resolucao (ICONDIR + uma entrada por tamanho).
    $stream = [System.IO.File]::Create($Saida)
    $escritor = New-Object System.IO.BinaryWriter($stream)
    try {
        $escritor.Write([UInt16] 0)
        $escritor.Write([UInt16] 1)
        $escritor.Write([UInt16] $imagens.Count)
        $deslocamento = 6 + (16 * $imagens.Count)
        foreach ($imagem in $imagens) {
            $dimensao = if ($imagem.Tamanho -ge 256) { 0 } else { $imagem.Tamanho }
            $escritor.Write([Byte] $dimensao)
            $escritor.Write([Byte] $dimensao)
            $escritor.Write([Byte] 0)
            $escritor.Write([Byte] 0)
            $escritor.Write([UInt16] 1)
            $escritor.Write([UInt16] 32)
            $escritor.Write([UInt32] $imagem.Bytes.Length)
            $escritor.Write([UInt32] $deslocamento)
            $deslocamento += $imagem.Bytes.Length
        }
        foreach ($imagem in $imagens) { $escritor.Write($imagem.Bytes) }
    } finally {
        $escritor.Dispose(); $stream.Dispose()
    }

    $resumo = ($imagens | ForEach-Object { "$($_.Tamanho)($($_.Formato))" }) -join ' '
    Write-Output ('[make-icon] icone gerado: {0} ({1} bytes) - {2}' -f $Saida, (Get-Item -LiteralPath $Saida).Length, $resumo)
    Write-Output ('[make-icon] PNG 256: {0}' -f $SaidaPng)
    Write-Output ('[make-icon] origem: {0}' -f $Origem)
} finally {
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}

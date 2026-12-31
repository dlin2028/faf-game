import { requireFact, sha256 } from './files.mjs'

const environment = [
  ['USERPROFILE', 'home'],
  ['HOME', 'home'],
  ['LOCALAPPDATA', 'home\\AppData\\Local'],
  ['APPDATA', 'home\\AppData\\Roaming'],
  ['TEMP', 'temp'],
  ['TMP', 'temp'],
]
const folders = ['home\\AppData\\Local', 'home\\AppData\\Roaming', 'temp']

function powershell(source) {
  const setup = environment.map(([key, dir]) =>
    `$info.EnvironmentVariables['${key}'] = Join-Path $run '${dir}'`)
  return source
    .replace("'cache','vault','local'", `'cache','vault','${folders.join("','")}'`)
    .replace("$info.EnvironmentVariables['LOCALAPPDATA'] = Join-Path $run 'local'", setup.join('\n'))
    .replace("'/nosteam',", "'/nosteam','/nolauncher',")
}

function batch(source) {
  const paths = folders.map(dir => `"%SESSION%\\${dir}"`)
  const setup = environment.map(([key, dir]) => `set "${key}=%SESSION%\\${dir}"`)
  return source.replaceAll('\r\n', '\n')
    .replace('mkdir "%SESSION%\\local"', 'mkdir ' + paths.join(' '))
    .replace('set "LOCALAPPDATA=%SESSION%\\local"', setup.join('\n'))
    .replace(' /nosteam ', ' /nosteam /nolauncher ')
}

const launchers = new Map([
  ['Play.ps1', {
    build: powershell,
    input: '7036014e323b9a102234be18b8c68af82e139b0637b60a0bb142004f588a96d0',
    output: '99a51071960c09b20856eff57d2f248d795155adb21c937c354dae00882a62b3',
  }],
  ['Play.cmd', {
    build: batch,
    input: '1847ac5591fea182e8ce4923877fd68d6a6790e2960d67c191c94da7162793b6',
    output: 'eb57f20f284850e327e0b0f939802f000d54187b99cf02c3c0c01dc72a5771d7',
  }],
])

export function localLauncher(path, bytes) {
  const profile = launchers.get(path)
  requireFact(profile && sha256(bytes) === profile.input, 'Unexpected local launcher input ' + path)
  const result = Buffer.from(profile.build(bytes.toString('utf8')))
  requireFact(sha256(result) === profile.output, 'Unexpected local launcher output ' + path)
  return result
}

// The adapter negotiates directly with its peers. Keep LAN plans unchanged.
export function playerLauncher(path, bytes) {
  if (path === 'Play.cmd') return localLauncher(path, bytes)
  requireFact(path === 'Play.ps1' && sha256(bytes) === '9c73bc09a85438df3939619b20a2741e54f09aa1979bbc6268edd45f253d51da',
    'Unexpected player launcher input ' + path)
  const lines = bytes.toString('utf8').split('\n').filter(line => !line.includes('NativeNegotiation'))
  const local = powershell(lines.join('\n'))
  const plan = "    $launch += @('/gpgnet',('127.0.0.1:' + $AdapterPort))"
  const result = Buffer.from(local.replace(plan + ' + $features', plan))
  requireFact(sha256(result) === 'd6782d91b7309dab97623fec4ea9281807c4d2410dd8a09901d01a3ecab35e78',
    'Unexpected player launcher output')
  return result
}

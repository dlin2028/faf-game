import {sha256} from './generate.mjs'

const approved = '15a165267c934150edb447cdba8d9e7b287590cd64a65b0c1791abc7a95ea079'
const header = '         stack traceback:'

function scan(text, role, signature) {
  const lines = text.split(/\r?\n/)
  let warnings = 0, exception = null, started = false
  for (const [i,line] of lines.entries()) {
    if (/D2V\d+\|/.test(line)) {
      if (role === 'control') throw Error('A D2 log cannot be its own control')
      started = true
    }
    const warning = /^\s*warning[:]/i.test(line)
    if (warning) warnings++
    if (warning && sha256(line) === signature) {
      if (started || exception || lines[i+1] !== header)
        throw Error('Rejected startup fault in ' + role + ' at line ' + (i+1))
      exception = {line:i+1, message:line}
      continue
    }
    if (line === header && exception?.line === i) continue
    if (/^\s*(?:fatal|exception|error|fault):|\btraceback\b/i.test(line) ||
        warning && /\b(?:fault|error|exception|fatal|callback|failed|VisionRadius)\b|nil value|could not load mesh|misses bone|bone .*unknown|bone .*not found/i.test(line)) {
      throw Error('Rejected diagnostic in ' + role + ' at line ' + (i+1))
    }
  }
  return {warnings, exception}
}

export function diagnostics(text, control = null, signature = approved) {
  const {warnings, exception} = scan(text, 'trial', signature)
  if (!exception) return {warnings, qualifiedException:null}
  if (!control) throw Error('Startup fault requires a separate matched control')
  const baseline = scan(control, 'control', signature)
  if (baseline.exception?.message !== exception.message)
    throw Error('Control lacks the same startup fault')
  return {warnings, qualifiedException:{kind:'SessionInit/GetPreference', count:1, signature,
    trialLine:exception.line, controlLine:baseline.exception.line, control:sha256(control)}}
}

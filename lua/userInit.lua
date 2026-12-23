doscript('/lua/Prelude.lua')

function WaitSeconds(seconds)
    coroutine.yield(seconds)
end

-- RTS Core's built-in screenshot callback sends a localized format string.
-- No translation catalog is installed. Keep its default text.
function LOC(text)
    return (string.gsub(text,'^<LOC [^>]+>',''))
end
function LOCF(text,...)
    return string.format(LOC(text),...)
end

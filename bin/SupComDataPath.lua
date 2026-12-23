-- Only expose this game's runtime directories.
path = {
    { dir = InitFileDir .. '/../lua', mountpoint = '/lua' },
    { dir = InitFileDir .. '/../maps', mountpoint = '/maps' },
}
hook = {}
protocols = {}

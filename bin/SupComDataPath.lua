-- Only expose this game's runtime directories.
path = {
    { dir=InitFileDir .. '/../rigs/standard', mountpoint='/' },
    { dir=InitFileDir .. '/../rigs', mountpoint='/' },
    { dir = InitFileDir .. '/../lua', mountpoint = '/lua' },
    { dir = InitFileDir .. '/../maps', mountpoint = '/maps' },
}
hook = {}
protocols = {}

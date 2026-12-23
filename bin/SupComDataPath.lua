-- The root is supplied by RTS Core's --game-dir argument.
path = {
    {dir=fa_path .. '/gamedata/units.scd', mountpoint='/'},
    {dir=fa_path .. '/lua', mountpoint='/lua'},
    {dir=fa_path .. '/maps', mountpoint='/maps'},
}
hook = {}
custom_vault_path = fa_path

# Choose a field and start a game

Preserve the direct `Play.cmd` shortcut and typed `Play.ps1` parameters.
Add `Maps.cmd` and `Maps.ps1` at the top of the private Windows build.
The picker uses Windows Presentation Foundation (WPF) and a Windows
PowerShell host that permits local scripts. During local tests, PowerShell 7
allowed local scripts and the Windows PowerShell 5.1 host refused them.
Preserve both execution policies. Do not depend on a particular IDE or on
its private runtime location. Keep the direct CMD play route separate from
the optional picker. No network, browser, original installation, system
setting changes or runtime Node.js process are necessary to browse.

## Directory and terrain

Generate `fields.json` during the same pass as the map files and include
it in the verified package. Use UTF-8 and LF with one trailing newline.
The top level contains format 1 and an ordered fields array. Produce
exactly one record per manifest scenario. Require the same ID, title
and seat count in the same order. For each record provide these values.

* The members `id`, `title`, `description`, `side`, `wet`, `slots`
  and `series` describe a field. Use Atlas for the 54 new fields and
  Relay for the seven prior independent scenarios. Use actual flooded
  cells for wetness. The water setting alone is insufficient on A46/A47.
* The `starts` array holds triples of army number, X and Z. Keep the
  scenario order and labels, including descending labels. The `mass`
  and `hydro` arrays hold pairs of X and Z. Preserve sites exactly,
  use only the generated map's values and preserve all resource counts.
* Never transmit a stock association as a lookup key. No original map
  ID, source path, mount, profile, URL or executable command belongs in
  this file.

Use a map's generated preview as its picture. Derive the virtual filename
from the validated versioned scenario path. Read only the bounded preview
prefix of our SCMAP. Require the signature and version, exact side lengths,
the specified UTF-16LE title and terminator, the extra zero word, the
262272-byte DDS, and a single 256 by 256 BGRA plane without compression.
Use the actual pixels at 128 bytes from the DDS start. Other files,
dimensions and formats fail closed. The UI never evaluates Lua or loads
XAML from map content. Place the labels over the image with X to the right
and Z down, each scaled by preview side divided by field side.

## Interaction

Show the selected map prominently with visible starts, resource counts,
size and seat capacity. Let the user toggle site visibility. Provide
search by title or ID, and selection by seat capacity and wet or dry
terrain. Show an empty result clearly. Prevent starting an absent or
stale selection. Changing a filter must update the displayed map and
launch target together. The four factions and optional positive integer
seed govern direct skirmish. Allow Escape to close the picker without
creating a session. Supply keyboard access and readable contrast. The
capacity is a limit, not a promise about automatic opposition.

## Direct private LAN

Use the same `Play.ps1` launch implementation for the picker and terminal.
The standard map, replay, menu and adapter routes stay distinct. Two
additional modes use the normal 3840 LAN lobby observed in
[L04](../reference/fixtures/L04/README.md). Defaults can connect two
local clients on the same PC. The caller may explicitly choose a LAN
interface and a private peer. Never launch a peer, change firewall
settings, connect to a service or select a scenario automatically on a
joining computer. Mark both modes as requiring the same development build.
There is no vanilla protocol mapping in this feature.

1. A host uses `-HostPort P -Map ID` and the selected versioned folder
   with no filename. A guest uses `-JoinPort P -PeerAddress A` on UDP
   and takes the host's choice of map. Keep the host and guest roles
   mutually exclusive. Preserve all native session validation. Use the
   ordinary launch arguments from L04, including the two zero peer-feature
   variables. Use the game client's controls for seat, team, option and
   ready changes. Dismiss the first-run changelog with Escape.
2. Accept a local bind IP via `-LocalAddress` and a short player name
   via `-PlayerName`. Default each address to 127.0.0.1. Require canonical
   dotted decimal IPv4. LAN mode accepts private unicast endpoints in
   10/8, 172.16/12 or 192.168/16. Require matching loopback or LAN
   scope, a real active local interface and no wildcard addresses.
   Use a nonprivileged port distinct from discovery port 15000. Accept
   only identifier characters in the player name and no console text.
3. Clear inherited SCFA overrides on all launch paths. Give the launched
   process its own cache, vault, session directory, preferences and replay.
   Keep startup and native errors visible. Never change signing,
   execution policy, system network settings or the original installation.
4. Provide `-ShowPlan` on Play.ps1 to inspect typed launch arguments without
   opening the engine, sockets or session directories. Test valid and
   invalid modes, path containment and address handling. Verify the
   packaged preview and input controls offline, including all maps, one
   filtered empty list, an actual skirmish and a private loopback pair.

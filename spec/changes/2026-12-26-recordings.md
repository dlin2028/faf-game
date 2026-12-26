# Recordings in the field atlas

A local player needs to find their own recordings and tell which installation created a session. Expose a Recordings button on the field atlas. The local reader and the replay tests serve different purposes. This browser can start playback. It cannot certify a result, file origin, desync status or compatibility.

## Writer

Continue to write the native desktop file called `game.scfareplay` in the single-use session directory. Do not transcode, edit, embed or upload it. When Play.ps1 starts an ordinary recording session, write an informational `build.sha256` next to it using a new file, exactly 64 lowercase ASCII hexadecimal characters without a newline. It names the SHA-256 of the installed manifest at launch. Never use it to authorize a file. A missing marker is expected for older sessions and direct Play.cmd. Replaying a game must not create another recording. Keep the direct and command-line launch paths usable independently.

## Discovery

* Only inspect when requested. Start at the local application data folder under `faf-game\runs`. Accept only top-level session names in the two existing formats. The script writes eight date digits, dash, six time digits, dash, eight lowercase hex digits. Direct Play.cmd writes four blocks of one to five decimal digits separated by dashes.
* Check each folder from the application root through the session and its own recording for reparse points, missing files and the correct file type. Skip inaccessible, missing or in-use files. Do not traverse arbitrary paths, recursively explore folders, invoke a shell, consult the registry for games, inspect log content or enumerate other profiles. The source path is a fixed child filename. Take no file name or command from replay data.
* Resolve display names and terrain previews only through the installed map catalog. Recognize the measured raw desktop prefix for these fields. It consists of ASCII `Supreme Commander v1.50.3840`, NUL CR LF NUL, `Replay v1.9`, CR LF, the exact installed path `/maps/id.vNNNN/id.scmap`, NUL CR LF SUB NUL. Read at most 256 bytes and require additional data after the prefix. Ignore unrecognized files, including other revisions and container formats. Use no Lua evaluation, native viewer or full file parser during discovery.
* Display up to 100 valid records, newest last-write time first. Ties use the session directory name in descending order. Show installed field title, local date, time, file size and one of three build states. Matching manifest IDs, different IDs, and absent or malformed receipts are distinct. A receipt is informational. Unknown fields do not qualify. Do not create directories when the list is empty.

## Interaction

Use a modal window with an explicit selection and map preview. Show the folder token for disambiguation. Include an empty state, keyboard operation, high-contrast focus, cancellation, and clear advice that recordings from other builds can diverge. Ask the viewer to confirm they trust the particular file before enabling playback. Reset this confirmation on a new selection, refresh or failure. Do not play on selection or double-click. Recheck the selected path, length, modification time, header and marker before invoking the normal Play.ps1 plan with only the Replay argument. If any check fails, stay in the dialog and request a refresh. Keep the existing command-line inspector independent. These narrow checks cannot establish safety or authenticity for untrusted files.

## Acceptance

Use only synthetic local tests for the browser, including header lookalikes, unknown maps, wrong directories, missing or malformed build receipts, stale selections, empty and multiple entries. Confirm the positive plan with `-ShowPlan` and inspect both panels without launching a real match from test bytes. In separate runs, use a trusted native game recording to check the launch path and actual playback. Keep header recognition, replay startup and completed playback as separate results.

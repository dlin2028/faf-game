# T353 package inventory

On 29 December 2026 the specification reviewer checked the nine FAF
rows of spec/reference/runtime-inputs.tsv against the installed sim-91
packages. The manifest SHA256 was
52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e.
Each basename, byte count and SHA256 agreed with both the manifest
and the installed file. The mount order placed the packages in the
listed order at the virtual root before generated content.

The private count.mjs inventory check compared ZIP central directory
names with local header names byte for byte. All were ASCII. Convert
backslashes to forward slashes and lowercase the names. Directory
attributes agreed with trailing slashes. There were no case or slash
aliases, absolute paths, traversal components, empty components,
control characters, trailing dots or spaces, symbolic links or files
used as parent directories. No member payload was extracted or parsed.

Count only non-directory entries in packages.tsv. A second pass with
.NET ZipArchive confirmed each file count. Across all nine archives
there were 12,468 files and 1,524 directory records. No file or
directory equaled maps, schook/maps or scfa/maps or occurred below
any of those directories. Neither hook root was a file. These inputs
supply no direct map path override. This inventory does not test
runtime redirection, other packages or loose mounts.

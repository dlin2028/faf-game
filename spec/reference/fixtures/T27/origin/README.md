# T27.4 F5 model and walk

F5 **preserved the set of failing observations** across all 33 synthetic trials. Relative to F3, it changed 55 published beam positions and no beam rotations. These changes occurred in three trials. Each changed position already differed from the live reference. Both models missed 783 of 1,977 states and 15 of 68 scheduled checks.

The matching walk changed 207 beam transforms in five trials. Both position and rotation changed at every one of those updates. No previously correct observation failed and no earlier failure cleared. The published commander transforms and the first four states of every trial stayed identical between the tested versions.

| Comparison | Trials | Changed states | Changed checks | Changed beam transforms | Changed beam components |
| --- | ---: | ---: | ---: | ---: | ---: |
| F3 and F5 | 33 | 88 of 1,977 | 2 of 68 | 55 | 56 |
| F3 and F5W | 15 | 209 of 1,023 | 4 of 32 | 207 | 1,449 |
| F5 and F5W | 15 | 209 of 1,023 | 4 of 32 | 207 | 1,449 |

## Method

F3 and F5 each mounted only the named generated level-zero model. F5W used the identical F5 model plus the matching generated walk. The two unpaired arms used the normal dependency for any walk request. The native disk traces confirmed actual reads of the selected walk in 15 trials. Only those trials received paired runs. A read can occur during shutdown. It does not establish that the walk affected a particular beat.

The assessment used the same synthetic T27.4 recordings and T09 public packet observations as the earlier comparison. All reference readers matched the live prefix at focus -1. The paired clean reader and diagnostic observer agreed through each live stop for every model. The assessor checked model and walk identities, the full 5,334-entry registry and scheduled checks at multiples of 50 including beat 0. The tables exclude shutdown packets and private inputs.

T09 first differed from the live reference at beat 55 in all three arms. Comparing F5 directly with F3, the first changed beam transform was also at beat 55. Across T09 the model alone changed 26 beam transforms. The paired model changed 82 relative to F3.

## Reading and checking the tables

The model identities are in `models.tsv`. The shared and additional trial counts are in `runs.tsv`. The anonymous verification cases are in `withheld.tsv`. The two comparison tables follow the same split. `summary.tsv` contains subtotals by split and an overlapping total marked `all`.

The `previous_bad` and `current_bad` columns count failures against the live reference. The `direct_changes` count adds fixes, new failures and `changed_bad` observations where the two outputs disagree with each other and both miss the reference. The first-change columns use beat numbers. A dash means no change. The `startup` metric covers state beats 0 through 3. Each `beam` observation includes three position components and four quaternion components. The `component` metric counts them individually after binary32 conversion.

Run `node validate.mjs` and `node --test validate.test.mjs` in this folder. They check file digests, case coverage, walk selection, arithmetic, three-way consistency and summaries. Repeating the native measurement requires the original private test inputs.

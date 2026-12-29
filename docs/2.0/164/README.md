# Step 164 · Check times

Minutes and seconds come from the GitHub Actions run and job timestamps. **Started after** includes runner queues and dependencies such as validation. **Duration** includes checkout and setup. Jobs overlap, so adding the durations gives runner time. Links open each job’s steps.

The baseline is the last successful Tests run before [#382](https://github.com/emulsify-ds/emulsify-ui-kit/pull/382). Previously the default layout job alone took 39:28. Its browser checks can now run in parallel. Rendered contrast keeps settled paint and the midpoint in each direction. Both test palettes still have token checks and a browser check for palette reach. Create tokens is manual. See the [testing guide](../../testing.md) for what to run locally.

The first successful comparison ran alongside the [previous 53-job workflow](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52576049531). Validation waited 3:54 to start, then ran for 2:26. The last glass job started 28:34 after the push. Every individual PR job took less than ten minutes. With all runners available, these durations suggest 11:48 for validation, the longest parallel job and the final result. The table gives actual elapsed times including the queue.

| Workflow | Jobs | Elapsed | Runner time |
| --- | ---: | ---: | ---: |
| Before | 53 | 126:00 | 1031:40 |
| PR | 17 | 35:00 | 91:19 |
| Full tests with the label | 30 | 37:33 | 198:53 |

The [Markdown-only trial](https://github.com/emulsify-ds/emulsify-ui-kit/pull/381) used a temporary branch off the new workflow. A second push [cancelled the first](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52577856853). The [final run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581140254) ran validate for 2:13 and Checks passed for 0:02. The browser and starter jobs skipped. The draft closed without merging.

### Follow-up measurement

On [the next push](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52588451197) the PR result took 22:08. The label was still present and the [full run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52588451082) restarted at the same time. That left fewer runners for PR jobs. [Air layout](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52588451197/job/162725659825) started after 10:01 and took 11:42, including 2:58 for forced colors and text spacing.

The final workflow puts those two checks in their own Air job. A push cancels an outstanding full run. A new label request starts the deeper checks for that commit. The [PR](https://github.com/emulsify-ds/emulsify-ui-kit/pull/382) records the final timings.

## [Pull request checks](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809)

17 jobs on `815ac2fb` took **35:00** from trigger to result and 91:19 of runner time.

| Job | Started after | Duration |
| --- | ---: | ---: |
| [Checks passed](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162719869761) | 34:57 | 0:02 |
| [Firefox](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898697) | 26:05 | 6:47 |
| [Storybook and deep links](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898520) | 16:13 | 2:17 |
| [a11y (Air 1/2)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898283) | 9:03 | 6:44 |
| [a11y (Air 2/2)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898457) | 25:53 | 8:02 |
| [a11y (Classic 1/2)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898462) | 24:35 | 6:46 |
| [a11y (Classic 2/2)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898513) | 19:10 | 6:49 |
| [a11y (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898487) | 25:02 | 8:33 |
| [drupal-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701897816) | 15:53 | 3:09 |
| [glass (1/2)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898548) | 28:34 | 6:18 |
| [glass (2/2)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898419) | 16:33 | 4:12 |
| [layout (Air)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898415) | 9:15 | 9:01 |
| [motion](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898569) | 26:04 | 7:11 |
| [pointer light](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898616) | 26:33 | 2:37 |
| [states](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701898360) | 17:55 | 9:20 |
| [validate](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162698120761) | 3:54 | 2:26 |
| [wordpress-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087809/job/162701897909) | 7:52 | 1:05 |

## [Full tests on request](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869)

30 jobs on `815ac2fb` took **37:33** from trigger to result and 198:53 of runner time.

| Job | Started after | Duration |
| --- | ---: | ---: |
| [Full tests passed](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162721393576) | 37:28 | 0:04 |
| [cascade compatibility](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043494) | 29:14 | 1:44 |
| [contrast (Air backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699042442) | 2:26 | 9:49 |
| [contrast (Air interactions 1/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043269) | 6:25 | 11:17 |
| [contrast (Air interactions 2/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043120) | 8:43 | 10:03 |
| [contrast (Air interactions 3/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699042876) | 4:00 | 12:28 |
| [contrast (Air interactions 4/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699042903) | 14:57 | 7:53 |
| [contrast (Air pages 1/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043154) | 19:42 | 9:25 |
| [contrast (Air pages 2/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043483) | 19:06 | 5:39 |
| [contrast (Air pages 3/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043284) | 18:52 | 5:39 |
| [contrast (Air pages 4/4)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043232) | 4:15 | 6:10 |
| [contrast (Classic backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043661) | 19:20 | 9:07 |
| [contrast (Classic interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043063) | 10:30 | 8:31 |
| [contrast (Classic pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043313) | 16:30 | 19:20 |
| [contrast (Structure backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043839) | 20:25 | 5:35 |
| [contrast (Structure interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043907) | 20:51 | 5:26 |
| [contrast (Structure pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043023) | 20:01 | 11:18 |
| [drupal-render (Drupal 12)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043468) | 31:02 | 3:22 |
| [drupal-render (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047094) | 31:04 | 2:52 |
| [install (Drupal Cast Iron)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047147) | 31:23 | 1:31 |
| [install (Drupal Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047736) | 31:16 | 1:58 |
| [install (Drupal two colorways)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047005) | 31:26 | 2:02 |
| [install (WordPress)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047692) | 31:27 | 1:39 |
| [install (standalone essentials)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047691) | 32:33 | 2:15 |
| [install (standalone)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699047609) | 31:42 | 1:40 |
| [layout (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043193) | 25:45 | 10:37 |
| [layout (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043072) | 27:20 | 8:12 |
| [palette reach (alternate)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699044021) | 24:38 | 12:43 |
| [palette reach (custom)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699043146) | 23:33 | 8:54 |
| [upgrade (Drupal step 97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52581087869/job/162699042868) | 29:16 | 1:40 |

## [Before the split](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096)

53 jobs on `0a07f1ff` took **126:00** from trigger to result and 1031:40 of runner time.

| Job | Started after | Duration | Replacement |
| --- | ---: | ---: | --- |
| [a11y](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393485) | 24:30 | 10:52 | PR · Air in two shards |
| [a11y (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393069) | 46:30 | 8:38 | PR · Classic in two shards |
| [a11y (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393364) | 27:17 | 9:38 | PR · one Structure audit |
| [cascade-compatibility](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393461) | 21:09 | 1:51 | Full · cascade compatibility |
| [cli-build (current)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393153) | 1:41 | 0:24 | Packed inside install and upgrade jobs |
| [cli-build (step97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393058) | 2:10 | 0:19 | Full · upgrade |
| [cli-verification (drupal, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014983) | 49:21 | 1:37 | PR · drupal-render and Full · Drupal 12 |
| [cli-verification (drupal, air, cast-iron)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014927) | 51:13 | 1:30 | Full · Drupal Cast Iron |
| [cli-verification (drupal, air, sea-salt,pilot-light)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014967) | 52:49 | 1:40 | Full · Drupal two colorways |
| [cli-verification (drupal, classic, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589015023) | 53:15 | 1:24 | Full · Drupal Classic |
| [cli-verification (drupal, none, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589015419) | 53:22 | 1:22 | Full · drupal-render (Structure only) |
| [cli-verification (none, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014963) | 51:20 | 1:40 | Full · standalone |
| [cli-verification (standalone essentials, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014941) | 51:04 | 2:08 | Full · standalone essentials |
| [cli-verification (wordpress, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014985) | 51:20 | 1:50 | Full · WordPress install |
| [drupal-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162623402831) | 55:04 | 1:32 | PR · drupal-render (Air, Drupal 11.4) |
| [drupal-render (Drupal 12)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162623402956) | 54:51 | 1:31 | Full · drupal-render (Drupal 12) |
| [drupal-render (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162623403262) | 55:03 | 1:41 | Full · drupal-render (Structure only) |
| [layout](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393252) | 23:46 | 39:28 | PR · Air layout, spacing, forced colors, states, motion, glass, pointer light, Firefox, Storybook and deep links |
| [layout (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393369) | 24:01 | 11:09 | Full · layout (Classic) |
| [layout (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393247) | 1:13 | 7:36 | Full · layout (Structure only) |
| [palette (alternate)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587392812) | 1:12 | 32:15 | PR · token checks. Full · palette reach. Duplicate a11y and layout retired. |
| [palette (custom)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393229) | 23:05 | 23:06 | PR · token checks. Full · palette reach. Duplicate a11y and layout retired. |
| [public-api](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587392999) | 47:39 | 0:29 | PR · validate checks the committed manifests and PR commits |
| [rendered contrast (air, alternate, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393141) | 44:49 | 11:49 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (air, alternate, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393527) | 30:00 | 78:06 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (air, alternate, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393274) | 45:24 | 35:48 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (air, custom, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393503) | 35:28 | 13:48 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (air, custom, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393199) | 8:56 | 78:54 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (air, custom, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393129) | 9:46 | 34:04 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (air, default, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393146) | 33:48 | 15:21 | Full · Air backgrounds |
| [rendered contrast (air, default, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587394639) | 49:10 | 76:49 | Full · Air interactions in four shards |
| [rendered contrast (air, default, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393152) | 17:29 | 59:54 | Full · Air pages in four shards |
| [rendered contrast (air, default, rounded, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393057) | 1:12 | 22:43 | Retired preset. Default comparison, editor checks and Gallery rim guard remain. |
| [rendered contrast (air, default, rounded, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393800) | 36:30 | 73:20 | Retired preset. Default comparison, editor checks and Gallery rim guard remain. |
| [rendered contrast (air, default, rounded, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393005) | 1:11 | 49:51 | Retired preset. Default comparison, editor checks and Gallery rim guard remain. |
| [rendered contrast (air, default, serif, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393197) | 14:33 | 18:41 | Retired preset. Default comparison, editor checks and Gallery rim guard remain. |
| [rendered contrast (air, default, serif, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393224) | 2:36 | 77:21 | Retired preset. Default comparison, editor checks and Gallery rim guard remain. |
| [rendered contrast (air, default, serif, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393123) | 3:33 | 51:23 | Retired preset. Default comparison, editor checks and Gallery rim guard remain. |
| [rendered contrast (classic, alternate, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393034) | 1:12 | 9:39 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (classic, alternate, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393380) | 33:19 | 10:25 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (classic, alternate, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393075) | 7:06 | 26:08 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (classic, custom, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587394132) | 42:05 | 8:45 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (classic, custom, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393950) | 40:20 | 11:36 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (classic, custom, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393062) | 47:55 | 18:03 | Retired palette. Token contrast and palette reach remain. |
| [rendered contrast (classic, default, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393104) | 46:17 | 11:47 | Full · Classic backgrounds |
| [rendered contrast (classic, default, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393267) | 10:58 | 16:14 | Full · Classic interactions |
| [rendered contrast (classic, default, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393288) | 4:30 | 31:02 | Full · Classic pages |
| [rendered contrast (none, default, none, backgrounds)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393332) | 42:57 | 4:53 | Full · Structure backgrounds |
| [rendered contrast (none, default, none, interactions)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393425) | 40:53 | 5:35 | Full · Structure interactions |
| [rendered contrast (none, default, none, pages)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393240) | 33:20 | 11:06 | Full · Structure pages |
| [upgrade (Drupal, step 97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162589014624) | 50:00 | 1:14 | Full · upgrade (Drupal step 97) |
| [visual-regression](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587392336) | 1:10 | 2:17 | PR · validate, including conditional visual snapshots until step 165 |
| [wordpress-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52549377096/job/162587393822) | 38:58 | 1:24 | PR · wordpress-render |

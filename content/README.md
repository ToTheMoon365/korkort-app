# Content

This folder holds the study content of the packages, in the file format of [@kortklar/content-schema](../packages/content-schema/README.md). In the pilot it holds only the car B package for Sweden (SWR-CMS-037).

| Path | Contents |
|---|---|
| [se-b/package.yaml](se-b/package.yaml) | The package definition: content languages, test areas, the exam format and the record of its check against Trafikverket's pages, and later the free tier |
| [se-b/provisions/](se-b/provisions/) | The official wording of every provision that an item cites, one file per section, with the source address and the date it was retrieved |
| [se-b/questions/](se-b/questions/) | The questions, one file per question |

[tools/content/se-b.test.ts](../tools/content/se-b.test.ts) checks the package in every pull request. It checks four things:

- every file passes the content checks;
- the exam format is right, and the record of its check names Trafikverket's pages;
- every cited provision has its wording in the folder;
- every question has a passed check of its Swedish text against each provision it cites.

## The exam format

The exam format in `package.yaml` follows the authority's current format (SWR-CMS-006, SWR-CMS-008). Before a release that changes it, check the format against the authority's pages on the day. Then set `examFormatCheck.checkedOn` to that day and list the pages in `examFormatCheck.sources`.

`pnpm content:release` refuses a release without such a record in two cases (SWR-CMS-007):

- the first release of a package;
- a release that changes the format, unless the check was made since the previous release and not after the build.

The record stays in this folder at the release's commit. The release itself does not hold it, so the release format stays the same.

## How a question is made

The flow follows D-037.

1. **Source.**
   - Copy the official wording of each provision into `provisions/`, from Riksdagen's open data or another official source.
   - Leave out the amendment notes, such as "Förordning (2020:842).".
   - Never use a competitor's questions or texts (CLAUDE.md).
2. **Write.** An AI agent writes the question in Swedish from the wording alone, as a draft at version 1, with `origin: { work: original, ai: true }`.
3. **Check.** A second agent, which did not write the question, checks it. It reads the wording of every cited provision, and the rest of the statute where it matters. It makes five checks:
   1. the correct option is right;
   2. every wrong option is wrong;
   3. every explanation is right and backed by the cited provisions;
   4. the question cannot be read two ways;
   5. the Swedish is correct.

   A question that fails is fixed and checked again in full. When the checker wrote the wording of the fix, a different agent makes the new check, because no agent checks its own text.
4. **Record.** When the question passes, add one verification record for its Swedish text against each cited provision. The record names the agent, its model and the time of the check (SWR-CMS-029). A change to the text after the check needs a new check before the record is added.
5. **Translate.** The English, Arabic and Somali versions come later. They use the terms and rules of the package's glossary, such as [se-b/glossary.md](se-b/glossary.md). A different agent checks each language version against the Swedish original of the same version (SWR-CMS-014) and against each cited provision (SWR-CMS-026), and adds a record for each check that passes. When the checker wrote the wording of a fix, a different agent makes the new check. Only then can the question become verified.
6. **Approve.**
   - A pull request sets the verified questions to approved.
   - `pnpm content:release` lists a random review sample for the PO (SWR-CMS-031).
   - The PO approves by merging.
   - Releases are built only from the main branch (SWR-CMS-030).

## The free tier

A learner can try each package without an account (D-134). `package.yaml` marks the free tier in `freeTier`, as the [content schema](../packages/content-schema/README.md) describes. For car B it is five practice questions and a fixed exam simulation of ten other questions, two from each test area, with a pass mark of 8, a time limit of 7 minutes and extended limits of 11 and 13 minutes (SWR-CMS-054).

The free questions are chosen among approved questions, so car B gets its free tier when its questions are approved, and before its first release, which the content build refuses without one (WP-089). The PO chose on 2026-12-16 that the questions are drawn at random, with road sign questions in the mix.

## The preview in the app

The development build of the learner app shows the car B items before they are released (WP-045), so that the PO can try the app with the real questions and review them on a phone. After a change to `se-b/`, update the preview:

```sh
pnpm content:dev-release
```

It writes `apps/learner/src/dev/preview-release.json`. The file holds every item that is not withdrawn, in any state, as the package `se-b-preview`, with the wording of the provisions that the items cite. The release rules apply, except that the drafts need not cover the exam format yet (SWR-CMS-009) or have a free tier (SWR-CMS-038), and a draft needs no new version number when it changes. A test fails when the preview is older than the folder, so every pull request that changes the content also updates the preview.

Next to it, the command writes `preview-images.json` with the SVG text of every image that the items name, because the app draws the images from that text (ADR-011). In the pilot, every image is an SVG file in `se-b/media/` with a `viewBox`, and without `style` or `script` elements or references to other files. The command refuses any other image, and a test fails when the images file is out of date.

The preview never reaches a production build. The app loads it only when `__DEV__` is true, and `pnpm check:licences` fails when a production bundle contains the ID of the preview package.

## Writing rules

These rules come from the first fact check. There, 3 of 20 questions failed, and most of the notes on the rest were about the same few patterns.

- **One knowledge point per question**, named in `knowledgePoint`. An exam takes each knowledge point at most once (SWR-APP-023). So each test area needs at least as many knowledge points as its share of the exam (SWR-CMS-009).
- **Three options and exactly one correct.** Spread the correct option over a, b and c. Give every option an explanation that starts with "Rätt." or "Fel." and says why.
- **Add "om inget annat anges"** when the answer holds only where no sign or local traffic regulation says otherwise. Speed limits, parking and the use of lanes can all be changed by local traffic regulations (chapter 10 of Trafikförordningen).
- **Make no claim stronger than the source.**
  - Write "Det finns ingen allmän regel om …", not "Det finns ingen regel om …".
  - Write "där det anges särskilt" rather than naming one authority, unless the provision names it.
- **Use the statute's terms and conditions.**
  - Körbana and väg are not the same, and neither are köra om and köra förbi.
  - Quote conditions in full, such as "så nära körbanans högra kant som lämpligen kan ske".
- **Cite every provision that an explanation relies on.** For example, "Högerregeln gäller inte" rests on the exception in 3 kap. 18 §, and "bara om det kan ske utan fara" rests on 3 kap. 32 §.
- **Look for exceptions before calling an option wrong**, in the same chapter and in the rest of the statute.

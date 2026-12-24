# Content

This folder holds the study content of the packages, in the file format of [@teoriproffs/content-schema](../packages/content-schema/README.md). In the pilot it holds only the car B package for Sweden (SWR-CMS-037).

| Path | Contents |
|---|---|
| [se-b/package.yaml](se-b/package.yaml) | The package definition: content languages, test areas, the exam format and the record of its check against Trafikverket's pages, and later the free tier |
| [se-b/provisions/](se-b/provisions/) | The official wording of every provision that an item cites, one file per section, with the source address and the date it was retrieved, and a short name, such as Unece 121, for a name longer than 24 characters (SWR-CMS-061) |
| [se-b/questions/](se-b/questions/) | The questions, one file per question |
| [se-b/se-b-course-plan.yaml](se-b/se-b-course-plan.yaml) | The goals of the course plan for B, Transportstyrelsen's TSFS 2011:20, each with its wording and the chapter and section it comes from |
| [se-b/moments/](se-b/moments/) | The moments of the plan and the book, one file per moment |
| [se-b/lessons/](se-b/lessons/) | Teoriproffs' own lessons, one file per moment, each with its check |
| [se-b/road-signs/](se-b/road-signs/) | The road signs, road markings and signals, one file each, named after the code |
| [se-b/media/](se-b/media/) | The pictures that the items show, as SVG files: the road signs come from Transportstyrelsen |

[tools/content/se-b.test.ts](../tools/content/se-b.test.ts) checks the package in every pull request. It checks that:

- every file passes the content checks;
- the exam format is right, and the record of its check names Trafikverket's pages;
- every cited provision has its wording in the folder;
- every item has a passed check of its Swedish text against each provision it cites;
- the course plan has its 50 goals, every goal is covered by a moment, and each moment cites the sections of its goals;
- the knowledge point of every question belongs to exactly one moment of its test area;
- each moment has a place of its own in the plan, and in the book of its test area;
- each lesson teaches one moment, backs every paragraph with a source, and has a check of three to five questions;
- each road sign has a code, a picture and a meaning of its own, and the warning signs come first of the groups, because they are free.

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

## The moments and the course plan

The plan and the book teach the theory in moments, each of which is one topic in one test area (SYS-205, D-151). The moments of car B come from the course plan for B, Transportstyrelsen's TSFS 2011:20. Its goals are in `se-b-course-plan.yaml`, each with its wording and the chapter and section it comes from, and the wording of those sections is in `provisions/`. Every goal is covered by at least one moment, and each moment cites the sections of its goals (SWR-CMS-056, SWR-CMS-057).

Each moment has a name in every content language, its test area, its knowledge points, the goals that it covers and two places:

- `book` is its place in the book within its test area. The book follows the course plan and the statutes: the car and its driving properties before the risks and manoeuvring, the rules in the order of trafikförordningen, and then the road signs, road markings and traffic signals (D-151, D-154).
- `plan` is its place in the plan of the whole package. The plan starts with what a beginner needs first, such as the basic rules, the controls of the car and the first road signs, and it mixes the test areas so that practice stays varied (D-155).

The knowledge point of every question belongs to exactly one moment, so a question leads to the lesson of its moment (SWR-CMS-011). A moment may also hold knowledge points that no question has yet. Each moment gets a lesson with its check (WP-129), as the next section says.

A moment is made like a question: an AI agent drafts it from the course plan and the statutes, a second agent checks it against each provision it cites, and the PO approves it (D-037). A course book is used only to check that the moments cover what it covers. Its names, texts and order are never copied (D-151, TC-CMS-036).

## How a lesson is made

Teoriproffs writes its own lessons (D-152). A lesson teaches one moment in short paragraphs, with pictures and scenes, and ends with a check of three to five questions that sets the moment's state. The flow follows D-037, like the flow of a question.

1. **Source.** Every fact comes from a provision, the course plan or a publication of an authority, whose wording is in `provisions/`. A competitor's book may be read for which topics a moment needs, but no text, name, order or picture is taken from it, not even reworded (CLAUDE.md, D-152). A fact that no free official text states is left out, until the driving instructor has checked it in the review before the release (D-158).
2. **Write.** An AI agent writes the lesson in Swedish as a draft at version 1, with `origin: { work: original, ai: true }`:
   - one fact or rule per paragraph, in plain words that a 17-year-old understands;
   - under each paragraph the sections that back it;
   - a scene where a situation is easier to see than to read, named by a slug that the app draws (WP-132), with a text alternative that describes what happens;
   - a check of three to five questions on what the lesson said, each with three options, one right, and one explanation of the right answer with its sources. Spread the right option over a, b and c, so that no letter gives the answer away.
3. **Check.** A second agent, which did not write the lesson, reads the wording of every cited provision and checks that each paragraph is right and backed by its sources, that each question has one right option and only wrong others, that each explanation is right, that no question can be read two ways, and that the Swedish is correct. A lesson that fails is fixed and checked again, by an agent that wrote none of the fix when a checker proposed its wording.
4. **Record.** When the lesson passes, add a verification record for its Swedish text against each source it lists.
5. **Translate and approve.** The other languages, the driving instructor's review before the pilot's release, and the PO's approval follow as for the questions.

The writing rules below hold for lessons too: make no claim stronger than the source, and add the condition under which a rule holds.

## How a road sign is made

The library shows each road sign with its picture, its name and what it means (SYS-041), and practice asks for them both ways (SYS-042). A sign is made from the regulation and not from a question or a book (D-189). The flow follows D-037, like the flow of a question.

1. **Source.** The name and the meaning come from the tables of vägmärkesförordningen, whose sections are in `provisions/`. The name is the regulation's own. A meaning that says what the driver must do also cites the section of trafikförordningen that says so.
2. **Write.** An AI agent writes the meaning in Swedish as a draft at version 1, with `origin: { work: original, ai: true }`:
   - what the sign tells the driver, in at most 150 characters and in words that a 17-year-old understands;
   - the conditions of the regulation, such as that a sign can give another distance or time on an additional plate;
   - nothing about the picture that the regulation does not say, unless the picture itself shows it;
   - in `similar`, the signs that a learner easily takes it for, because they look alike or mean nearly the same. A pair is named on one of the two signs, and the app reads it both ways.
3. **Check.** A second agent, which did not write the text, reads the wording of every cited section and checks that the meaning is right, that no condition that a driver needs is missing, that it is not stronger than the source, that the picture is the picture of the sign, that the similar signs are easy to mix up, and that the Swedish is correct. A text that fails is fixed and checked again, by an agent that wrote none of the fix.
4. **Record.** When the text passes, add a verification record for its Swedish text against each cited section. A sign without its check stays a draft without a record, and 284 of the signs of car B wait for theirs (D-195, WP-157).
5. **Translate and approve.** The other languages and the PO's approval follow as for the questions.

`package.yaml` holds the ten groups in `roadSignCategories`, in the order of the regulation. Each has its official name, one or two sentences on how to know its signs on the road, the moment whose lesson teaches them and the sign that stands for the group in a list. Each sentence has a row of its own on the group's page, so it has at most 43 characters in Swedish. The signs of the first group are free for everyone, so the warning signs stay first (D-189, D-193).

Some signs of the regulation are left out: E35, T23, M19a and M20a, because Transportstyrelsen's pages have no picture of them, Y2, because it is a sound, F34 to F38, which lead people who walk and cycle, and the symbols of the letter S, which only stand on other signs.

## The pictures of road signs

The road signs in `se-b/media/` are Transportstyrelsen's own sign files, from its pages of road signs, such as [the warning signs](https://www.transportstyrelsen.se/sv/vagtrafik/trafikregler-och-vagmarken/vagmarken/varningsmarken/). Its press page says that the files may be downloaded and used freely, without its approval, and asks that the signs are shown only in their right context, because their message is important. The files of the warning signs in the warning-signs lesson were retrieved on 2026-12-21.

Transportstyrelsen gives each sign as a PNG picture and as an EPS file for print. The app shows SVG only (ADR-011), so the tool turns the EPS file into an SVG:

```sh
pnpm content:sign <sign.eps> content/se-b/media/sign-<code>.svg
```

It reads the paths of the drawing, which stay exact vectors, in both formats that Adobe Illustrator wrote the files in. The EPS file gives the colours in print colours, and the PNG pictures differ a little from sign to sign. The tool therefore gives each print colour one colour on every sign, so that all the reds are the same red, and it refuses a print colour that no road sign has. It leaves out the printer's marks beside the sign and cuts the picture to the sign. Compare each new SVG with the PNG picture before it is used.

Transportstyrelsen only outlines five pictures, T1, T2, T6, T22 and X8, because their colours follow the sign that they are used with. An additional plate has the colours of the sign above it (vägmärkesförordningen, 2 kap. 29 §), so the app shows those plates as they look under a warning sign. X8, the red cross over a closed service, is shown over a blue service sign. The command then names the colours from the outside in, here the corners, the border, the ground, the text and the holes of its letters:

```sh
pnpm content:sign t2-1.eps content/se-b/media/sign-t2-1.svg yellow red yellow black yellow
```

The white police cars, and the white hands and clothes of the police and the guards, are contours that print shows and a phone does not. With `--contours`, the command draws those thin lines thick enough for a phone. P1 to P5, P8 to P11 and V1 to V3 are made so, and without the lines P8 and P10 look the same:

```sh
pnpm content:sign --contours p8.eps content/se-b/media/sign-p8-1.svg
```

A file is named after the sign's code and Transportstyrelsen's variant, such as `sign-a1-1.svg` for A1-1. A lesson names the sign and its code in the text, and its text alternative says what the picture shows.

## The free tier

A learner can try each package without an account (D-134). `package.yaml` marks the free tier in `freeTier`, as the [content schema](../packages/content-schema/README.md) describes. For car B it is five practice questions and a fixed exam simulation of ten other questions, two from each test area, with a pass mark of 8, a time limit of 7 minutes and extended limits of 11 and 13 minutes (SWR-CMS-054).

The content build refuses a release without a free tier (WP-089), and every free question must be approved by then. Since WP-156, `package.yaml` names the fifteen questions of car B, one and two from each test area, so that the preview shows the free version as it will be. The choice waits for the PO's yes, and a question that a check changes or stops is replaced.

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

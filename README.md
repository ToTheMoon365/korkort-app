# Kortklar (arbetsnamn)

Teoriträning för körkort och andra licenser med teoriprov. iOS och Android först, med målet att konkurrera i Sverige och hela Norden.

## Status

Iteration 0 (inception). Produktägarens svar är införda som beslut i [beslutsloggen](docs/decisions/decision-log.md). Processgrunden finns som utkast. Inga krav är baslinjerade ännu, och nästa steg är intressentkraven (StRS) när de sista frågorna i [fragor-iteration-0.md](docs/00-inception/fragor-iteration-0.md) är besvarade.

## Kom igång

Kräver Node 22 eller senare och git.

```sh
git clone <repo-url> korkort-app
cd korkort-app
npm run setup        # aktiverar git-hooks i .githooks
npm run trace        # kontrollerar kravens spårbarhet
```

## Demo av en release

Varje release-gren `release/RBnnn` ska alltid gå att bygga och demoa från en ren klon:

```sh
git switch release/RB001
npm ci
npm run demo
```

Appen finns inte ännu. Kommandot `demo` läggs till med det första arbetspaketet som innehåller kod, och CI ser till att det fungerar på varje release-gren.

## Mappstruktur

| Sökväg | Innehåll |
|---|---|
| [docs/00-inception/](docs/00-inception/) | Marknadsanalys, frågor till produktägaren, namnförslag, konkurrentfördjupning |
| [docs/01-process/](docs/01-process/) | Processhandboken: krav, utveckling, test, git och AI-agenter |
| docs/02-stakeholder/ | Affärsmål (BG) och intressentkrav (STK) |
| docs/03-system/ | Systemkrav (SYS) |
| docs/04-software/ | Mjukvarukrav per delsystem (SWR) |
| docs/05-test/ | Testfall (TC) |
| [docs/decisions/](docs/decisions/) | Beslutslogg och arkitekturbeslut (ADR) |
| [tools/](tools/) | Spårbarhetskontroll och git-kontroller utan externa beroenden |
| [.claude/skills/](.claude/skills/) | Skills som övervakar krav-, utvecklings- och git-processen |
| [.github/](.github/) | CI och mall för pull requests |

Mappar utan länk skapas när de första kraven skrivs.

## Arbetssätt

Allt beskrivs i [processhandboken](docs/01-process/process-handbook.md). Kort sammanfattat:

- Kraven följer kedjan BG, STK, SYS, SWR och TC. Varje krav har ett unikt ID och en förälder, och `npm run trace` kontrollerar kedjan lokalt och i CI.
- Arbetet flödar kontinuerligt i epics (EP) som bryts ner i arbetspaket (WP). Produktägaren bestämmer vad som levereras.
- `main` är skyddad. Arbete sker på korta grenar som `feat/WP-012-exam-timer` och mergas med squash efter granskning.
- Commits följer Conventional Commits. Typerna feat, fix, req, perf, refactor och test kräver en rad `Refs:` med krav, arbetspaket eller beslut.
- Konkurrentmaterial och skärmdumpar läggs bara i `.research/`, som git ignorerar, och committas aldrig.

| Kommando | Gör |
|---|---|
| `npm run trace` | Kontrollerar spårbarheten |
| `npm run trace:matrix` | Skriver spårbarhetsmatrisen till build/ |
| `npm run check:branch -- <namn>` | Kontrollerar ett grennamn |
| `npm run check:commits -- <från>..<till>` | Kontrollerar commits i ett intervall |

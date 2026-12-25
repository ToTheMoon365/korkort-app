# Coach

The learner asks the coach a follow-up question about a practice question, reads the answer as it arrives, and finds the conversation again in AI-coachen (S45). The coach is off today, until it passes its quality and safety gate. Until the pilot's server runs, a development build has a test coach on the phone, so that the coach can be tried (D-177).

| | |
|---|---|
| Screens | S17 Coach, S45 AI-coachen |
| Design | S17 is designed with practice and approved by the PO on 2026-12-22 (D-175), in [the images of practice](../../../06-ux/mockups/05-practice/README.md): it says under its title that it answers only about the question and the theory for the licence. It is built so, with the tag and the colours of the part that opens it, Övning or Prov. The AI notice is still a plain version. The test coach, the typing dots and the popup when the questions of the day are used up are built as the PO asked on 2026-12-22 (D-177, D-193), and so are the history on the phone, the haptics and the notification of an answer that arrives in the background (D-179). S45, the page of the conversations with its search and choices, is built in WP-151 and approved by the PO on the phone on 2026-12-22 (D-180). Its pictures come with WP-153 (#330). |
| Requirements | SWR-APP-035 to SWR-APP-042, SWR-APP-152, SWR-APP-222, SWR-APP-228 to SWR-APP-239, SWR-APP-262, SWR-APP-264, SWR-AI-009, SWR-AI-014, SWR-AI-026 |
| Decisions | D-042, D-116, D-134, D-137, D-175, D-177 to D-180, D-191, D-193, ADR-005 |

## The flowchart

[![The flowchart of the coach](flowchart.drawio.svg)](flowchart.drawio.svg)

## The conversations

AI-coachen (S45) lists the learner's conversations with the coach, with a search and choices, and opens the coach for a conversation with its whole history. Övning, Prov and Vägmärken lead to it (D-180).

[![The flowchart of the coach's conversations](conversations.drawio.svg)](conversations.drawio.svg)

## Where it leads

- [10 Locks, the free version and Hela vägen](../10-access-and-purchase/README.md), without an account, and when the questions of the day are used up.
- [05 Practice](../05-practice/README.md) or [06 Exam](../06-exam/README.md), back to the question.
- [07 Road signs](../07-road-signs/README.md), [05 Practice](../05-practice/README.md) or [06 Exam](../06-exam/README.md), back from AI-coachen to the part that opened it.

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).

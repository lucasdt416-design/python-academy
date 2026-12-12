# Handoff 80: a new kind of challenge, fill the blank

Date: 2026-12-12 (America/Toronto)  
Status: **in_review**. One pull request from `game/fill-cards`, **stacked on #96**. No migration. Content plus a new card kind.

![A fill card in the arena](images/80-fill-card.png)

Lucas asked for different kinds of challenges. The arena had four kinds, and all of them are reading: predict, trace, arrange the lines, spot the bug. **Fill the blank** is the first that practises writing: a short program with one gap, and three pieces that could go there. It is still a ten-second question, so it keeps the arena's quick pace.

## What changed

- `review.py`: a fifth kind, `fill`. The code must contain exactly one `____` (refused at load otherwise).
- 22 cards in `content/review/py.json`, two for each unit from 1 to 11: `print`, names, `//`, `elif`, `range`, `+=`, negative indexes, dictionary keys, `return`, parameters, `ValueError`, `raise`, `math.sqrt`, `from ... import`, `assert`, `>=` at a boundary, `json.loads`, `split`, `upper`, `\d+`, `self.name`, `self`. Each `why` says why the right piece works and what each wrong one does.
- Arena: "Fill the blank" label, and the gap is marked in the code (a highlighted `____` read out as "blank").

## Decisions and why

- **Proved by running, like the other kinds.** A new test runs every option of every card in real CPython: the right piece must print exactly the expected output (or, for the `raise` card, stop with the error before "ok"), and every wrong piece must do something different.
- **Wrong options are real mistakes.** `/` instead of `//`, `range(1, 3)` instead of `range(1, 4)`, `print` instead of `return`, `=` instead of `==`: the misconceptions the lessons already teach against.

## Bugs found and how they were fixed

- **Two cards had a second right answer**, caught by the new test on its first run: with `if` instead of `elif`, a score of 75 still printed only "silver", and `Companion.name = name` also printed "Pip". The elif card now uses a score of 95 (a second `if` prints silver too), and the class card's wrong option is `self.title`.

## How it was tested

- Backend `test_review.py`: 140 passed, including 22 runs of the new fill test (one per card) and a check that units 1 to 11 all have one. Content, text policy, clarity and check-rule tests: 96 passed. Arena recordings regenerated.
- Browser `arena.spec.ts`: new test that a fill card marks the gap and a right piece lands a hit; all arena tests pass.

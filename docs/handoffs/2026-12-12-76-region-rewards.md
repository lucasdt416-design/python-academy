# Handoff 76: region rewards for your avatar

Date: 2026-12-12 (America/Toronto)  
Status: **in_review**. One pull request from `game/region-rewards`, **stacked on #91**. No migration.

![The last three avatars wear rewards: the leaf crown and bell, the captain's cap and scroll, the keystone crown and hammer](images/76-rewards.png)

Lucas asked for great character progression with no pay-to-win: "it will be free". Restoring a region (finishing every released lesson of its unit) now earns a look for your avatar:

| Region (unit) | Reward |
| --- | --- |
| The Wheelwood (3) | Leaf crown (hat) |
| Callwing Cliffs (5) | Echo bell (carried) |
| Gearwharf Harbor (7) | Captain's cap (hat) |
| The Drowned Stacks (9) | Saved scroll (carried) |
| The Kindred Forge (11) | Smith's hammer (carried) |
| The Keystone (12) | Keystone crown (hat) |

## Decisions and why

- **Earned only by learning, checked on the server.** `profiles.clean_avatar` refuses a reward until its unit's lessons are all finished (`restored_units`), so it cannot be unlocked by editing the page. Everything that was open before stays open to everyone.
- **Never sold.** There is no currency and no shop. The builder says so next to the rewards.
- **Locked rewards are shown.** In the builder they are greyed, disabled, and name the region that earns them, so they work as a goal.
- **No change to XP or levels.** Progression pace is exactly as before.

## How it was tested

- Backend `test_profiles.py`: 22 passed, including a new test that a reward is refused (422) until earned, accepted once its unit is restored, and that ordinary looks stay open. Recordings regenerated.
- Browser `profile-stepper.spec.ts`: new test that unearned rewards are disabled and name their region; the existing avatar, parent and both profile axe tests pass. The "Watch it run" tests need Pyodide and cannot run here.

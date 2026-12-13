"""Overworld walking sprites (Play mode): 16 x 20, three facings (right is left mirrored), three frames
(stand, step A, step B). Letters are colour slots filled from a person's avatar colours, so every person
in the world walks with the same body, dressed their own way.

  o outline   h hair   H hair shade   s skin   S skin shade   e eye   w eye shine / white
  c coat      C coat shade   p trousers   P trousers shade   b boots   k hat   K hat shade
"""
# fmt: off
DOWN_STAND = [
 "................",
 ".....oooooo.....",
 "...oohhhhhhoo...",
 "..ohhhhhhhhhho..",
 ".ohhhhhhhhhhhho.",
 ".ohhHhhhhhhhHho.",
 ".ohHHhhhhhhHHho.",
 ".ohsshhsshhssho.",
 ".oHssssssssssHo.",
 ".oHsseesseesSHo.",
 "..osswesswesSo..",
 "..oSssssssssSo..",
 "...ooSSssSSoo...",
 "..occCooooCcco..",
 ".occcCcccccCcco.",
 ".osSccCccCccSso.",
 "..oocCcccccCoo..",
 "...oppPooPppo...",
 "...obbo..obbo...",
 "....oo....oo....",
]
DOWN_A = DOWN_STAND[:16] + [
 "..oocCcccccCoo..",
 "...oppPooPppo...",
 "...obbo..oppo...",
 "....oo...obbo...",
]
DOWN_B = DOWN_STAND[:16] + [
 "..oocCcccccCoo..",
 "...oppPooPppo...",
 "...oppo..obbo...",
 "...obbo...oo....",
]
UP_STAND = [
 "................",
 ".....oooooo.....",
 "...oohhhhhhoo...",
 "..ohhhhhhhhhho..",
 ".ohhhhhhhhhhhho.",
 ".ohhhhhhhhhhhho.",
 ".ohhhhhhhhhhhho.",
 ".ohHhhhhhhhhHho.",
 ".ohHhhhhhhhhHho.",
 ".oHHHhhhhhhHHHo.",
 "..oHHHhhhhHHHo..",
 "..oSHHHHHHHHSo..",
 "...ooSSSSSSoo...",
 "..occCccccCcco..",
 ".occcCcccccCcco.",
 ".osSccCccCccSso.",
 "..oocCcccccCoo..",
 "...oppPppPppo...",
 "...obbo..obbo...",
 "....oo....oo....",
]
UP_A = UP_STAND[:16] + [
 "..oocCcccccCoo..",
 "...oppPppPppo...",
 "...obbo..oppo...",
 "....oo...obbo...",
]
UP_B = UP_STAND[:16] + [
 "..oocCcccccCoo..",
 "...oppPppPppo...",
 "...oppo..obbo...",
 "...obbo...oo....",
]
LEFT_STAND = [
 "................",
 ".....oooooo.....",
 "...oohhhhhhoo...",
 "..ohhhhhhhhhho..",
 ".ohhhhhhhhhhhho.",
 ".ohhhhhhhhHhhho.",
 ".ohhhhhhhHHhhho.",
 ".oshhhhhhhHhhho.",
 ".osssshhhHHhhho.",
 ".oesssssSHHhhho.",
 ".owssssssSHhho..",
 "..osssssssSho...",
 "...ooSSSSoo.....",
 "...ocCcccco.....",
 "..occCcccCco....",
 "..osSccccCco....",
 "..oocCcccCo.....",
 "...oppPppo......",
 "...obbobbo......",
 "....oo.oo.......",
]
LEFT_A = LEFT_STAND[:16] + [
 "..oocCcccCo.....",
 "..opppPpppo.....",
 ".obbo...oppo....",
 "..oo.....obbo...",
]
LEFT_B = LEFT_STAND[:16] + [
 "...ocCcccCo.....",
 "...oppPpppo.....",
 "...oppbbbo......",
 "....oooooo......",
]
# Hats drawn over the head (rows 0 to 7), per facing. k hat, K hat shade, o outline, . leave as is.
HATS = {
 'cap': {
  'down': ["................", ".....oooooo.....", "...ookkkkkkoo...", "..okkkkkkkkkko..", ".okkkKkkkkKkkko.", ".oKKKKKKKKKKKKo.", ".ooooooooooooo..", "................"],
  'up':   ["................", ".....oooooo.....", "...ookkkkkkoo...", "..okkkkkkkkkko..", ".okkkkkkkkkkkko.", ".oKKKKKKKKKKKKo.", "................", "................"],
  'left': ["................", ".....oooooo.....", "...ookkkkkkoo...", "..okkkkkkkkkko..", ".okkkkkkkkkkkko.", "ooKKKKKKKKKKKKo.", "oooooo..........", "................"],
 },
 'beanie': {
  'down': ["......oooo......", ".....okkkko.....", "...ookkkkkkoo...", "..okkkkkkkkkko..", ".okKkKkKkKkKkko.", ".oKKKKKKKKKKKKo.", "................", "................"],
  'up':   ["......oooo......", ".....okkkko.....", "...ookkkkkkoo...", "..okkkkkkkkkko..", ".okKkKkKkKkKkko.", ".oKKKKKKKKKKKKo.", "................", "................"],
  'left': ["......oooo......", ".....okkkko.....", "...ookkkkkkoo...", "..okkkkkkkkkko..", ".okKkKkKkKkKkko.", ".oKKKKKKKKKKKKo.", "................", "................"],
 },
 'wizard': {
  'down': [".......oo.......", "......okko......", ".....okkKko.....", "....okkkkKko....", "..ookkkkkkKkoo..", "ooKKKKKKKKKKKKoo", ".oooooooooooooo.", "................"],
  'up':   [".......oo.......", "......okko......", ".....okkKko.....", "....okkkkKko....", "..ookkkkkkKkoo..", "ooKKKKKKKKKKKKoo", "................", "................"],
  'left': ["........oo......", ".......okko.....", "......okKkko....", ".....okKkkkko...", "..ookkKkkkkkoo..", "ooKKKKKKKKKKKKoo", ".oooooooooooooo.", "................"],
 },
 'goggles': {
  'down': ["................", "................", "................", "................", ".okkkkkkkkkkkko.", ".okwwkkkkkkwwko.", ".oKKKKKKKKKKKKo.", "................"],
  'up':   ["................", "................", "................", "................", ".okkkkkkkkkkkko.", ".oKKKKKKKKKKKKo.", "................", "................"],
  'left': ["................", "................", "................", "................", ".okkkkkkkkkkko..", ".owwkkkkkkKKko..", ".oKKKKKKKKKKKo..", "................"],
 },
}
# fmt: on
FRAMES = {'down': [DOWN_STAND, DOWN_A, DOWN_B], 'up': [UP_STAND, UP_A, UP_B], 'left': [LEFT_STAND, LEFT_A, LEFT_B]}

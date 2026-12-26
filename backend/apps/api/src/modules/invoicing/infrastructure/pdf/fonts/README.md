# The invoice's font

**Cairo**, regular and bold, under the SIL Open Font License 1.1 (`OFL.txt`, which has to travel
with the files — redistribution without it is not permitted). Taken from Google Fonts.

## Why a font file is in the repository at all

A PDF embeds the glyphs it draws. `@react-pdf/renderer` falls back to Helvetica, which has **no
Arabic**, so without this an Arabic invoice renders as empty boxes — `D29` named that failure
when it chose the library, and it is the one thing that could have made "download it as a PDF in
my language" undeliverable. Checked rather than assumed before any of this was built: a probe
rendered Arabic with an Arabic-capable font and the letters joined, the line ran right to left,
and Arabic-Indic digits came out as digits.

## Why Cairo, and why only Cairo

The prototype's own font stack is `'Figtree','Cairo',system-ui,sans-serif`, so Cairo is already
the Arabic face of this product rather than a new choice.

Only Cairo, though, where the website also has Figtree: one family covers Latin and Arabic here,
so the English invoice and the Arabic one are the same document in two languages instead of two
documents. A second family would be another 180 KB in every API image for a difference nobody
reads an invoice for.

## Why the static files and not `Cairo[slnt,wght].ttf`

Google Fonts ships Cairo as a 599 KB variable font. `@react-pdf/renderer` registers a file per
weight and cannot ask a variable font for an instance, so it would use the default one and bold
would not be bold. The two static instances are 91 KB each — smaller together than the variable
file, and they say what weight they are.

Coverage was checked with fontkit before they were committed: Latin, Arabic, Arabic-Indic digits,
the Arabic thousands separator and the currency signs are all present in both.

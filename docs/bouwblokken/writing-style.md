# How Brooks Motors texts are written (car pages, adverts, captions)

Brooks and Tom share this guide. The voice itself lives in the `brooks-writing-editor` skill; this file holds
the rules learned on real texts, with the Roma text (approved 2026-10-22) as the model. The website is leading:
only facts from the car's fields, papers or Brooks himself (named source). Never invent history, owners, hours or
part numbers. If a beat is missing, leave it out or ask once.

## Tone (what Brooks said, 2026-10-22)

- It must read like Brooks wrote it, not like an AI. The Gemini version of Roma Rosso was "te veel AI".
- Plain sentences with "we" and "she/her": "we fitted", "we find", "she comes with". Mild charm, no show.
- Cut: flowery adjectives ("extraordinary depth", "dramatic shifts", "exceptionally preserved"), encyclopedia asides
  (the walnut/Juglans story), "Look closely and Rome comes alive", em dashes of any kind, headings like
  "Highlights & Specifications".
- Keep Brooks's own wording when he writes it; fix only typos he approves (he chose "Mk1", "tyres", "FIRST owner").
- Rough edges are allowed ("Aston fuel cap", "just like the Mk1"). Do not polish into AI smoothness.

## Lessons from the Roma Rosso rewrite (2026-10-22)

- Never put one car down for the other. No "like the green Roma", "understated vs the loud one", "better/earlier".
  Twins and sets are described as equals ("one in British Racing Green, one in Nightfire Red").
- Every car is its own build. Do not copy a detail from the sister car (the Roma's custom front lip was wrongly
  copied to Rosso). Each feature must be true for that car; check against its own fields or Brooks.
- Explain names a general reader may not know (say "the twin brothers Romulus and Remus", not just the names).
- A history touch (the walnut) is one or two short sentences with the reason it fits the car, no encyclopedia detail
  (no Latin etymology, no list of Roman furniture). Claims such as "super rare" or "only for the rich" need a source.
- Each car gets its own slogan/subheading; do not reuse another car's.
- Brooks's comments in a shared doc are instructions: apply them, then say what changed.
- Never call a car the first or the only one of her kind unless a paper proves it (Brooks, 2026-11-19, USA page:
  "She went first" was wrong, several Minis went to the US before Bluette).

## Lessons from the Roma Rosso and Triumph edits (2026-10-27)

- One adjective per thing. "Ultra rare colour that shifts from a deep dark red to a brilliant metallic glow" was
  "too much"; the fix is plain: "an ultra rare colour. It looks dark in the shade and turns metallic as soon as the
  sun hits her."
- The live website is leading. Brooks edits in Framer and the docs go stale ("je doc is verouderd"). Before
  building on a doc, read the live page; when he says "pak live", copy the live text, with its bold words, into the doc.
- Bold words he wants back after a rewrite: Webasto roof and walnut. Check his bold list before dropping any.
- When Brooks gives a replacement text (the Triumph intro), use it word for word, keep the paragraphs he did not
  mention and ask once about them, and make the bullets agree with it ("fully rebuilt" in the intro means "fully
  rebuilt" in the bullets, not "restored").
- A Framer write is a draft until Brooks says "publiceer". Back up the old fields first.

## Length and build (one car page)

Order follows the Framer fields of the car (brooks cars collection):
1. Subheading: one line (Roma: "Brookspack, delivered in Rome, found in Rome, inspired by Rome.").
2. Introduction text: 2 paragraphs, about 40-60 words each. Delivery (year, dealer, place) and how we found her;
   the colour in one sentence.
3. Text details 1: styling and colour (BrooksPack look, rims, striping). 2-3 short paragraphs.
4. Text details 2: details (grille, boot layout, bumpers, roof, badges). 2-3 short paragraphs.
5. Text details 3: interior. 1-2 paragraphs.
6. Text details 4: what we did (tuning, mechanics) or the story of the twin; ends with title/export papers.
7. Bullet points (string with one "Label: value" per line): Year, Engine, Interior, Exterior, Extra.
   Mileage is its own field, not in the text. Spec lines are not rewritten into prose.

Numbers: a paragraph is 25-80 words, never more than 115; a block is at most about 150 words; the whole page text
(without the bullets) is about 400-500 words. One idea per paragraph. Each pasted line is its own paragraph (own
`<p>`), no blank-line padding or double spaces.
Prices in a text or advert: euro sign before the amount, "€ 37.500" (Brooks, 2026-12-19; it was "37.500 €" before).

## Bold and italic

- Bold 4-8 key words per car: colour names (Agate Grey, British Racing Green, Nightfire Red, Polar White), paper
  facts (FIRST owner, plate/commission numbers), the story anchor (Romulus and Remus), a special feature (Webasto roof).
- Italic only for a foreign or striping word (Giallo).
- When Brooks pastes plain text, restore the old bold/italic words. If there is none, propose words yourself and
  wait for his yes before it goes live.

## Adverts on other sites

- Marktplaats: Dutch only. Start "Nu te koop in onze Brooks Motors garage:", then a title line (model, year, colour in
  plain Dutch), factual paragraphs, bullets halfway. Fast and direct, little history, no dreamy website tone. The
  close invites to the shop in Arkel, by appointment; the link only in the car ad's own Website field, never in the text. Photo order: best front, best rear, interior, one detail, then the rest.
- Every other site (Brooks, 2026-10-26: "hetzelfde voor alle andere platforms", "de opbouw is belangrijk") takes the
  same build in its own language: opening line, title line, a paragraph about the car herself, 5-6 bullets halfway,
  'Techniek:'/'Details:' (or their translation), an 'Over Brooks Motors' block with a test drive. Marktplaats and
  2dehands: invite to the shop, no website in the text (2dehands: a link only via paid 'Website toevoegen'). AutoScout24, mobile.de, Car & Classic, Dyler and
  Classic Trader: stress the website and export ("we doen veel export en denken graag mee", no list of papers), end on
  www.brooks-motors.com (Brooks, 2026-10-26). The collector
  sites keep the longer English story plus spec recap and price. German and Italian are used as written.
- Facebook and Instagram share one post: a Dutch half and an English half, Brooks takes the one that fits the group.
  Pinterest stays its own feed text. The styles live in `src/lib/platforms.ts` (`adBuild`, `SOCIAL_STYLE`).
- Every advert carries a phone number (Brooks, 2026-10-26: "moet"): who can be reached now, Renk first
  (`reachableNow`). The app adds it under the text when it is copied; the writer never puts one in. The link is her
  own page, not the home page.
- Brooks always presses the final post/pay button himself. Details: `docs/post-an-advert.md`.

## Framer working rules for these texts

- Back up the old field values first (`/mnt/project-files/<car>/backup-*.json`).
- Writing through the Framer MCP needs the required reference and enum fields re-sent as IDs
  (CurrentStateCategory, Decade, Picker enums); always pass the item's `draft` state.
- Nothing is published without Brooks's ok; drafts are shown first as a file or in the thread.

## How the app's AI learns this voice (2026-10-31)

- The text editor's chat ("Her text on the site") reads the car-page part of this file (everything above "Adverts on
  other sites") and Brooks's own texts of the cars he chose. His best ("dit ben ik precies"): Roma, Roma Rosso, the
  Triumph TR3A introduction, Flamingo and Millésime; lighter: Tangerine, Rosie, Café Rossa, Olivia, Raro-Matic
  (`content/writing-examples/site-texts.json`, `lib/brooks-voice.ts`).
  So a rule added here reaches the AI on the next deploy.
- Every Keep, Undo and every text he sends to the site is stored as a lesson (`SiteTextLesson`, only the changed
  words); the last 40 per language and his last 10 done-marked words go with each question.
- Two marks on words (Brooks, 2026-10-31: "Done is done en niet meer aan zitten"): **Done** (green) is never
  changed by a question; **Like ♥** (blue) may still change, and is stored as a lesson of its own ("liked"), so
  Claude writes more like it. The old "almost" mark is gone (its rows became Like).
- A lesson that keeps coming back goes into this file by hand, only after Brooks says yes. New example cars go into
  the JSON file, copied word for word from Framer.

## Say what we do, not what we don't (Brooks, 2026-11-10)

Brooks: "niet focus op wat we niet doen maar juist wat we wel doen". A text never shuts a visitor out with "No.",
"we don't do that" or "only cars we found ourselves". Turn it around: "We search hard. Every car starts with a
good base." / "Can you find a specific Mini for me? Yes, tell us in your Blueprint." Mariette flags this.

## Instagram captions: what our own numbers say (2026-11-13)

Brooks, 2026-11-13: "Tom zijn beschrijving stijl ... voelt heel brooks en natuurlijk. Train daarmee" (his Instagram
captions). The planner's caption helper learns from all our posts (`lib/ig-corpus.ts`, best 8 + newest 4). What our
68 posts since 2025 say (reach, sends and saves from Meta; small groups, so a direction, not a law):

- **1 to 5 hashtags** did best: reels with 1-5 had a median reach of 11.8k against 3.4k with none, and ten times the
  sends of a reel with 6 or more. Instagram allows 5 since December 2025 anyway. #brooksmotors first, then 2-4 that
  say what she is (#classicmini, the model, #restomod). No generic tags (#car, #carporn).
- **Credit the person who shot it** (`🎥 @noelvanbilsen`): reels with an @ had a median reach of 32.8k against 3.4k.
  Partly because those were the best films; still, crediting costs nothing and the tagged account often shares it.
  Better still is a Collab post with him (the planner's Collab field): Instagram shows it to his followers too.
- **A first line that names her and says what she is**, then the story in a few sentences (median 34 words). Instagram
  search and Google read the caption, not the hashtags.
- **Brooks's own story voice joins it** (2026-12-22: "mijn manier van schrijven ook nog beter trainen"): a plain line, then a
  dry twist; understatement; laugh at ourselves; one easy question is allowed (it used to be forbidden). 20 to 70 words,
  2 to 4 hashtags, one thing per post. In `CAPTION_SYSTEM` and `captionFaults` (`lib/planner-caption-prompt.ts`).
- Sources for the general rules: `/mnt/project-files/planner-voorstellen/research-tags.md` (Mosseri, Instagram's
  own hashtag cap, data studies).

## Replies to buyers (Brooks, 2026-11-16 and 2026-11-19)

Every reply the app drafts to a buyer (Instagram, Facebook, WhatsApp: `lib/meta-ai.ts`) gets one voice from
`lib/reply-voice.ts`: Brooks's sales rules (`lib/sales-voice.ts`), Tom's own Instagram captions (the planner's
corpus) and the opening lines of Brooks's best car texts. Brooks: "echt getraind met hoe wij op de website schrijven
en hoe we op Insta schrijven". The rules, each corrected by Brooks on 2026-11-16:
- Ideas, not fixed lines (Brooks, 2026-11-19: "het gaat hier meer om een schrijftaal en een idee erachter"). Every
  reply is written fresh; the Dutch lines below show the feel and are never pasted word for word.
- Ask before you explain; one easy question. First question to someone new: "Heb je al eens een Mini gehad?"
- The price is fixed, nothing comes off. A low bid: "Dank je voor je bod! Wat heb je verder al bekeken?"; the fixed
  price only when they push again (opening with it "is niet het perfecte antwoord").
- "Too expensive": never "inderdaad niet goedkoop" (it confirms the objection) and no defending; "Snap ik, het is een
  groot bedrag" and ask what matters to them.
- No trick questions ("goedkope of goede Mini?" was rejected): our buyers are sharp and read how a text is written.
- "Past ze niet bij je, dan is dat ook prima" only at a moment of choice, never in a first reply ("dat is toch raar").
Full notes with the books and studies: `/mnt/project-files/verkoop/verkooplessen.md`. A new lesson from Brooks goes
into `lib/sales-voice.ts` and here in the same change.

## Ask for the easy thing (Brooks, 2026-11-26)

"Does it fit?" in the shop asked for the chassis number; Brooks changed it to "stuur een foto, gelijk hier, en we kijken
of dit gaat passen voor je". Ask a customer for what she can give at once (a photo, right from where she is), not for
a number she has to look up first; and the tap opens the chat with the product already named.

## The story on a selling contract (Brooks, 2026-12-10)

The contract carries a short paragraph about the car, written from her own website text or advert
(`lib/contract-story.ts`, `VehicleContract.carStory`). Her papers are in it but "niet super super duidelijk": no label
("Registratiestatus" was "te duidelijk"), no small grey print ("dat valt juist op"), not its own sentence, but a short item low in the
paragraph's start, right after where we found her (Brooks: "zet italiaans export verder naar onder", then "Export niet
het laatste woord?", and finally "Ze komt met italiaans export moet dan ook direct na 'net onder rome'"): "We vonden
haar in Atina, net onder Rome. Ze komt dus met Italiaans export." The paragraph ends on the car itself, and opens with her name ("De Mini Grisso is een ...", Brooks: "Ze heeft een naam"). A car sold as is never "rijdt" in the text ("ze rijd niet, ze staat in de garage"). What we
do at our cost (oil and filters) goes in "Inbegrepen bij de auto", not in the story.

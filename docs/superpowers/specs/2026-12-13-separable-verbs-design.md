# Separable verbs in the dictionary — design (approved 2026-12-13)
Tap «stehe» or «auf» in «Ich stehe früh auf» → aufstehen. Local, no Gemini:
- the tapped position is known (wordAt); the clause runs to . ! ? ; : , or und/oder/aber/denn/sondern/doch;
- the clause must END with a separable particle, and particle + infinitive must be a dictionary verb with an Arabic
  meaning (so «Ich warte auf dich» stays warten); tapping the particle searches the clause for its verb;
- popup: the whole verb, «فعل منفصل: stehe … auf», both parts highlighted (CSS highlight dt-sep, cleared on close);
  the lookup is saved under the whole verb.
- Also: a capitalised first word that is a verb («Kommst du …?») is read as a verb; without a Gemini key an
  unknown verb form falls back to its regular infinitive (warte → warten). Gemini's fallback prompt asks for the
  whole separable verb.
- Not done: highlighting saved separable verbs when split in other texts (would mark every «auf»).

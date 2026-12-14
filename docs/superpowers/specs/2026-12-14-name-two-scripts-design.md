# Name in Arabic and Latin letters — design (2026-12-14, user request)
Problem: Gemini sometimes transliterated the name wrongly. Onboarding now asks for both:
- «اسمكِ بالعربية» (required in the Arabic interface, optional otherwise) and «اسمكِ بالأحرف اللاتينية»
  (required, as in passport/residence permit). Each field checks its script.
- Saved as profile.name (Arabic, or the Latin name when there is none) + profile.nameLat.
- Arabic interface shows the Arabic name; English/German interfaces show the Latin name (D.nameUI).
- Gemini (persona, stories) always gets the Latin name with "write it exactly like this" (D.nameLat).
- Existing profiles: a one-time card on the home screen asks for the missing half (Latin, or Arabic in the
  Arabic interface); «لاحقاً» hides it. Editing the profile re-opens onboarding with an old Latin name moved to
  the Latin field.

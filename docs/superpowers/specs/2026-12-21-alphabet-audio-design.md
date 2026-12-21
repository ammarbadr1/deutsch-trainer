# «الأبجدية»: new recordings and full exercises — design (approved by Ammar 2026-12-21)
- Why: the letter clips are fast and uneven, the 14 combinations still use a temporary voice, and the exercises covered 8 random
  letters and no combinations.
- Audio: made once in «استوديو الأصوات» and shipped, not requested per learner. 156 clips (30 names, 14 sounds, 112 words) in about
  6 requests: up to 30 pieces per recording, cut at the pauses, same average loudness. An unclear cut is never saved by itself: the
  recording is kept and the pieces are assigned by ear. The bad clips can be ticked and made again together in one request.
- Combination card: sound, sound, word. The app repeats the clip, so it is requested once. Sounds that Germans never say alone are
  tiny syllables (ach, ich, ack, atz, apf, ang).
- Exercises: all 30 letters (rounds of 10), all 14 combinations (rounds of 7), complete the word (one word per combination, the next
  words next time), letter dictation, spelling. A missed item returns at the end of its round; the score counts first tries; the
  place between rounds is kept. eu/äu and the two ch are never offered against each other.
- Considered: one request per clip (hits the daily free limit), everything in one request (one slip loses all), device voice for the
  words (wrong without a German voice).
- Until the clips are uploaded, the older clips and the device voice play.

## Addition: «البداية: الضمائر» (Ammar 2026-12-21, wants it made by Gemini)
- The lesson text and expressions were read by the device voice. The studio group «درس الضمائر» makes the text (stretches of at most
  two speakers, `a1-0-t1…`), the listening part again with the newest voice, and one clip per expression/example (`a1-0-p1…`, one
  request, cut at the pauses). `D.lessonClips(L)` in js/course.js defines them for any course lesson; only the start lessons are
  offered in the studio so far.

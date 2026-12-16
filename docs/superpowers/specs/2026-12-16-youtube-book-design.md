# «كتاب يوتيوب» — design (approved 2026-12-16)
- A YouTube link in «القارئ» opens js/ytbook.js: official IFrame player + transcript sentence by sentence.
- Transcript: Gemini with the YouTube URL (fileData) clipped to 5-minute parts (videoMetadata start/end; falls back to
  the whole video + prompt if clipping is refused). Sentence start times in seconds from the video start.
  Next part fetched 60 s before the loaded text ends, or with «الجزء التالي».
- Highlight: current sentence (.cur, kept in view) + approximate word (CSS highlight dt-word, by position in sentence).
- Modes (remembered): «تشغيل» tap a sentence → seekTo + play; «ترجمة» tap a word → the app dictionary.
- Zero waste: every part via D.shared.cached('video', '<id>|<part>') → kept on the device and in «مكتبة المجتمع»;
  the same video reopens from «نصوصي المقروءة» without a request; other users get it free. Rules: kind 'video' added.
- Embedding refused by the channel → message + «افتحي في YouTube». «حوّليه إلى درس» uses the loaded text.

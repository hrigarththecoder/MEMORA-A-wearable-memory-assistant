
MEMORA— A wearable memory assistant

Designed by Hrigarth Yadav ·

The problem

A professor changes a deadline while you're still writing down the assignment. By the time you catch up, you've missed which date changed. Even if you recorded the lecture, finding that one sentence could mean replaying an hour of audio.

How MEMORA solves it

ECHO is a magnetic pin that clips to your shirt and pairs with an Android phone. With everyone's permission, you start recording by holding the button. When you hear something important, tap once. The phone bookmarks the words you just heard and turns the recording into a searchable transcript.

Later, ask “Did the deadline change?” ECHO would answer from the transcript and show the exact passage so you can check it.

Key features

- One-tap bookmarks capture the previous 20 seconds and the next 10 during an active recording.
- Voice search lets you ask questions through paired earbuds and hear the answer.
- Timestamped answers link back to the original words and flag missing information.
- Lecture summaries bring key points and bookmarked moments together.
- Suggested reminders turn commitments into tasks once you confirm the details.
- Privacy controls include a visible recording light, local processing and session deletion


First prototype

Start with the phone handling recording and processing. The pin acts as a remote so we can test whether the bookmark gesture is useful before building a wearable microphone.

Component	Proposed role
ESP32 board with Bluetooth Low Energy	Send button events and receive recording status
Button, visible LED and vibration motor	Start or stop by holding, bookmark by tapping, confirm actions
Battery, charging circuit and magnetic enclosure	Make the controller wearable
Android app	Record audio, transcribe speech locally, index passages and review reminders
Phone or paired earbuds	Ask questions and hear answers

Planning budget — ₹3,000–₹6,000 for prototype hardware and enclosure, assuming an existing phone and earbuds. Parts and prices still need verification.

How recall works

1. The phone timestamps each transcript segment and associates it with a session.
2. The app searches saved passages, giving extra weight to bookmarked moments.
3. The assistant answers from matching passages and links each claim to its source. If the evidence is missing or contradictory, it says so.
4. The user reviews suggested tasks and confirms dates before the app schedules reminders.

Privacy requirements

- Ask everyone involved for permission before recording. Keep the microphone off until the user starts a session.
- Show a persistent phone notification and light the pin throughout recording. Stop capture if the pin disconnects or its status cannot be confirmed.
- Keep processing and storage on the phone by default. Require explicit opt-in before sending audio or text to a cloud service.
- Delete raw audio after transcription by default. Let users retain selected clips or erase an entire session, including its transcript, bookmarks and search entries.

Build sequence

- [ ] Phone demo — Record a short practice lecture, bookmark a sentence and retrieve it by asking a question.
- [ ] Wearable controller — Pair the pin, confirm each tap with vibration and test disconnect handling.
- [ ] Recall and reminders — Add spoken answers, source playback and editable task suggestions.
- [ ] Wearable microphone — Compare pin and phone recordings in a noisy classroom. Measure transcription errors, battery life and clothing noise before choosing the final design.

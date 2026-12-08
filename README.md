# Roman Catholic Daily

Static PWA of the daily Roman Catholic calendar: Mass readings of the Roman Lectionary as used in Australia
(Douay-Rheims Challoner text, public domain), the General Roman Calendar with the Australian proper calendar,
saints' lives and a daily reflection for young people.

Live site: https://ammsoc2023-spec.github.io/roman-catholic-daily/

Developed by ZB.

## Updates
The app updates itself: every deploy changes `sw.js`/`version.json`, and the open or home-screen app picks the new
version up on its next start or return to the foreground (it waits if read-aloud is playing).

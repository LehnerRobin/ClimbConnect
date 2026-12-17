# Tasks

## 1. Titel-Format und feste Seiten (#506)

- [x] 1.1 `app/title.strategy.ts` mit `ClimbConnectTitleStrategy` und `pageTitle(name)` anlegen, in `app.config.ts` registrieren – Tests: Route mit `title` „Sessions“ ergibt „Sessions · ClimbConnect“, Route ohne `title` ergibt den Starttitel
- [x] 1.2 Allen Routen in `app.routes.ts` (außer `home` und Weiterleitungen) einen `title` geben – Test: jede Route mit `loadComponent` hat einen `title`; im Browser Seitenwechsel Startseite → Klettergebiete → Sessions geprüft

## 2. Detailseiten (#506)

- [x] 2.1 Gebietsseite setzt nach dem Laden „Gebietsname · ClimbConnect“ – Test in der Gebietsseiten-Spec
- [x] 2.2 Routenseite setzt nach dem Laden „Routenname (Grad) · ClimbConnect“ in der Skala der Benutzer:in – Test in der Routenseiten-Spec
- [x] 2.3 Session-Seite und öffentliches Profil setzen nach dem Laden Sessiontitel bzw. Benutzername – im Browser geprüft

## 3. Abschluss

- [ ] 3.1 Tests grün (Backend + Frontend) und lokal im Browser geprüft: Startseite, eine feste Seite, Gebiet, Route, Session, Profil, Wechsel zwischen zwei Gebieten

## Workflow follow-up

- Nach dem Merge: deployen (`update.sh`), Change archivieren (`/openspec-archive-change`), Issue #506 schließt über den PR

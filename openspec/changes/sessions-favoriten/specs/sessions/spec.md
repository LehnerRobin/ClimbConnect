## ADDED Requirements

### Requirement: Nur Sessions in Lieblingsgebieten anzeigen
Die Sessions-Seite SHALL angemeldeten Usern einen Knopf „Favoriten“ anbieten. Ist er eingeschaltet, SHALL die Liste und der Kalender nur Sessions in Lieblingsgebieten des Users zeigen, und die Gebietsauswahl SHALL nur Lieblingsgebiete anbieten. Nicht angemeldete Besucher SHALL den Knopf nicht sehen.

#### Scenario: Filter einschalten
- **WHEN** ein angemeldeter User mit dem Lieblingsgebiet „Kampermauer“ auf der Sessions-Seite „Favoriten“ einschaltet
- **THEN** zeigen Liste und Kalender nur Sessions in der Kampermauer

#### Scenario: Filter ausschalten
- **WHEN** der User „Favoriten“ wieder ausschaltet
- **THEN** zeigen Liste und Kalender wieder alle Sessions

#### Scenario: Gewähltes Gebiet ist kein Favorit
- **WHEN** das Gebiet „Burgfels“ gewählt ist, kein Lieblingsgebiet ist und der User „Favoriten“ einschaltet
- **THEN** wird die Gebietsauswahl auf „Alle Gebiete“ zurückgesetzt

#### Scenario: Noch keine Lieblingsgebiete
- **WHEN** ein User ohne Lieblingsgebiete „Favoriten“ einschaltet
- **THEN** sieht er einen Hinweis mit einem Link zu den Gebieten und kann alle Sessions wieder anzeigen

#### Scenario: Nicht angemeldet
- **WHEN** ein Besucher ohne Anmeldung die Sessions-Seite öffnet
- **THEN** gibt es keinen Knopf „Favoriten“

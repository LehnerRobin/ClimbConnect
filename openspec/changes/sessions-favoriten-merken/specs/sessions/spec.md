## ADDED Requirements

### Requirement: Favoriten-Filter merken
Die Sessions-Seite SHALL im Browser speichern, ob „Favoriten“ eingeschaltet ist, und den Filter beim nächsten Besuch eines angemeldeten Users wiederherstellen. Für Gäste SHALL der Filter aus bleiben.

#### Scenario: Filter bleibt an
- **WHEN** ein angemeldeter User „Favoriten“ einschaltet und die Sessions-Seite später wieder öffnet
- **THEN** ist „Favoriten“ wieder eingeschaltet

#### Scenario: Filter bleibt aus
- **WHEN** der User „Favoriten“ ausschaltet und die Seite später wieder öffnet
- **THEN** ist „Favoriten“ aus

#### Scenario: Gast
- **WHEN** ein Besucher ohne Anmeldung die Seite öffnet, obwohl im Browser noch „an“ gespeichert ist
- **THEN** ist kein Filter aktiv

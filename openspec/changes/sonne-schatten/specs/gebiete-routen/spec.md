## ADDED Requirements

### Requirement: Sonnenzeiten pro Sektor
Das System SHALL für Sektoren mit Ausrichtung (0–359 Grad) in einem Gebiet mit Koordinaten berechnen, in welchen Zeiträumen (österreichische Zeit) die Sonne an einem Tag auf die Wand scheint. Die Anzeige MUST als ungefähr gekennzeichnet sein und den Hinweis enthalten, dass Berge und Bäume nicht berücksichtigt sind.

#### Scenario: Sonnenzeiten für heute ansehen
- **WHEN** jemand einen Sektor mit Ausrichtung in einem Gebiet mit Koordinaten ansieht
- **THEN** zeigt die Seite die Sonnenzeiten für heute, z. B. „☀ ca. 12:30–19:00“, sowie zum Vergleich für den 21. Juni und den 21. Dezember
- **AND** den Hinweis „berechnet, ohne Berge und Bäume“

#### Scenario: Wand bekommt keine Sonne
- **WHEN** die Sonne an diesem Tag nie auf die Wand scheint (z. B. Nordwand im Winter)
- **THEN** zeigt die Seite „heute keine Sonne“

#### Scenario: Mehrere Zeiträume
- **WHEN** die Sonne an einem Tag zweimal auf die Wand scheint (z. B. Nordwand im Sommer morgens und abends)
- **THEN** werden beide Zeiträume angezeigt

#### Scenario: Ohne Ausrichtung oder Koordinaten
- **WHEN** der Sektor keine Ausrichtung hat oder das Gebiet keine Koordinaten
- **THEN** wird keine Sonnenzeit angezeigt und die API antwortet ohne Zeiträume

#### Scenario: Admin trägt Ausrichtung ein
- **WHEN** ein Admin im Sektorformular eine Himmelsrichtung oder Gradzahl wählt und speichert
- **THEN** wird die Ausrichtung in Grad gespeichert und die Sonnenzeiten erscheinen sofort
- **AND** Werte außerhalb von 0–359 lehnt die API mit 400 ab

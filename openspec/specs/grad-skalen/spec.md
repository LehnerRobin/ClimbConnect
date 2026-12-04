# grad-skalen Specification

## Purpose
Kletter-Schwierigkeitsgrade zentral speichern und in der Skala des Benutzers ausgeben.

## Requirements

### Requirement: Französische Skala intern
Das System SHALL Grade intern in der französischen Skala speichern und über eine zentrale Grad-Tabelle (`GET /api/grades`) in UIAA und amerikanische Skala umrechnen.

#### Scenario: Benutzer mit UIAA-Einstellung
- **WHEN** ein Benutzer die Skala UIAA eingestellt hat und eine Route mit Grad 6a ansieht
- **THEN** wird der entsprechende UIAA-Grad angezeigt

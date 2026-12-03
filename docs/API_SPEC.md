# API-Spezifikation (Entwurf)

## Auth
- POST /api/auth/register
- POST /api/auth/login

## Areas & Routes
- GET /api/areas
- GET /api/areas/{id}
- GET /api/areas/{id}/routes
- GET /api/routes/{id}

## Topos (#306)
- GET /api/sectors/{id}/topos?scale=  – Wandfotos mit Routen (Nummer, Name, Grad, Community-Grad, Punkte)
- POST /api/sectors/{id}/topos  (Admin; imageUrl aus /api/upload, title?)
- PUT /api/topos/{id}  (Admin; title, sortOrder)
- DELETE /api/topos/{id}  (Admin; Routen verlieren ihre Linie, Bilddatei wird gelöscht)
- PUT /api/routes/{id}/topo-line  (Admin; topoImageId, points [[x,y], …] mit 0–1, 2–100 Punkte)
- DELETE /api/routes/{id}/topo-line  (Admin)
- GET /api/routes/{id} liefert zusätzlich topoImageId, topoImageUrl, topoLine
- GET /api/sectors/{id}/routes und GET /api/routes (Suche) liefern pro Route hasTopoLine und warningSeverity (höchster Schweregrad der freigegebenen Warnungen direkt an der Route, sonst null) – #317

## Progress
- GET /api/progress/me
- POST /api/progress
- PUT /api/progress/{id}
- DELETE /api/progress/{id}

## Appointments (Subscribe/Terminplaner)
- GET /api/areas/{id}/appointments
- POST /api/areas/{id}/appointments
- POST /api/appointments/{id}/subscribe
- DELETE /api/appointments/{id}/subscribe

## Safety-Reports (#224)
- POST /api/reports  (User; genau eines von areaId, sectorId, routeId; text, severity, photoUrl?) → Status "Pending"
- GET /api/areas/{id}/reports  – freigegebene Warnungen zu Gebiet, Sektoren und Routen + eigene wartende
- GET /api/routes/{id}/reports – freigegebene Warnungen zu Route, Sektor und Gebiet + eigene wartende
- GET /api/reports?status=  (Admin; mit Ziel-Pfad "Gebiet › Sektor › Route")
- GET /api/reports/pending-count  (Admin; { count } der wartenden Reports für den Menü-Zähler, #320)
- PUT /api/reports/{id}  (Admin; text, severity, Zuordnung)
- PUT /api/reports/{id}/status  (Admin; Pending | Approved | Rejected | Resolved, note?)
- DELETE /api/reports/{id}  (Admin)

## Feedback (#244, ersetzt öffentliche Kommentare)
- POST /api/feedback, GET /api/feedback (Admin)

## Photos
- POST /api/routes/{id}/photos
- POST /api/areas/{id}/photos
- GET /api/photos/{id}

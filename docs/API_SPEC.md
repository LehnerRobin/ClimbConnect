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

## Comments & Reports
- GET /api/areas/{id}/comments
- POST /api/areas/{id}/comments
- GET /api/routes/{id}/comments
- POST /api/routes/{id}/comments
- POST /api/reports  (type: area|route, text, photoId?)

## Photos
- POST /api/routes/{id}/photos
- POST /api/areas/{id}/photos
- GET /api/photos/{id}

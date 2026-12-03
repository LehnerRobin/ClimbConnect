# ClimbConnect – Projektpitch

Stell dir vor, du kletterst seit einem Jahr in der Halle und willst endlich
auch mal draußen am Fels klettern. Du suchst online nach Gebieten in
Oberösterreich – findest aber kaum verlässliche Informationen. Die meisten
Daten sind veraltet, verstreut oder nur als gedruckter Kletterführer erhältlich.
Ob ein Zustieg noch frei ist, ob ein Griff ausgebrochen ist oder ob ein
Bohrhaken erneuert wurde – das erfährt man bestenfalls zufällig in einer
WhatsApp-Gruppe.

Dazu kommt: Du weißt nicht, wen du fragen sollst oder wie du jemanden auf
ähnlichem Level findest, der mitkommen will. Für Einsteiger ins Outdoor-Klettern
ist genau das oft die größte Hürde.

**Genau hier setzt ClimbConnect an.**

---

## Was ist ClimbConnect?

ClimbConnect ist eine Webplattform die Seilklettergebiete in Oberösterreich
zentral erfasst, persönliche Fortschritte dokumentiert und Kletterer für
gemeinsame Ausflüge vernetzt. Der Fokus liegt bewusst auf Seilklettern –
nicht auf Bouldern – weil es in OÖ sehr viele Gebiete gibt und die
Informationslage dort besonders lückenhaft ist.

---

## Die wichtigsten Features

**Gebiete, Sektoren & Routen**
Alle Seilklettergebiete in Oberösterreich an einem Ort – strukturiert nach
Gebieten, Sektoren (z.B. „Nordwand") und einzelnen Routen. Jede Route hat
Name, Schwierigkeitsgrad, Stil und Länge. Schwierigkeitsgrade werden in
der gewählten Skala des Benutzers angezeigt: Französisch (6b), UIAA (VII-)
oder Amerikanisch (5.10d) – einmal einstellen, überall angezeigt.

**Fortschritt tracken**
Benutzer können festhalten welche Routen sie geklettert haben: Status
(Rotpunkt, Flash, Onsight oder noch als Projekt offen), Begehungsart
(Toprope oder Vorstieg), Anzahl der Versuche und eine persönliche Notiz.
Wer das Gefühl hat, dass eine Route sich anders anfühlt als ihr offizieller
Grad – zum Beispiel weil die Griffe abgegriffen sind – kann eine subjektive
Bewertung mit kurzem Kommentar abgeben. Aus allen Bewertungen entsteht
automatisch ein Community-Grad pro Route.

**Entwicklung sehen**
Im persönlichen Profil sieht man die eigene Gradentwicklung als Chart über
Zeit: Wann hat man welchen Schwierigkeitsgrad rotpunkt geklettert? So sieht
man auf einen Blick wie man sich über die Saison verbessert hat – und bleibt
motiviert.

**Wer ist heute dort?**
Direkt in der Gebietsübersicht sieht man wie viele Leute laut Terminplaner
heute in einem Gebiet klettern und wie viele vorhaben zu kommen. So weiß man
schon vor dem Fahren ob ein Gebiet gerade voll ist.

**Kletterpartner finden**
Über den Terminplaner kann man für einen bestimmten Tag in einem Gebiet einen
Termin erstellen – mit Mindest- und Maximalanzahl an Teilnehmern. Andere
Benutzer können beitreten. Der Durchschnittsgrad der Gruppe ist für alle
sichtbar, damit man einschätzen kann ob das Level passt. Wer beigetreten ist,
kann sich auf einer Pinnwand beim Termin absprechen. Das ist kein Social
Media – es gibt keinen Chat, keine Privatnachrichten, kein Follow-System. Nur
ein einfaches Tool um gemeinsam Klettern zu planen.

**Aktuelle Informationen teilen**
Wer ein Problem entdeckt – einen lockeren Griff, einen beschädigten Haken oder
einen gesperrten Zustieg – meldet es mit Foto und Schweregrad direkt beim
Gebiet, Sektor oder bei der Route. Das ClimbConnect-Team prüft jede Meldung,
korrigiert sie bei Bedarf und gibt sie frei; erst dann erscheint sie als
deutliche Warnung. So bleiben die Informationen verlässlich. Für alles andere
gibt es einen Feedback-Knopf, über den Benutzer dem Team schreiben können.

---

## Technik

- **Backend:** C# mit .NET 8 Minimal API und Entity Framework Core
- **Datenbank:** SQLite (über Entity Framework Core, Code-First mit Migrationen)
- **Authentifizierung:** eigenes Login-System mit JWT und Rollen (Benutzer, Admin)
- **Frontend:** Angular
- **CI:** GitHub Actions (Build und Tests bei jedem Push und Pull Request)
- **Deployment:** Docker, live auf einem Oracle-Cloud-Server (Always Free) – neue Versionen von `main` per `deploy/oracle/update.sh`
- **Skalierung:** Durch modularen Aufbau einfach auf weitere Bundesländer
  oder Sportarten erweiterbar

---

## Individuelle Beiträge

**Robin Lehner – Backend & Systemarchitektur**
Konzeption und Implementierung des domänenspezifischen Datenmodells
(Gebiete → Sektoren → Routen), der REST-API mit allen Endpunkten, der
Authentifizierung mit JWT und Rollen, der Prüf-Abläufe für Safety-Reports und
Feedback sowie der CI-Pipeline und des Deployments.

**Mohamed Attia – Frontend-Ansichten & Benutzeroberfläche**
Startseite, Kletterer-Liste, persönliches und öffentliches Profil mit Fortschrittsübersicht, 
Verwaltungs- und Detailansichten für Gebiete, Sektoren und Routen inklusive Formularvalidierung sowie Such- und Filterfunktionen, 
Formular zum Eintragen von Begehungen mit subjektiver Gradbewertung, Feedback-Funktion und Admin-Ansichten, Login- und Registrierungsansichten inklusive Formularvalidierung, 
Benutzereinstellungen zur Wahl der Grad-Skala sowie responsive Gestaltung für Desktop und Mobilgerät.

**Faru Hamid – Frontend-Architektur & komplexe Features**
Aufbau der Angular-Anwendung, Komponentenstruktur und Routing-Konzept, Service-Layer für die API-Kommunikation, 
Authentifizierung im Frontend mit Token-Handling, Route Guards und rollenbasierter Anzeige, interaktive Charts für die Gradentwicklung, 
Terminplaner-UI mit Kalender und Pinnwand, wiederverwendbare Bild-Upload-Komponente sowie Meldesystem mit Bild-Upload.

Alle drei Teammitglieder arbeiten nach einem agilen Vorgehensmodell –
jeder unterstützt die anderen und ist in alle Bereiche des Projekts eingebunden.

---

## Ausblick

ClimbConnect startet mit Seilklettergebieten in Oberösterreich. Langfristig
ist eine Erweiterung auf andere Bundesländer wie Salzburg oder Niederösterreich
denkbar – sowie die Integration von Bouldergebieten. Die modulare Architektur
macht genau das möglich.

Unser Ziel: Eine Plattform die Kletterer beim Klettern wirklich begleitet –
nicht nur als Informationsquelle, sondern als persönliches Notizbuch,
Trainingstagbuch und Planungstool in einem.


# Brink Home

Brink-Lüftung: Steuern und überwachen Sie Ihr Brink-Lüftungsgerät über die Brink-Home-Cloud.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen. Suchen Sie **Brink Home** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Geben Sie Benutzername und Passwort Ihres Brink-Home-Kontos ein (das der Brink-Home-App oder von brink-home.com). Das Aktualisierungsintervall beträgt standardmäßig 120 Sekunden (mindestens 60). **Verbindung testen** prüft das Konto. Die Integration nutzt die Cloud (www.brink-home.com): Internetzugang ist erforderlich.

## Verwendung

Jedes Gerät des Kontos erscheint als Gerät in Gladys, identifiziert über die Seriennummer. Steuerung: Lüftungsstufe (0 bis 3) und Modus (Automatik, manuell, Urlaub, Party, Nacht); beim Setzen einer Stufe wird das Gerät zuerst auf manuell gestellt. Sensoren, sofern vom Gerät gemeldet: Frischluft-, Zuluft- und Abluft-Temperatur, Feuchtigkeit, CO2, Luftmengen und Tage seit dem Filter-Reset. Der Verbindungsstatus zeigt bei falschem Passwort eine eigene Meldung.

## Szenen und Dashboards

**Auslöser:** Filter muss gewechselt werden, Warnung ausgelöst, Gateway offline (bei der Änderung ausgelöst, nie erneut beim Neustart). **Aktionen:** Lüftungsstufe einstellen, Betriebsmodus einstellen, Daten aktualisieren. **Widget:** _Lüftungsstatus_ zeigt Gateway, Stufe, Modus, Filter und Warnungen mit Stufen-Tasten.

## Einschränkungen

Die Brink-Home-API ist nicht dokumentiert: Sie wurde nach der Home-Assistant-Community-Integration geschrieben und noch nicht mit einem echten Konto getestet. Bitte melden Sie Probleme.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-brink-home/issues).

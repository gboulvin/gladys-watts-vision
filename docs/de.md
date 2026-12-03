# Watts Vision+

Steuern Sie Ihre Watts Vision+ Thermostate und Schalter mit Gladys über die Watts-Cloud (dieselbe API wie die Home-Assistant-Integration).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Watts Vision+** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Ihr Vision+ Konto braucht ein Gateway (BT-CT03-RF oder BT-ST03-RF) mit mindestens einem gekoppelten Gerät. Die Integration meldet sich per OAuth2 an der Watts-Cloud an. Tragen Sie im Tab **Konfiguration** ein:

- **Token-URL**, **Client-ID** und, falls vorhanden, **Client-Secret**: die OAuth2-Anwendung für die Anmeldung;
- **Refresh-Token**: für Ihr Vision+ Konto erhalten (wird automatisch erneuert und nie in den Logs angezeigt);
- **Aktualisierungsintervall**: wie oft die Thermostate gelesen werden (mindestens 60 s).

Speichern Sie und nutzen Sie dann **Verbindung testen**. Die Integration arbeitet nur über die Cloud: Im lokalen Netzwerk ist nichts erreichbar.

## Verwendung

Öffnen Sie den Tab **Erkennung** und fügen Sie Ihre Geräte hinzu: Jedes Thermostat liefert gemessene Temperatur, Zieltemperatur und Modus (Komfort, Eco, Zeitprogramm, Frostschutz, Timer, Aus); jeder eigenständige Schalter erhält eine Ein/Aus-Steuerung. Neue Geräte können bis zu 15 Minuten brauchen, bis sie in der Watts-Cloud erscheinen.

## Szenen und Dashboards

**Auslöser**: Thermostat-Modus geändert, Heizen gestartet oder gestoppt, Gerät online oder offline.

**Aktionen**: Thermostat-Modus festlegen, Zieltemperatur festlegen, Timer-Modus starten (Temperatur für eine Dauer halten), Thermostate aktualisieren.

**Widget**: _Heizungsübersicht_ zeigt die Verbindung sowie Temperatur, Ziel und Modus jedes Thermostats, mit Aktualisieren-Knopf.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-watts-vision/issues). Wenn Geräte nicht verfügbar sind, prüfen Sie in der Vision+ App, ob das Gateway online ist.

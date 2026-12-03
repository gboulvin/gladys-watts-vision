# Watts Vision+

Control your Watts Vision+ thermostats and switches from Gladys, through the Watts cloud (the same API as the Home Assistant integration).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Watts Vision+** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Your Vision+ account needs a gateway (BT-CT03-RF or BT-ST03-RF) with at least one paired device. The integration signs in to the Watts cloud with OAuth2. In the **Configuration** tab, fill in:

- **Token URL**, **Client ID** and, if your application has one, **Client secret**: the OAuth2 application used to sign in;
- **Refresh token**: obtained for your Vision+ account (renewed automatically, never shown in the logs);
- **Refresh interval**: how often the thermostats are read (60 s minimum).

Save, then use **Test the connection**. The integration is cloud only: nothing is reachable on your local network.

## Usage

Open the **Discovery** tab and add your devices: each thermostat gets its measured temperature, its target temperature and its mode (comfort, eco, schedule, frost protection, timer, off); each standalone switch gets an on/off control. New devices can take up to 15 minutes to appear in the Watts cloud.

## Scenes and dashboards

**Triggers**: thermostat mode changed, heating started or stopped, device online or offline.

**Actions**: set the thermostat mode, set the target temperature, start the timer mode (hold a temperature for a duration), refresh the thermostats.

**Widget**: _Heating overview_ shows the connection, then the temperature, target and mode of each thermostat, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-watts-vision/issues). If devices show as unavailable, check in the Vision+ app that the gateway is online.
